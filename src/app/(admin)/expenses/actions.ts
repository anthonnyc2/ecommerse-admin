"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";

import { RegisterExpense } from "@/core/use-cases/RegisterExpense";
import { UpdateExpense } from "@/core/use-cases/UpdateExpense";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { CurrencyType } from "@/core/domain/entities/Account";

const EXPENSES_PATH = "/expenses";
const DASHBOARD_PATH = "/dashboard";
const HOME_PATH = "/";
const DEFAULT_CURRENCY: CurrencyType = "BOB";
const ERR_UNKNOWN = "Error desconocido";

export async function createExpenseAction(formData: FormData) {
  const supabase = await createClient();
  const repository = new SupabaseExpenseRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const useCase = new RegisterExpense(repository, financialRepo);

  let accountId = formData.get("accountId") as string;

  // Si no viene en el form (por si acaso), buscar cuenta por defecto
  if (!accountId) {
    const defaultAccount = await financialRepo.getDefaultAccount(DEFAULT_CURRENCY);
    accountId = defaultAccount?.id || "";
  }

  if (!accountId) return { error: "No se encontró una cuenta válida para registrar el gasto." };

  const description = formData.get("description") as string;
  const amount = parseFloat(formData.get("amount") as string);
  const category = formData.get("category") as string;
  const date = formData.get("date") as string;
  const note = formData.get("note") as string;

  try {
    await useCase.execute({
      description,
      amount,
      category,
      date: new Date(`${date}T12:00:00`),
      note: note || null,
      accountId,
      currency: DEFAULT_CURRENCY,
    });
  } catch (error) {
    Sentry.captureException(error);
    const message = error instanceof Error ? error.message : ERR_UNKNOWN;
    return { error: message };
  }

  revalidatePath(EXPENSES_PATH);
  revalidatePath(DASHBOARD_PATH);
  revalidatePath(HOME_PATH);

  return { success: true };
}

export async function updateExpenseAction(id: string, formData: FormData) {
  const supabase = await createClient();
  const repository = new SupabaseExpenseRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const useCase = new UpdateExpense(repository, financialRepo);

  // Intentar recuperar la cuenta actual desde la transacción existente en el libro mayor
  const existingTx = await financialRepo.getTransactionByReference("OPEX", id);
  let accountId = existingTx?.accountId;

  // Si no existe (raro), buscar la cuenta predeterminada
  if (!accountId) {
    const defaultAccount = await financialRepo.getDefaultAccount(DEFAULT_CURRENCY);
    accountId = defaultAccount?.id || "";
  }

  if (!accountId) return { error: "No se encontró una cuenta para registrar el gasto." };

  const description = formData.get("description") as string;
  const amount = parseFloat(formData.get("amount") as string);
  const category = formData.get("category") as string;
  const date = formData.get("date") as string;
  const note = formData.get("note") as string;

  try {
    await useCase.execute(id, {
      description,
      amount,
      category,
      date: new Date(`${date}T12:00:00`),
      note: note || null,
      accountId,
      currency: DEFAULT_CURRENCY,
    });
  } catch (error) {
    Sentry.captureException(error);
    const message = error instanceof Error ? error.message : ERR_UNKNOWN;
    return { error: message };
  }

  revalidatePath(EXPENSES_PATH);
  revalidatePath(DASHBOARD_PATH);
  revalidatePath(HOME_PATH);

  return { success: true };
}

export async function deleteExpenseAction(id: string) {
  const supabase = await createClient();
  const financialRepo = new SupabaseFinancialRepository(supabase);

  try {
    // Atomically deletes the expense AND its financial transaction via a single DB RPC.
    await financialRepo.deleteExpenseFull(id);
  } catch (error) {
    Sentry.captureException(error);
    const message = error instanceof Error ? error.message : ERR_UNKNOWN;
    return { error: message };
  }

  revalidatePath(EXPENSES_PATH);
  revalidatePath(DASHBOARD_PATH);
  revalidatePath(HOME_PATH);

  return { success: true };
}
