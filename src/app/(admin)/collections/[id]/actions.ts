"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { ImportPurchaseOrderCsv } from "@/core/use-cases/ImportPurchaseOrderCsv";
import type { ImportPurchaseOrderCsvInput } from "@/core/use-cases/ImportPurchaseOrderCsv";
import { RegisterPurchaseOrder } from "@/core/use-cases/RegisterPurchaseOrder";
import { ConfirmPurchaseReceipt } from "@/core/use-cases/ConfirmPurchaseReceipt";
import { UpdatePurchaseOrder } from "@/core/use-cases/UpdatePurchaseOrder";
import { CancelPurchaseOrder } from "@/core/use-cases/CancelPurchaseOrder";
import { CurrencyType } from "@/core/domain/entities/Account";
import type { FinancialTransaction } from "@/core/domain/entities/Transaction";
import { MESSAGES } from "@/lib/messages";

function getRepo(supabase: Awaited<ReturnType<typeof createClient>>) {
  return new SupabaseCollectionRepository(supabase);
}

export async function createPurchaseOrderAction(collectionId: string, formData: FormData) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  const supplier = (formData.get("supplier") as string) || null;
  const orderDate = formData.get("orderDate") as string;
  const exchangeRate = parseFloat(formData.get("exchangeRate") as string);
  const shippingEurStr = formData.get("shippingEur") as string;
  const shippingEur = shippingEurStr ? parseFloat(shippingEurStr) : null;
  const notes = (formData.get("notes") as string) || null;
  const itemsJson = formData.get("items") as string;
  const items = JSON.parse(itemsJson) as {
    variantId: string;
    quantityOrdered: number;
    costEur: number;
  }[];

  if (!items || items.length === 0) {
    return { error: MESSAGES.ERRORS.PO_REQUIRED_ITEMS };
  }

  try {
    const financialRepo = new SupabaseFinancialRepository(supabase);
    const useCase = new RegisterPurchaseOrder(repo, financialRepo);

    const registrarPago = formData.get("registrarPago") === "true";
    const accountId = formData.get("accountId") as string;
    const accCurrency = formData.get("accountCurrency") as CurrencyType;
    const customRate = formData.get("customRate")
      ? parseFloat(formData.get("customRate") as string)
      : undefined;

    await useCase.execute({
      collectionId,
      supplier,
      orderDate,
      exchangeRate,
      shippingEur,
      notes,
      items,
      registrarPago,
      accountId,
      accountCurrency: accCurrency,
      customRate,
    });

    revalidatePath(`/collections/${collectionId}`);
    return { success: true };
  } catch (error) {
    Sentry.captureException(error);
    return { error: error instanceof Error ? error.message : MESSAGES.ERRORS.UNKNOWN };
  }
}

export async function updatePurchaseOrderAction(
  orderId: string,
  collectionId: string,
  formData: FormData,
) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  const supplier = (formData.get("supplier") as string) || null;
  const orderDate = formData.get("orderDate") as string;
  const exchangeRate = parseFloat(formData.get("exchangeRate") as string);
  const shippingEurStr = formData.get("shippingEur") as string;
  const shippingEur = shippingEurStr ? parseFloat(shippingEurStr) : null;
  const notes = (formData.get("notes") as string) || null;
  const itemsJson = formData.get("items") as string;
  const items = JSON.parse(itemsJson) as {
    variantId: string;
    quantityOrdered: number;
    costEur: number;
  }[];

  if (!items || items.length === 0) {
    return { error: MESSAGES.ERRORS.PO_REQUIRED_ITEMS };
  }

  try {
    const financialRepo = new SupabaseFinancialRepository(supabase);
    const useCase = new UpdatePurchaseOrder(repo, financialRepo);

    const registrarPago = formData.get("registrarPago") === "true";
    const accountId = formData.get("accountId") as string;
    const accCurrency = formData.get("accountCurrency") as CurrencyType;
    const customRateStr = formData.get("customRate") as string | null;
    const customRate = customRateStr ? parseFloat(customRateStr) : undefined;

    await useCase.execute({
      orderId,
      collectionId,
      supplier,
      orderDate,
      exchangeRate,
      shippingEur,
      notes,
      items,
      registrarPago,
      accountId,
      accountCurrency: accCurrency,
      customRate,
    });

    revalidatePath(`/collections/${collectionId}`);
    return { success: true };
  } catch (error) {
    Sentry.captureException(error);
    return { error: error instanceof Error ? error.message : MESSAGES.ERRORS.UNKNOWN };
  }
}

