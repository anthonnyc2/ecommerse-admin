"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { GetAccounts } from "@/core/use-cases/financial/GetAccounts";
import { RegisterInternalTransfer } from "@/core/use-cases/financial/RegisterInternalTransfer";
import { ReferenceType, TransactionType } from "@/core/domain/entities/Transaction";

const FINANCES_PATH = "/finances";

type FinanceTransactionType = "INCOME" | "EXPENSE";
type FinanceCurrencyType = "USD" | "BOB" | "EUR";
type FinanceReferenceType = "MANUAL" | "INITIAL_BALANCE" | "TRANSFER";

function getErrorMessage(error: unknown, defaultMsg: string): string {
  return error instanceof Error ? error.message : defaultMsg;
}

export async function seedInitialAccountsAction() {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  // Verify if accounts exist first
  const existing = await repo.getAccounts();
  if (existing.length > 0) {
    return { success: false, message: "Ya existen cuentas. No se puede hacer un seed doble." };
  }

  // Creando BCP (Default)
  await repo.createAccount({
    name: "BCP",
    type: "BANK",
    currency: "BOB",
    isDefault: true,
    initialBalance: 0,
  });

  // Creando Efectivo
  await repo.createAccount({
    name: "Efectivo",
    type: "CASH",
    currency: "BOB",
    isDefault: false,
    initialBalance: 0,
  });

  // Creando Meru USD
  await repo.createAccount({
    name: "Meru USD",
    type: "DIGITAL_WALLET",
    currency: "USD",
    isDefault: false,
    initialBalance: 0,
  });

  // Creando Euros Efectivo
  await repo.createAccount({
    name: "Euros Efectivo",
    type: "CASH",
    currency: "EUR",
    isDefault: false,
    initialBalance: 0,
  });

  revalidatePath(FINANCES_PATH);
  return { success: true };
}

export async function getAccountsWithBalancesAction() {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);
  const useCase = new GetAccounts(repo);
  return await useCase.execute();
}

export async function getAccountByIdAction(accountId: string) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  // Obtenemos la cuenta base
  const account = await repo.getAccountById(accountId);
  if (!account) return null;

  // Calculamos su balance usando el use case general por simplicidad
  const allAccounts = await getAccountsWithBalancesAction();
  return allAccounts.find((a) => a.id === accountId) || null;
}

export async function getLedgerTransactionsAction(accountId?: string) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);
  return await repo.getTransactions(accountId, 10);
}

export async function getPaginatedTransactionsAction(params: {
  accountId?: string;
  type?: TransactionType;
  startDate?: string;
  endDate?: string;
  search?: string;
  page: number;
  limit: number;
}) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);
  return await repo.getPaginatedTransactions(params);
}

export async function createManualTransactionAction(formData: FormData) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  const accountId = formData.get("accountId") as string;
  const type = formData.get("type") as FinanceTransactionType;
  const amount = parseFloat(formData.get("amount") as string);
  const currency = formData.get("currency") as FinanceCurrencyType;
  const referenceType = formData.get("referenceType") as FinanceReferenceType;
  const exchangeRateStr = formData.get("exchangeRate") as string | null;
  const affectsPnl = formData.get("affectsPnl") === "on";
  const description = formData.get("description") as string;
  const dateStr = formData.get("date") as string | null;

  let createdAt: string | undefined = undefined;
  if (dateStr) {
    createdAt = new Date(dateStr).toISOString();
  }

  try {
    // Basic validation
    if (amount <= 0) return { error: "El monto debe ser numérico y mayor a 0." };
    if (!accountId) return { error: "Debes seleccionar una cuenta." };
    if (currency !== "BOB" && !(exchangeRateStr && parseFloat(exchangeRateStr) > 0)) {
      return { error: "La tasa de cambio es obligatoria para cuentas en moneda extranjera." };
    }

    await repo.createTransaction({
      accountId,
      type,
      amount,
      currency,
      referenceType,
      exchangeRate: exchangeRateStr ? parseFloat(exchangeRateStr) : null,
      affectsPnl,
      description: description || "Transacción manual",
      createdAt,
    });
  } catch (error) {
    Sentry.captureException(error);
    return { error: getErrorMessage(error, "Error creando transacción") };
  }

  revalidatePath(FINANCES_PATH);
  return { success: true };
}

export async function createTransferAction(formData: FormData) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  const fromAccountId = formData.get("fromAccountId") as string;
  const toAccountId = formData.get("toAccountId") as string;
  const amountStr = formData.get("amount");
  const exchangeRateStr = formData.get("exchangeRate");
  const description = formData.get("description") as string;
  const dateStr = formData.get("date") as string | null;

  let createdAt: string | undefined = undefined;
  if (dateStr) {
    createdAt = new Date(dateStr).toISOString();
  }

  const amountOut = parseFloat(amountStr as string);
  const exchangeRate = exchangeRateStr ? parseFloat(exchangeRateStr as string) : 1;

  if (!fromAccountId || !toAccountId)
    return { error: "Debes seleccionar cuenta origen y destino." };
  if (fromAccountId === toAccountId) return { error: "No puedes transferir a la misma cuenta." };
  if (amountOut <= 0 || isNaN(amountOut))
    return { error: "El monto debe ser numérico y mayor a 0." };

  try {
    const useCase = new RegisterInternalTransfer(repo);

    await useCase.execute({
      fromAccountId,
      toAccountId,
      amount: amountOut,
      exchangeRate,
      description,
      createdAt,
    });
  } catch (error) {
    Sentry.captureException(error);
    return { error: getErrorMessage(error, "Error al procesar transferencia") };
  }

  revalidatePath(FINANCES_PATH);
  return { success: true };
}

