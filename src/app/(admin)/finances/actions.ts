"use server";

import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { GetAccounts } from "@/core/use-cases/financial/GetAccounts";
import { ReferenceType } from "@/core/domain/entities/Transaction";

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

  revalidatePath("/finances");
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
  return allAccounts.find(a => a.id === accountId) || null;
}

export async function getLedgerTransactionsAction(accountId?: string) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);
  return await repo.getTransactions(accountId, 100);
}

export async function createManualTransactionAction(formData: FormData) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);
  
  const accountId = formData.get("accountId") as string;
  const type = formData.get("type") as 'INCOME' | 'EXPENSE';
  const amount = parseFloat(formData.get("amount") as string);
  const currency = formData.get("currency") as 'USD' | 'BOB' | 'EUR';
  const referenceType = formData.get("referenceType") as 'MANUAL' | 'INITIAL_BALANCE' | 'TRANSFER';
  const exchangeRateStr = formData.get("exchangeRate") as string | null;
  const description = formData.get("description") as string;

  try {
    // Basic validation
    if (amount <= 0) return { error: "El monto debe ser numérico y mayor a 0." };
    if (!accountId) return { error: "Debes seleccionar una cuenta." };

    await repo.createTransaction({
      accountId,
      type,
      amount,
      currency,
      referenceType,
      exchangeRate: exchangeRateStr ? parseFloat(exchangeRateStr) : null,
      description: description || "Transacción manual"
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error creando transacción" };
  }

  revalidatePath("/finances");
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

  const amountOut = parseFloat(amountStr as string);
  const exchangeRate = exchangeRateStr ? parseFloat(exchangeRateStr as string) : 1;

  if (!fromAccountId || !toAccountId) return { error: "Debes seleccionar cuenta origen y destino." };
  if (fromAccountId === toAccountId) return { error: "No puedes transferir a la misma cuenta." };
  if (amountOut <= 0 || isNaN(amountOut)) return { error: "El monto debe ser numérico y mayor a 0." };

  try {
    const fromAccount = await repo.getAccountById(fromAccountId);
    const toAccount = await repo.getAccountById(toAccountId);
    if (!fromAccount || !toAccount) throw new Error("Cuentas no encontradas");

    // Calculamos el monto de ingreso basándonos en si son monedas diferentes.
    // Si la tasa de cambio está pensada como (amountOut * exchangeRate)
    const isSameCurrency = fromAccount.currency === toAccount.currency;
    if (!isSameCurrency && (exchangeRate <= 0 || isNaN(exchangeRate))) {
      throw new Error("La tasa de cambio debe ser válida para monedas diferentes.");
    }
    
    // Calculamos el monto de ingreso basándonos en la dirección de la conversión.
    // El usuario siempre ingresa la tasa como (Moneda Extranjera -> BOB).
    // - Si va de BOB a USD/EUR: Se divide (Bs / Tasa = $)
    // - Si va de USD/EUR a BOB: Se multiplica ($ * Tasa = Bs)
    let amountIn = amountOut;
    if (!isSameCurrency) {
      if (fromAccount.currency === "BOB") {
        amountIn = amountOut / exchangeRate;
      } else {
        amountIn = amountOut * exchangeRate;
      }
    }
    // Ejecutamos como dos transacciones separadas (Egreso -> Ingreso)
    // Primero el egreso (que tiene la validación de fondos insuficientes en el Repositorio)
    await repo.createTransaction({
      accountId: fromAccountId,
      type: "EXPENSE",
      amount: amountOut,
      currency: fromAccount.currency,
      referenceType: "TRANSFER",
      exchangeRate: !isSameCurrency ? exchangeRate : undefined,
      description: description ? `Traspaso a ${toAccount.name}: ${description}` : `Traspaso a ${toAccount.name}`
    });

    // Luego el ingreso a la cuenta destino
    await repo.createTransaction({
      accountId: toAccountId,
      type: "INCOME",
      amount: amountIn,
      currency: toAccount.currency,
      referenceType: "TRANSFER",
      exchangeRate: !isSameCurrency ? exchangeRate : undefined,
      description: description ? `Recibido desde ${fromAccount.name}: ${description}` : `Recibido desde ${fromAccount.name}`
    });

  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error al procesar transferencia" };
  }

  revalidatePath("/finances");
  return { success: true };
}

export async function updateTransactionAction(id: string, formData: FormData) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  const accountId = formData.get("accountId") as string;
  const type = formData.get("type") as 'INCOME' | 'EXPENSE';
  const amount = parseFloat(formData.get("amount") as string);
  const currency = formData.get("currency") as 'USD' | 'BOB' | 'EUR';
  const referenceType = formData.get("referenceType") as ReferenceType;
  const description = formData.get("description") as string;

  try {
    if (amount <= 0) return { error: "El monto debe ser mayor a 0." };

    await repo.updateTransaction(id, {
      accountId,
      type,
      amount,
      currency,
      referenceType,
      description
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error editando transacción" };
  }

  revalidatePath("/finances");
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
    const typeAdj = diff > 0 
      ? original.type 
      : (original.type === "INCOME" ? "EXPENSE" : "INCOME");
    const amountAdj = Math.abs(diff);

    await repo.createTransaction({
      accountId: original.accountId,
      type: typeAdj,
      amount: amountAdj,
      currency: original.currency,
      referenceType: original.referenceType,
      referenceId: original.referenceId,
      description: `AJUSTE: ${description || original.description || "Sin descripción"}`
    });

  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error creando ajuste" };
  }

  revalidatePath("/finances");
  return { success: true };
}

export async function createAccountAction(formData: FormData) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  const name = formData.get("name") as string;
  const type = formData.get("type") as "CASH" | "BANK" | "DIGITAL_WALLET";
  const currency = formData.get("currency") as "USD" | "BOB" | "EUR";
  const isDefault = formData.get("isDefault") === "true";
  const initialBalance = parseFloat(formData.get("initialBalance") as string || "0");
  const color = formData.get("color") as string;

  try {
    if (!name) return { error: "El nombre es obligatorio." };
    
    await repo.createAccount({
      name,
      type,
      currency,
      isDefault,
      initialBalance,
      color
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error al crear cuenta" };
  }

  revalidatePath("/finances");
  return { success: true };
}

export async function deleteAccountAction(accountId: string) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  try {
    await repo.deleteAccount(accountId);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error al eliminar cuenta" };
  }

  revalidatePath("/finances");
  return { success: true };
}