export async function receivePurchaseOrderAction(
  orderId: string,
  collectionId: string,
  formData: FormData,
) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  const shippingEur = parseFloat(formData.get("shippingEur") as string) || 0;
  const itemsJson = formData.get("receivedItems") as string;
  const receivedItems = JSON.parse(itemsJson) as { itemId: string; quantityReceived: number }[];

  try {
    const financialRepo = new SupabaseFinancialRepository(supabase);
    const useCase = new ConfirmPurchaseReceipt(repo, financialRepo);

    const registrarEnvio = formData.get("registrarEnvio") === "true";
    const accountId = formData.get("accountId") as string;
    const accCurrency = formData.get("accountCurrency") as CurrencyType;
    const customRate = formData.get("customRate")
      ? parseFloat(formData.get("customRate") as string)
      : undefined;

    await useCase.execute({
      orderId,
      collectionId,
      shippingEur,
      receivedItems,
      registrarEnvio,
      accountId,
      accountCurrency: accCurrency,
      customRate,
    });

    revalidatePath(`/collections/${collectionId}`);
    return { success: true };
  } catch (error) {
    Sentry.captureException(error);
    return { error: error instanceof Error ? error.message : MESSAGES.ERRORS.UNKNOWN };
  }
}

export async function cancelPurchaseOrderAction(orderId: string, collectionId: string) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  try {
    const financialRepo = new SupabaseFinancialRepository(supabase);
    const useCase = new CancelPurchaseOrder(repo, financialRepo);
    await useCase.execute(orderId);

    revalidatePath(`/collections/${collectionId}`);
    return { success: true };
  } catch (error) {
    Sentry.captureException(error);
    return { error: error instanceof Error ? error.message : MESSAGES.ERRORS.UNKNOWN };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CSV IMPORT
// ─────────────────────────────────────────────────────────────────────────────

export async function importCsvAction(payload: ImportPurchaseOrderCsvInput) {
  const supabase = await createClient();
  const productRepo = new SupabaseProductRepository(supabase);
  const collectionRepo = getRepo(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);

  const useCase = new ImportPurchaseOrderCsv(productRepo, collectionRepo, financialRepo);

  try {
    const result = await useCase.execute(payload);

    if (result.success) {
      revalidatePath(`/collections/${payload.collectionId}`);
    }

    return result;
  } catch (error) {
    Sentry.captureException(error);
    return {
      success: false,
      error: error instanceof Error ? error.message : MESSAGES.ERRORS.CSV_IMPORT_FAILED,
    };
  }
}

export async function getPurchaseOrderTransactionAction(orderId: string) {
  const supabase = await createClient();
  const financialRepo = new SupabaseFinancialRepository(supabase);
  try {
    return await financialRepo.getTransactionByReference("PURCHASE_ORDER", orderId);
  } catch (error) {
    console.error("Error fetching financial transaction for PO:", error);
    return null;
  }
}

export async function getPurchaseOrderTransactionsAction(
  orderId: string,
): Promise<FinancialTransaction[]> {
  const supabase = await createClient();
  const financialRepo = new SupabaseFinancialRepository(supabase);
  try {
    return await financialRepo.getTransactionsByReference("PURCHASE_ORDER", orderId);
  } catch (error) {
    console.error("Error fetching financial transactions for PO:", error);
    return [];
  }
}
