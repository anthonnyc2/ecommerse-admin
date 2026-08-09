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
import type { PaymentInput } from "@/core/use-cases/RegisterPurchaseOrder";
import { ConfirmPurchaseReceipt } from "@/core/use-cases/ConfirmPurchaseReceipt";
import { UpdatePurchaseOrder } from "@/core/use-cases/UpdatePurchaseOrder";
import { CancelPurchaseOrder } from "@/core/use-cases/CancelPurchaseOrder";
import { ReversePurchaseOrder } from "@/core/use-cases/ReversePurchaseOrder";
import { OrderReversalBlockedError } from "@/core/domain/errors/OrderReversalBlockedError";
import type { FinancialTransaction } from "@/core/domain/entities/Transaction";
import type { CatalogCandidate, ConsumedLotInfo } from "@/core/domain/entities/Collection";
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

  const paymentsJson = formData.get("payments") as string | null;
  const payments = paymentsJson ? (JSON.parse(paymentsJson) as PaymentInput[]) : undefined;

  try {
    const useCase = new RegisterPurchaseOrder(repo);

    await useCase.execute({
      collectionId,
      supplier,
      orderDate,
      exchangeRate,
      shippingEur,
      notes,
      items,
      payments,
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
    const useCase = new UpdatePurchaseOrder(repo);

    const paymentsJson = formData.get("payments") as string | null;
    const payments = paymentsJson ? (JSON.parse(paymentsJson) as PaymentInput[]) : undefined;

    await useCase.execute({
      orderId,
      collectionId,
      supplier,
      orderDate,
      exchangeRate,
      shippingEur,
      notes,
      items,
      payments,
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

    const paymentsJson = formData.get("payments") as string | null;
    const payments = paymentsJson ? (JSON.parse(paymentsJson) as PaymentInput[]) : undefined;

    await useCase.execute({
      orderId,
      collectionId,
      shippingEur,
      receivedItems,
      payments,
    });

    revalidatePath(`/collections/${collectionId}`);
    return { success: true };
  } catch (error) {
    Sentry.captureException(error);
    return { error: error instanceof Error ? error.message : MESSAGES.ERRORS.UNKNOWN };
  }
}

export async function cancelPurchaseOrderAction(
  orderId: string,
  collectionId: string,
  deleteCatalog = false,
) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  try {
    const useCase = new CancelPurchaseOrder(repo);
    await useCase.execute(orderId, deleteCatalog);

    revalidatePath(`/collections/${collectionId}`);
    return { success: true };
  } catch (error) {
    Sentry.captureException(error);
    return { error: error instanceof Error ? error.message : MESSAGES.ERRORS.UNKNOWN };
  }
}

export async function getCatalogCandidatesForOrderAction(
  orderId: string,
): Promise<CatalogCandidate[]> {
  const supabase = await createClient();
  const repo = getRepo(supabase);
  try {
    return await repo.getCatalogCandidatesForOrder(orderId);
  } catch (error) {
    console.error("Error fetching catalog candidates for PO:", error);
    return [];
  }
}

export async function getConsumedLotsForOrderAction(orderId: string): Promise<ConsumedLotInfo[]> {
  const supabase = await createClient();
  const repo = getRepo(supabase);
  try {
    return await repo.getConsumedLotsForOrder(orderId);
  } catch (error) {
    console.error("Error fetching consumed lots for PO:", error);
    return [];
  }
}

export async function reversePurchaseOrderAction(
  orderId: string,
  collectionId: string,
  reason?: string,
) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  try {
    const useCase = new ReversePurchaseOrder(repo);
    await useCase.execute(orderId, reason || null);

    revalidatePath(`/collections/${collectionId}`);
    return { success: true };
  } catch (error) {
    Sentry.captureException(error);
    if (error instanceof OrderReversalBlockedError) {
      return { error: error.message, consumedLots: error.consumedLots };
    }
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

  const useCase = new ImportPurchaseOrderCsv(productRepo, collectionRepo);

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
