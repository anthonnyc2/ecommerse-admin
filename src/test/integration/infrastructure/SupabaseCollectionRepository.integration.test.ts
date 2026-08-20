import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseCollectionRepository } from "../../../infrastructure/supabase/SupabaseCollectionRepository";
import { SupabaseInventoryRepository } from "../../../infrastructure/supabase/SupabaseInventoryRepository";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("SupabaseCollectionRepository Integration (Colecciones & Pedidos)", () => {
  let repository: SupabaseCollectionRepository;
  const FUTURE_DATE = "2099-01-01";
  const TEST_SUPPLIER = "Test Supplier";

  beforeAll(() => {
    repository = new SupabaseCollectionRepository(supabase);
  });

  async function setupTestData() {
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // 1. Categoría y Producto
    const { data: category } = await supabase
      .from("categories")
      .insert({
        name: `CollCat-${uniqueSuffix}`,
        slug: `coll-cat-${uniqueSuffix}`,
        code: `C${uniqueSuffix.slice(-4)}`,
      })
      .select()
      .single();

    const { data: product } = await supabase
      .from("products")
      .insert({
        name: `CollProd-${uniqueSuffix}`,
        slug: `coll-prod-${uniqueSuffix}`,
        category_id: category.id,
      })
      .select()
      .single();

    // 2. Variante
    const { data: variant } = await supabase
      .from("product_variants")
      .insert({
        product_id: product.id,
        sku: `SKU-C-${uniqueSuffix}`,
        price: 100,
      })
      .select()
      .single();

    return {
      categoryId: category.id,
      productId: product.id,
      variantId: variant.id,
      uniqueSuffix,
    };
  }

  async function cleanupTestData(ctx: Awaited<ReturnType<typeof setupTestData>>) {
    // Delete any inventory_lot_allocations / inventory_lots that reference
    // purchase_order_items for orders involving this variant. The new ledger
    // has RESTRICT FKs from inventory_lots.purchase_order_item_id to
    // purchase_order_items.id, so we must clean lots before items.
    const { data: lots } = await supabase
      .from("inventory_lots")
      .select("id")
      .eq("variant_id", ctx.variantId);
    for (const lot of lots ?? []) {
      await supabase.from("inventory_lot_allocations").delete().eq("inventory_lot_id", lot.id);
    }
    await supabase.from("inventory_lots").delete().eq("variant_id", ctx.variantId);

    // Delete potential orders/items
    const { data: orders } = await supabase.from("purchase_orders").select("id");
    if (orders) {
      await supabase
        .from("purchase_order_items")
        .delete()
        .in(
          "purchase_order_id",
          orders.map((o) => o.id),
        );
      await supabase
        .from("purchase_orders")
        .delete()
        .in(
          "id",
          orders.map((o) => o.id),
        );
    }

    // Movements / sale items / inventory tied to this variant.
    const { data: saleItemRows } = await supabase
      .from("sale_items")
      .select("id")
      .eq("variant_id", ctx.variantId);
    for (const si of saleItemRows ?? []) {
      await supabase.from("inventory_lot_allocations").delete().eq("sale_item_id", si.id);
    }
    await supabase.from("inventory_movements").delete().eq("variant_id", ctx.variantId);
    await supabase.from("sale_items").delete().eq("variant_id", ctx.variantId);
    await supabase.from("inventory").delete().eq("variant_id", ctx.variantId);
    await supabase.from("product_variants").delete().eq("id", ctx.variantId);
    await supabase.from("products").delete().eq("id", ctx.productId);
    await supabase.from("categories").delete().eq("id", ctx.categoryId);
  }

  describe("Colecciones (CRUD & ROI)", () => {
    it("debería crear, actualizar y listar una colección con sus estadísticas de ROI", async () => {
      const ctx = await setupTestData();
      try {
        // 1. CREATE
        const collection = await repository.create({
          name: `Temporada ${ctx.uniqueSuffix}`,
          season: "Invierno 2099",
          notes: "Test de ROI",
        });
        expect(collection.id).toBeDefined();

        // 2. UPDATE
        await repository.update(collection.id, { notes: "Nota Actualizada" });

        // 3. GET BY ID (Validando ROI inicial)
        const fetched = await repository.getById(collection.id);
        expect(fetched?.notes).toBe("Nota Actualizada");
        expect(Number(fetched?.totalInvestedBs)).toBe(0);
        expect(Number(fetched?.totalRecoveredBs)).toBe(0);

        await repository.delete(collection.id);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería reflejar la inversión (totalInvestedBs) al recibir un pedido en la colección", async () => {
      const ctx = await setupTestData();
      try {
        const collection = await repository.create({ name: `ROI-Test-${ctx.uniqueSuffix}` });

        // Crear Pedido: 10 unidades a 20 EUR (Tasa 10) = 200 EUR = 2000 BOB
        const po = await repository.createPurchaseOrderFull({
          collectionId: collection.id,
          supplier: TEST_SUPPLIER,
          orderDate: new Date().toISOString().split("T")[0],
          exchangeRate: 10,
          items: [{ variantId: ctx.variantId, quantityOrdered: 10, costEur: 20 }],
        });

        // Recibir Pedido (Active ROI)
        await repository.receivePurchaseOrder(po.id, {
          receivedItems: [{ itemId: po.items[0].id, quantityReceived: 10 }],
          shippingEur: 0,
          exchangeRate: 10,
        });

        const stats = await repository.getById(collection.id);
        // Expect: 10 * 20 * 10 = 2000
        expect(Number(stats?.totalInvestedBs)).toBe(2000);

        // Limpieza manual de PO para evitar conflictos en cleanup global
        await repository.deletePurchaseOrder(po.id);
        await repository.delete(collection.id);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería reflejar la merma (totalShrinkageBs) al aplicar una baja por pérdida (LOSS)", async () => {
      const ctx = await setupTestData();
      const inventoryRepository = new SupabaseInventoryRepository(supabase);
      try {
        const collection = await repository.create({ name: `Shrinkage-Test-${ctx.uniqueSuffix}` });

        // Pedido: 10 unidades a 20 EUR (Tasa 10) => unit_cost_bs = 200 Bs/unidad
        const po = await repository.createPurchaseOrderFull({
          collectionId: collection.id,
          supplier: TEST_SUPPLIER,
          orderDate: new Date().toISOString().split("T")[0],
          exchangeRate: 10,
          items: [{ variantId: ctx.variantId, quantityOrdered: 10, costEur: 20 }],
        });

        await repository.receivePurchaseOrder(po.id, {
          receivedItems: [{ itemId: po.items[0].id, quantityReceived: 10 }],
          shippingEur: 0,
          exchangeRate: 10,
        });

        // Baja de 3 unidades por pérdida (LOSS) — consume FIFO del único lote
        // existente (unit_cost_bs = 200), así que la merma esperada es 3 * 200 = 600
        await inventoryRepository.updateStock(ctx.variantId, -3, "ADJUSTMENT", undefined, "LOSS");

        const stats = await repository.getById(collection.id);
        expect(Number(stats?.totalShrinkageBs)).toBe(600);
        // totalInvestedBs no debe verse afectado por la merma (costo hundido histórico)
        expect(Number(stats?.totalInvestedBs)).toBe(2000);

        await repository.deletePurchaseOrder(po.id);
        await repository.delete(collection.id);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("no debería contar un ajuste de CORRECTION como merma (totalShrinkageBs)", async () => {
      const ctx = await setupTestData();
      const inventoryRepository = new SupabaseInventoryRepository(supabase);
      try {
        const collection = await repository.create({
          name: `NoShrinkage-Test-${ctx.uniqueSuffix}`,
        });

        const po = await repository.createPurchaseOrderFull({
          collectionId: collection.id,
          supplier: TEST_SUPPLIER,
          orderDate: new Date().toISOString().split("T")[0],
          exchangeRate: 10,
          items: [{ variantId: ctx.variantId, quantityOrdered: 10, costEur: 20 }],
        });

        await repository.receivePurchaseOrder(po.id, {
          receivedItems: [{ itemId: po.items[0].id, quantityReceived: 10 }],
          shippingEur: 0,
          exchangeRate: 10,
        });

        // Ajuste de -3 con motivo CORRECTION (no es merma real)
        await inventoryRepository.updateStock(
          ctx.variantId,
          -3,
          "ADJUSTMENT",
          undefined,
          "CORRECTION",
        );

        const stats = await repository.getById(collection.id);
        expect(Number(stats?.totalShrinkageBs)).toBe(0);

        await repository.deletePurchaseOrder(po.id);
        await repository.delete(collection.id);
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });

  describe("Pedidos (Purchase Orders Lifecycle)", () => {
    it("debería gestionar el ciclo completo: crear, actualizar items y recibir (Activación de Stock)", async () => {
      const ctx = await setupTestData();

      try {
        const collection = await repository.create({ name: `PO-Life-${ctx.uniqueSuffix}` });

        // 1. CREATE PENDING
        const po = await repository.createPurchaseOrderFull({
          collectionId: collection.id,
          orderDate: FUTURE_DATE,
          exchangeRate: 10,
          items: [{ variantId: ctx.variantId, quantityOrdered: 5, costEur: 50 }],
        });
        expect(po.status).toBe("PENDING");

        // 2. UPDATE (Items/ExchangeRate)
        const updatedPo = await repository.updatePurchaseOrderFull(po.id, {
          collectionId: collection.id,
          orderDate: FUTURE_DATE,
          exchangeRate: 12, // Cambiamos tasa
          items: [{ variantId: ctx.variantId, quantityOrdered: 8, costEur: 40 }], // Cambiamos qty/cost
        });
        expect(updatedPo.exchangeRate).toBe(12);
        expect(updatedPo.items[0].quantityOrdered).toBe(8);

        // 3. RECEIVE (Activación Automática de Stock vía Trigger)
        // Antes de recibir, el stock debería ser 0 (o lo que tenga el setup)
        const { data: initialStockData } = await supabase
          .from("inventory")
          .select("stock")
          .eq("variant_id", ctx.variantId)
          .maybeSingle();
        const stockBefore = initialStockData?.stock || 0;

        await repository.receivePurchaseOrder(po.id, {
          receivedItems: [{ itemId: updatedPo.items[0].id, quantityReceived: 8 }],
          shippingEur: 10,
          exchangeRate: 12,
        });

        // VERIFICAR ACTIVACIÓN DE STOCK (Trigger SQL)
        const { data: finalStock } = await supabase
          .from("inventory")
          .select("stock")
          .eq("variant_id", ctx.variantId)
          .single();
        expect(finalStock?.stock).toBe(stockBefore + 8);

        // VERIFICAR STATUS
        const finishedPo = await repository.getPurchaseOrderById(po.id);
        expect(finishedPo?.status).toBe("RECEIVED");

        await repository.deletePurchaseOrder(po.id);
        await repository.delete(collection.id);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería permitir cancelar un pedido pendiente", async () => {
      const ctx = await setupTestData();
      try {
        const collection = await repository.create({ name: `Cancel-PO-${ctx.uniqueSuffix}` });
        const po = await repository.createPurchaseOrderFull({
          collectionId: collection.id,
          orderDate: FUTURE_DATE,
          exchangeRate: 10,
          items: [{ variantId: ctx.variantId, quantityOrdered: 1, costEur: 10 }],
        });

        await repository.cancelPurchaseOrder(po.id);
        const cancelled = await repository.getPurchaseOrderById(po.id);
        expect(cancelled?.status).toBe("CANCELLED");

        await repository.deletePurchaseOrder(po.id);
        await repository.delete(collection.id);
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });
});
