import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { UpdateStock } from "../../../../core/use-cases/UpdateStock";
import { SupabaseInventoryRepository } from "../../../../infrastructure/supabase/SupabaseInventoryRepository";

/**
 * TEST DE INTEGRACIÓN: UpdateStock (Ajustes de Inventario)
 *
 * Este test valida que:
 * 1. Los ajustes manuales (Positivos/Negativos) actualicen el stock real.
 * 2. Se registre un movimiento en 'inventory_movements' para auditoría.
 * 3. Se respete el constraint SQL que impide stock negativo.
 */
describe("UpdateStock (Integración Inventario)", () => {
  let useCase: UpdateStock;
  let supabase: ReturnType<typeof createClient>;

  // Conjunto Estelar - SM - Negro (ID real del seed.sql)
  const variantId = "e5b4918e-05d8-4b5d-8b9f-2f4f7d91ade6";

  beforeAll(() => {
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    const inventoryRepo = new SupabaseInventoryRepository(supabase);
    useCase = new UpdateStock(inventoryRepo);
  });

  it("debería incrementar el stock manualmente (Auditoría Positiva)", async () => {
    // 1. Obtener stock inicial
    const { data: initialData } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    const typedInitialData = initialData as unknown as { stock: number } | null;
    const initialStock = typedInitialData?.stock || 0;

    // 2. Aumentar 10 unidades
    await useCase.execute(variantId, 10, "ADJUSTMENT");

    // 3. Verificar stock final
    const { data: finalData } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    const typedFinalData = finalData as unknown as { stock: number } | null;
    expect(typedFinalData?.stock).toBe(initialStock + 10);

    // 4. Verificar existencia del movimiento
    const { data: movement } = await supabase
      .from("inventory_movements")
      .select("*")
      .eq("variant_id", variantId)
      .eq("type", "ADJUSTMENT")
      .eq("quantity", 10)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    expect(movement).not.toBeNull();
  });

  it("debería disminuir el stock manualmente (Merma/Dañado)", async () => {
    const { data: initialData } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    const typedInitialData = initialData as unknown as { stock: number } | null;
    const initialStock = typedInitialData?.stock || 0;

    // Disminuir 5 unidades
    await useCase.execute(variantId, -5, "ADJUSTMENT");

    const { data: finalData } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    const typedFinalData = finalData as unknown as { stock: number } | null;
    expect(typedFinalData?.stock).toBe(initialStock - 5);
  });

  it("debería fallar si el ajuste resulta en stock negativo (Constraint SQL)", async () => {
    const { data: currentData } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    const typedCurrentData = currentData as unknown as { stock: number } | null;
    const currentStock = typedCurrentData?.stock || 0;

    // Intentar quitar más de lo que hay (ej. current + 100)
    const illegalAdjustment = -(currentStock + 100);

    // Debe fallar por el CHECK CONSTRAINT: check_stock_not_negative
    await expect(useCase.execute(variantId, illegalAdjustment, "ADJUSTMENT")).rejects.toThrow(
      /check_stock_not_negative/,
    );
  });
});