export async function updateTransactionAction(id: string, formData: FormData) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  const accountId = formData.get("accountId") as string;
  const type = formData.get("type") as FinanceTransactionType;
  const amount = parseFloat(formData.get("amount") as string);
  const currency = formData.get("currency") as FinanceCurrencyType;
  const referenceType = formData.get("referenceType") as ReferenceType;
  const description = formData.get("description") as string;
  const exchangeRateStr = formData.get("exchangeRate") as string | null;
  const isManual = referenceType === "MANUAL";

  try {
    if (amount <= 0) return { error: "El monto debe ser mayor a 0." };
    if (isManual && currency !== "BOB" && !(exchangeRateStr && parseFloat(exchangeRateStr) > 0)) {
      return { error: "La tasa de cambio es obligatoria para cuentas en moneda extranjera." };
    }

    await repo.updateTransaction(id, {
      accountId,
      type,
      amount,
      currency,
      referenceType,
      description,
      ...(isManual
        ? {
            affectsPnl: formData.get("affectsPnl") === "on",
            exchangeRate: exchangeRateStr ? parseFloat(exchangeRateStr) : null,
          }
        : {}),
    });
  } catch (error) {
    Sentry.captureException(error);
    return { error: getErrorMessage(error, "Error editando transacción") };
  }

  revalidatePath(FINANCES_PATH);
  return { success: true };
}

export async function adjustFinancialTransactionAction(originalId: string, formData: FormData) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  const newAmount = parseFloat(formData.get("amount") as string);
  const description = formData.get("description") as string;

  try {
    const original = await repo.getTransactionById(originalId);
    if (!original) throw new Error("Transacción original no encontrada");

    const diff = newAmount - original.amount;
    if (diff === 0) return { success: true }; // No change

    // El ajuste se hace como una NUEVA transacción para no borrar el historial
    // - Si diff > 0: Necesitamos sumar más del mismo tipo (Ingreso -> +Ingreso, Egreso -> +Egreso)
    // - Si diff < 0: Necesitamos restar usando el tipo opuesto (Ingreso -> +Egreso de resta, Egreso -> +Ingreso de resta)
    let typeAdj = original.type;
    if (diff < 0) {
      typeAdj = original.type === "INCOME" ? "EXPENSE" : "INCOME";
    }

    const amountAdj = Math.abs(diff);

    await repo.createTransaction({
      accountId: original.accountId,
      type: typeAdj,
      amount: amountAdj,
      currency: original.currency,
      referenceType: original.referenceType,
      referenceId: original.referenceId,
      description: `AJUSTE: ${description || original.description || "Sin descripción"}`,
      createdAt: original.createdAt,
    });
  } catch (error) {
    Sentry.captureException(error);
    return { error: getErrorMessage(error, "Error creando ajuste") };
  }

  revalidatePath(FINANCES_PATH);
  return { success: true };
}

export async function createAccountAction(formData: FormData) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  const name = formData.get("name") as string;
  const type = formData.get("type") as "CASH" | "BANK" | "DIGITAL_WALLET";
  const currency = formData.get("currency") as FinanceCurrencyType;
  const isDefault = formData.get("isDefault") === "true";
  const initialBalance = parseFloat((formData.get("initialBalance") as string) || "0");
  const color = formData.get("color") as string;

  try {
    if (!name) return { error: "El nombre es obligatorio." };

    await repo.createAccount({
      name,
      type,
      currency,
      isDefault,
      initialBalance,
      color,
    });
  } catch (error) {
    Sentry.captureException(error);
    return { error: getErrorMessage(error, "Error al crear cuenta") };
  }

  revalidatePath(FINANCES_PATH);
  return { success: true };
}

export async function deleteAccountAction(accountId: string) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  try {
    await repo.deleteAccount(accountId);
  } catch (error) {
    Sentry.captureException(error);
    return { error: getErrorMessage(error, "Error al eliminar cuenta") };
  }

  revalidatePath(FINANCES_PATH);
  return { success: true };
}

export async function deleteManualTransactionAction(transactionId: string) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  try {
    const transaction = await repo.getTransactionById(transactionId);
    if (!transaction) throw new Error("Transacción no encontrada");

    // Only allow deletion of MANUAL transactions directly from finances
    if (transaction.referenceType !== "MANUAL") {
      throw new Error(
        `No se puede eliminar directamente una transacción de origen ${transaction.referenceType}. Debes anular la operación original.`,
      );
    }

    await repo.deleteTransaction(transactionId);
  } catch (error) {
    Sentry.captureException(error);
    return { error: getErrorMessage(error, "Error al eliminar la transacción manual") };
  }

  revalidatePath(FINANCES_PATH);
  return { success: true };
}
