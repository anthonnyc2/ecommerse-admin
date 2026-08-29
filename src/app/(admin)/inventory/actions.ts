"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { UpdateStock } from "@/core/use-cases/UpdateStock";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { AdjustmentReason } from "@/core/domain/entities/Inventory";
import { revalidatePath } from "next/cache";
import { revalidateCatalog } from "@/lib/revalidate";
import { getCurrentRole, isAdmin } from "@/lib/auth/role";

const VALID_ADJUSTMENT_REASONS: AdjustmentReason[] = ["LOSS", "DAMAGE", "THEFT", "CORRECTION"];

function parseAdjustmentReason(formData: FormData): AdjustmentReason | undefined {
  const raw = formData.get("reason") as string | null;
  if (!raw) return undefined;
  if (!VALID_ADJUSTMENT_REASONS.includes(raw as AdjustmentReason)) {
    throw new Error("Motivo de ajuste inválido.");
  }
  return raw as AdjustmentReason;
}

export async function restockAction(prevState: unknown, formData: FormData) {
  try {
    const variantId = formData.get("variantId") as string;
    const quantity = Number(formData.get("quantity"));

    if (!variantId) throw new Error("Debes seleccionar una variante.");
    if (isNaN(quantity) || quantity <= 0)
      throw new Error("La cantidad debe ser un número mayor a 0.");

    const supabase = await createClient();
    const role = await getCurrentRole(supabase);
    if (!isAdmin(role)) {
      return { error: "No autorizado" };
    }

    const repository = new SupabaseInventoryRepository(supabase);
    const useCase = new UpdateStock(repository);

    await useCase.execute(variantId, quantity, "RESTOCK");

    revalidatePath("/inventory");
    revalidateCatalog();
    return { success: true };
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message };
  }
}

export async function inventoryAdjustmentAction(prevState: unknown, formData: FormData) {
  try {
    const variantId = formData.get("variantId") as string;
    const quantity = Number(formData.get("quantity")); // Can be negative
    const type = formData.get("type") as "RESTOCK" | "ADJUSTMENT" | "RETURN" | "SALE";
    const reason = parseAdjustmentReason(formData);

    if (!variantId) throw new Error("ID de variante falta.");
    if (isNaN(quantity) || quantity === 0)
      throw new Error("La cantidad debe ser un número distinto de 0.");

    const supabase = await createClient();
    const role = await getCurrentRole(supabase);
    if (!isAdmin(role)) {
      return { error: "No autorizado" };
    }

    const repository = new SupabaseInventoryRepository(supabase);
    const useCase = new UpdateStock(repository);

    await useCase.execute(variantId, quantity, type, undefined, reason);

    revalidatePath("/inventory");
    revalidatePath(`/inventory/${variantId}`);
    revalidateCatalog();
    return { success: true };
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message };
  }
}
