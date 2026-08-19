import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseInventoryRepository } from "../../../infrastructure/supabase/SupabaseInventoryRepository";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("SupabaseInventoryRepository Integration (Infraestructura)", () => {
  let repository: SupabaseInventoryRepository;

  beforeAll(() => {
    repository = new SupabaseInventoryRepository(supabase);
  });

  async function setupTestData() {
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // 1. Categoría
    const { data: category } = await supabase
      .from("categories")
      .insert({
        name: `InvCat-${uniqueSuffix}`,
        slug: `inv-cat-${uniqueSuffix}`,
        code: `I${uniqueSuffix.slice(-4)}`,
      })
      .select()
      .single();

    // 2. Producto con Imagen
    const { data: product } = await supabase
      .from("products")
      .insert({
        name: `InvProd-${uniqueSuffix}`,
        slug: `inv-prod-${uniqueSuffix}`,
        category_id: category.id,
      })
      .select()
      .single();

    // 3. Imágenes del producto (una roja y una azul)
    await supabase.from("product_images").insert([
      { product_id: product.id, url: "http://test.com/red.jpg", color: "Rojo" },
      { product_id: product.id, url: "http://test.com/blue.jpg", color: "Azul" },
    ]);

    // 4. Variantes (una roja y una azul)
    const { data: reds } = await supabase
      .from("product_variants")
      .insert([
        { product_id: product.id, sku: `SKU-RED-${uniqueSuffix}`, color: "Rojo", price: 100 },
        { product_id: product.id, sku: `SKU-BLU-${uniqueSuffix}`, color: "Azul", price: 100 },
      ])
      .select();

    const redVariant = reds?.find((v) => v.color === "Rojo");
    const blueVariant = reds?.find((v) => v.color === "Azul");

    if (!redVariant || !blueVariant) throw new Error("Failed to setup variants");

    // 5. Stock inicial para Roja
    await supabase.from("inventory").insert({ variant_id: redVariant.id, stock: 10 });

    return {
      categoryId: category.id,
      productId: product.id,
      redVariantId: redVariant.id,
      blueVariantId: blueVariant.id,
      uniqueSuffix,
    };
  }

  async function cleanupTestData(ctx: Awaited<ReturnType<typeof setupTestData>>) {
    await supabase
      .from("inventory_movements")
      .delete()
      .in("variant_id", [ctx.redVariantId, ctx.blueVariantId]);
    await supabase
      .from("inventory")
      .delete()
      .in("variant_id", [ctx.redVariantId, ctx.blueVariantId]);
    await supabase
      .from("product_variants")
      .delete()
      .in("id", [ctx.redVariantId, ctx.blueVariantId]);
    await supabase.from("product_images").delete().eq("product_id", ctx.productId);
    await supabase.from("products").delete().eq("id", ctx.productId);
    await supabase.from("categories").delete().eq("id", ctx.categoryId);
  }

  describe("lectura de stock", () => {
    it("debería obtener el stock de una variante existente", async () => {
      const ctx = await setupTestData();
      try {
        const inventory = await repository.getStockByVariant(ctx.redVariantId);
        expect(inventory?.stock).toBe(10);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería retornar null si la variante no existe en el inventario", async () => {
      const ctx = await setupTestData();
      try {
        const inventory = await repository.getStockByVariant(ctx.blueVariantId); // Existe variante pero no fila en inventory
        expect(inventory).toBeNull();
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });

  describe("getPaginatedStock (búsqueda)", () => {
    it("debería encontrar resultados buscando por SKU", async () => {
      const ctx = await setupTestData();
      try {
        const { stock, total } = await repository.getPaginatedStock({
          page: 1,
          limit: 10,
          search: `SKU-RED-${ctx.uniqueSuffix}`,
        });

        expect(total).toBe(1);
        expect(stock[0]?.variantId).toBe(ctx.redVariantId);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería encontrar resultados buscando por nombre de producto", async () => {
      const ctx = await setupTestData();
      try {
        const { stock, total } = await repository.getPaginatedStock({
          page: 1,
          limit: 10,
          search: `InvProd-${ctx.uniqueSuffix}`,
        });

        expect(total).toBe(1);
        expect(stock[0]?.variantId).toBe(ctx.redVariantId);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería retornar vacío (sin lanzar error) cuando no hay coincidencias", async () => {
      const ctx = await setupTestData();
      try {
        const { stock, total } = await repository.getPaginatedStock({
          page: 1,
          limit: 10,
          search: `sin-coincidencias-${ctx.uniqueSuffix}`,
        });

        expect(total).toBe(0);
        expect(stock).toHaveLength(0);
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });

  describe("updateStock (Escritura Directa)", () => {
    it("debería crear un registro de inventario si no existe (upsert)", async () => {
      const ctx = await setupTestData();
      try {
        // blueVariantId no tiene stock inicial
        await repository.updateStock(ctx.blueVariantId, 5, "RESTOCK");

        const inventory = await repository.getStockByVariant(ctx.blueVariantId);
        expect(inventory?.stock).toBe(5);

        // Validar movimiento
        const movements = await repository.getMovementsByVariant(ctx.blueVariantId);
        expect(movements).toHaveLength(1);
        expect(movements[0].type).toBe("RESTOCK");
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });

  describe("getShrinkageValue (mermas valorizadas)", () => {
    it("valoriza solo los ajustes LOSS/DAMAGE/THEFT, excluyendo CORRECTION", async () => {
      const ctx = await setupTestData();
      try {
        await repository.updateStock(ctx.blueVariantId, 10, "RESTOCK");

        // El lote se crea con unit_cost_bs=0 vía updateStock; se fija un costo
        // conocido para poder verificar la valorización.
        await supabase
          .from("inventory_lots")
          .update({ unit_cost_bs: 25 })
          .eq("variant_id", ctx.blueVariantId);

        await repository.updateStock(ctx.blueVariantId, -3, "ADJUSTMENT", undefined, "LOSS");
        await repository.updateStock(ctx.blueVariantId, -2, "ADJUSTMENT", undefined, "CORRECTION");

        const startDate = new Date(Date.now() - 60_000).toISOString();
        const endDate = new Date(Date.now() + 60_000).toISOString();

        const { totalValue, totalUnits } = await repository.getShrinkageValue(startDate, endDate);

        expect(totalUnits).toBe(3);
        expect(totalValue).toBe(75); // 3 unidades * 25 Bs
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });

  describe("consultas complejas (getAllStock / getVariantDetail)", () => {
    it("debería asociar la imagen correcta según el color de la variante", async () => {
      const ctx = await setupTestData();
      try {
        // Aseguramos stock para ambas para que salgan en getAllStock
        await repository.updateStock(ctx.blueVariantId, 1, "ADJUSTMENT");

        const allStock = await repository.getAllStock();

        const redData = allStock.find((s) => s.variantId === ctx.redVariantId);
        const blueData = allStock.find((s) => s.variantId === ctx.blueVariantId);

        // La lógica de SupabaseInventoryRepository asocia imagen.color con variant.color
        expect(redData?.productData?.imageUrl).toContain("red.jpg");
        expect(blueData?.productData?.imageUrl).toContain("blue.jpg");
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería obtener el detalle completo con historial cronológico", async () => {
      const ctx = await setupTestData();
      try {
        // Realizar varios movimientos
        await repository.updateStock(ctx.redVariantId, 5, "RESTOCK"); // 10 -> 15
        await repository.updateStock(ctx.redVariantId, -2, "SALE"); // 15 -> 13

        const detail = await repository.getVariantDetail(ctx.redVariantId);

        expect(detail?.stock).toBe(13);
        expect(detail?.variantData.id).toBe(ctx.redVariantId);
        expect(detail?.productData.name).toBe(`InvProd-${ctx.uniqueSuffix}`);

        // El historial debe tener al menos 2 movimientos (compra y venta)
        // La serie inicial de insert no crea movimiento si se hizo directo,
        // pero updateStock sí crea movimientos.
        expect(detail?.movements.length).toBeGreaterThanOrEqual(2);
        // updateStock negative branch clasifica el movimiento como ADJUSTMENT
        // en el schema actual (la p_movement_type controla la rama positiva).
        expect(["SALE", "ADJUSTMENT"]).toContain(detail?.movements[0].type);
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });
});
