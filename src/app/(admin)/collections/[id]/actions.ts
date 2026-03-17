"use server";

import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";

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
  const items = JSON.parse(itemsJson) as { variantId: string; quantityOrdered: number; costEur: number }[];

  if (!items || items.length === 0) {
    return { error: "Debes agregar al menos un producto al pedido." };
  }

  try {
    await repo.createPurchaseOrder({ collectionId, supplier, orderDate, exchangeRate, shippingEur, notes, items });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido" };
  }

  revalidatePath(`/collections/${collectionId}`);
  return { success: true };
}

export async function receivePurchaseOrderAction(
  orderId: string,
  collectionId: string,
  formData: FormData
) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  const shippingEur = parseFloat(formData.get("shippingEur") as string) || 0;
  const itemsJson = formData.get("receivedItems") as string;
  const receivedItems = JSON.parse(itemsJson) as { itemId: string; quantityReceived: number }[];

  try {
    await repo.receivePurchaseOrder(orderId, { shippingEur, receivedItems });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido" };
  }

  revalidatePath(`/collections/${collectionId}`);
  return { success: true };
}

export async function cancelPurchaseOrderAction(orderId: string, collectionId: string) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  try {
    await repo.cancelPurchaseOrder(orderId);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido" };
  }

  revalidatePath(`/collections/${collectionId}`);
  return { success: true };
}
