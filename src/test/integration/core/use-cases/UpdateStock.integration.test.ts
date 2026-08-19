import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { UpdateStock } from "../../../../core/use-cases/UpdateStock";
import { SupabaseInventoryRepository } from "../../../../infrastructure/supabase/SupabaseInventoryRepository";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("UpdateStock (Integración Inventario)", () => {
  let useCase: UpdateStock;

  beforeAll(() => {
    const inventoryRepo = new SupabaseInventoryRepository(supabase);
    useCase = new UpdateStock(inventoryRepo);
  });

  async function setupTestData(initialStock: number = 0) {
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // Create Category
    const { data: category } = await supabase
      .from("categories")
      .insert({
        name: `StockCat-${uniqueSuffix}`,
        slug: `stock-cat-${uniqueSuffix}`,
        code: `S${uniqueSuffix.slice(-4)}`,
      })
      .select()
      .single();

    // Create Product
    const { data: product } = await supabase
      .from("products")
      .insert({
        name: `StockProd-${uniqueSuffix}`,
        slug: `stock-prod-${uniqueSuffix}`,
        category_id: category.id,
      })
      .select()
      .single();

    // Create Variant
    const { data: variant } = await supabase
      .from("product_variants")
      .insert({
        product_id: product.id,
        sku: `SKU-S-${uniqueSuffix}`,
        price: 100,
      })
      .select()
      .single();

    // Set Initial Stock
    await supabase.from("inventory").upsert({ variant_id: variant.id, stock: initialStock });

    return {
      categoryId: category.id,
      productId: product.id,
      variantId: variant.id,
      uniqueSuffix,
    };
  }

  async function cleanupTestData(ctx: Awaited<ReturnType<typeof setupTestData>>) {
    await supabase.from("inventory_movements").delete().eq("variant_id", ctx.variantId);
    await supabase.from("inventory").delete().eq("variant_id", ctx.variantId);
    await supabase.from("product_variants").delete().eq("id", ctx.variantId);
    await supabase.from("products").delete().eq("id", ctx.productId);
    await supabase.from("categories").delete().eq("id", ctx.categoryId);
  }

  it("debería incrementar el stock manualmente (Auditoría Positiva)", async () => {
    const ctx = await setupTestData(5);
    try {
      // 1. Aumentar 10 unidades
      await useCase.execute(ctx.variantId, 10, "ADJUSTMENT");

      // 2. Verificar stock final
      const { data: inventory } = await supabase
        .from("inventory")
        .select("stock")
        .eq("variant_id", ctx.variantId)
        .single();

      expect(inventory?.stock).toBe(15); // 5 inicial + 10

      // 3. Verificar existencia del movimiento
      const { data: movement } = await supabase
        .from("inventory_movements")
        .select("*")
        .eq("variant_id", ctx.variantId)
        .eq("type", "ADJUSTMENT")
        .eq("quantity", 10)
        .single();

      expect(movement).not.toBeNull();
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería disminuir el stock manualmente (Merma/Dañado)", async () => {
    const ctx = await setupTestData(20);
    try {
      // Disminuir 5 unidades
      await useCase.execute(ctx.variantId, -5, "ADJUSTMENT", undefined, "LOSS");

      const { data: inventory } = await supabase
        .from("inventory")
        .select("stock")
        .eq("variant_id", ctx.variantId)
        .single();

      expect(inventory?.stock).toBe(15); // 20 inicial - 5
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería fallar si el ajuste resulta en stock negativo (Constraint SQL)", async () => {
    const ctx = await setupTestData(10);
    try {
      // Intentar quitar 11 unidades (cuando solo hay 10)
      const illegalAdjustment = -11;

      // Con el ledger FIFO, el ajuste aborta con "Adjustment leaves variant ...
      // short by N units" desde la RPC porque no hay lotes con suficiente
      // remaining_quantity. El aggregate-stock CHECK constraint solo dispara
      // si la lógica de lotes permitiera dejar aggregate stock negativo.
      await expect(
        useCase.execute(ctx.variantId, illegalAdjustment, "ADJUSTMENT", undefined, "LOSS"),
      ).rejects.toThrow(/short by|check_stock_not_negative/);
    } finally {
      await cleanupTestData(ctx);
    }
  });
});
