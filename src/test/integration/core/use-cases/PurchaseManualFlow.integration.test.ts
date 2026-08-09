import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { RegisterPurchaseOrder } from "@/core/use-cases/RegisterPurchaseOrder";
import { ConfirmPurchaseReceipt } from "@/core/use-cases/ConfirmPurchaseReceipt";
import { CancelPurchaseOrder } from "@/core/use-cases/CancelPurchaseOrder";
import { CurrencyType } from "@/core/domain/entities/Account";

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("Purchase Manual Flow Integration Test", () => {
  const collectionRepo = new SupabaseCollectionRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const inventoryRepo = new SupabaseInventoryRepository(supabase);
  const productRepo = new SupabaseProductRepository(supabase);

  const registerPurchaseOrder = new RegisterPurchaseOrder(collectionRepo);
  const confirmPurchaseReceipt = new ConfirmPurchaseReceipt(collectionRepo, financialRepo);
  const cancelPurchaseOrder = new CancelPurchaseOrder(collectionRepo);

  // Helper para crear datos de prueba aislados
  async function setupTestData() {
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // 1. Crear Colección
    const collection = await collectionRepo.create({
      name: `Test Coll ${uniqueSuffix}`,
      season: "2026-TEST",
    });

    // 2. Crear Cuenta y Saldo inicial
    const { data: account, error: accError } = await supabase
      .from("financial_accounts")
      .insert({
        name: `Test Bank ${uniqueSuffix}`,
        type: "BANK",
        currency: "BOB",
      })
      .select()
      .single();

    if (accError || !account) {
      console.error("Account setup failed:", accError);
      throw new Error("Error al crear la cuenta de prueba: " + accError?.message);
    }

    const accountId = account.id;
    await supabase.from("financial_transactions").insert({
      account_id: accountId,
      type: "INCOME",
      amount: 10000,
      running_balance: 10000,
      currency: "BOB",
      reference_type: "INITIAL_BALANCE",
      description: "Saldo inicial para test",
    });

    // 3. Crear Categoría, Producto y Variante
    const { data: category, error: catError } = await supabase
      .from("categories")
      .insert({
        name: `Test Cat ${uniqueSuffix}`,
        slug: `test-cat-${uniqueSuffix}`,
        code: `T${uniqueSuffix.slice(-4)}`,
      })
      .select()
      .single();

    if (catError || !category) {
      console.error("Category setup failed:", catError);
      throw new Error("Error al crear categoría: " + catError?.message);
    }

    const product = await productRepo.createProduct({
      name: `Test Product ${uniqueSuffix}`,
      slug: `test-prod-${uniqueSuffix}`,
      category: category.name,
      categoryId: category.id,
      description: "Description",
      active: true,
      brand: "Test",
    });

    const variants = await productRepo.createProductVariants([
      {
        productId: product.id,
        sku: `SKU-${uniqueSuffix}`,
        price: 100,
        compareAtPrice: null,
        costEur: 10,
        shippingEur: 0,
        exchangeRate: 8,
        costPriceBs: 80,
        color: "Azul",
        size: "M",
      },
    ]);

    return {
      collectionId: collection.id,
      accountId,
      categoryId: category.id,
      productId: product.id,
      variantId: variants[0].id,
      uniqueSuffix,
    };
  }

  async function cleanupTestData(ids: {
    collectionId: string;
    accountId: string;
    categoryId: string;
    productId: string;
    variantId: string;
  }) {
    // Delete ledger rows that reference purchase_order_items / variant
    // before the cascade chain (inventory_lot_allocations → inventory_lots →
    // purchase_order_items).
    const { data: lots } = await supabase
      .from("inventory_lots")
      .select("id")
      .eq("variant_id", ids.variantId);
    for (const lot of lots ?? []) {
      await supabase.from("inventory_lot_allocations").delete().eq("inventory_lot_id", lot.id);
    }
    await supabase
      .from("inventory_lot_allocations")
      .delete()
      .in(
        "sale_item_id",
        (await supabase.from("sale_items").select("id").eq("variant_id", ids.variantId)).data?.map(
          (r) => r.id,
        ) ?? [],
      );
    await supabase.from("inventory_lots").delete().eq("variant_id", ids.variantId);
    await supabase.from("inventory_movements").delete().eq("variant_id", ids.variantId);
    await supabase.from("sale_items").delete().eq("variant_id", ids.variantId);
    await supabase.from("inventory").delete().eq("variant_id", ids.variantId);

    await supabase.from("purchase_order_items").delete().eq("variant_id", ids.variantId);
    await supabase.from("purchase_orders").delete().eq("collection_id", ids.collectionId);
    await supabase.from("collections").delete().eq("id", ids.collectionId);
    await supabase.from("financial_transactions").delete().eq("account_id", ids.accountId);
    await supabase.from("financial_accounts").delete().eq("id", ids.accountId);
    await supabase.from("product_variants").delete().eq("id", ids.variantId);
    await supabase.from("products").delete().eq("id", ids.productId);
    await productRepo.deleteCategory(ids.categoryId);
  }

  it("debería completar un flujo manual: Crear y Recibir", async () => {
    const ids = await setupTestData();
    try {
      // --- ESCENARIO 1: FLUJO DE RECEPCIÓN ---
      const orderData = {
        collectionId: ids.collectionId,
        orderDate: new Date().toISOString().split("T")[0],
        exchangeRate: 8.5,
        items: [{ variantId: ids.variantId, quantityOrdered: 10, costEur: 15 }],
        supplier: "Proveedor Recibir",
        registrarPago: true,
        accountId: ids.accountId,
        accountCurrency: "BOB" as CurrencyType,
      };

      const order = await registerPurchaseOrder.execute(orderData);
      expect(order.status).toBe("PENDING");

      const receiptData = {
        orderId: order.id,
        collectionId: ids.collectionId,
        shippingEur: 50,
        receivedItems: [{ itemId: order.items[0].id, quantityReceived: 10 }],
        registrarEnvio: true,
        accountId: ids.accountId,
        accountCurrency: "BOB" as CurrencyType,
      };

      const receivedOrder = await confirmPurchaseReceipt.execute(receiptData);
      expect(receivedOrder.status).toBe("RECEIVED");

      // Verificar Stock
      const stockInfo = await inventoryRepo.getStockByVariant(ids.variantId);
      expect(stockInfo?.stock).toBe(10);
    } finally {
      await cleanupTestData(ids);
    }
  });

  it("debería permitir cancelar un pedido PENDING y limpiar finanzas", async () => {
    const ids = await setupTestData();
    try {
      // --- ESCENARIO 2: CANCELACIÓN ---
      const orderData = {
        collectionId: ids.collectionId,
        orderDate: new Date().toISOString().split("T")[0],
        exchangeRate: 8.5,
        items: [{ variantId: ids.variantId, quantityOrdered: 5, costEur: 20 }],
        supplier: "Proveedor Cancelar",
        payments: [
          {
            accountId: ids.accountId,
            amount: 850,
            currency: "BOB" as CurrencyType,
            exchangeRate: 8.5,
          },
        ],
      };

      const order = await registerPurchaseOrder.execute(orderData);

      // Verificar que existe la transacción
      const { count: txCountBefore } = await supabase
        .from("financial_transactions")
        .select("*", { count: "exact", head: true })
        .eq("reference_id", order.id);
      expect(txCountBefore).toBe(1);

      // Cancelar
      await cancelPurchaseOrder.execute(order.id);

      // Verificar estado
      const { data: cancelledOrder } = await supabase
        .from("purchase_orders")
        .select("status")
        .eq("id", order.id)
        .single();
      expect(cancelledOrder?.status).toBe("CANCELLED");

      // Verificar que las finanzas se limpiaron
      const { count: txCountAfter } = await supabase
        .from("financial_transactions")
        .select("*", { count: "exact", head: true })
        .eq("reference_id", order.id);
      expect(txCountAfter).toBe(0);
    } finally {
      await cleanupTestData(ids);
    }
  });

  it("no debería dejar ningún pedido creado si la transacción financiera falla (atomicidad)", async () => {
    const ids = await setupTestData();
    try {
      const orderData = {
        collectionId: ids.collectionId,
        orderDate: new Date().toISOString().split("T")[0],
        exchangeRate: 8.5,
        items: [{ variantId: ids.variantId, quantityOrdered: 5, costEur: 20 }],
        supplier: "Proveedor Fallido",
        payments: [
          {
            accountId: "00000000-0000-0000-0000-000000000000",
            amount: 850,
            currency: "BOB" as CurrencyType,
            exchangeRate: 8.5,
          },
        ],
      };

      // Debe lanzar error
      await expect(registerPurchaseOrder.execute(orderData)).rejects.toThrow();

      // Verificar que NO existe ningún pedido en esa colección
      const { data: orders } = await supabase
        .from("purchase_orders")
        .select("*")
        .eq("collection_id", ids.collectionId);

      expect(orders).toHaveLength(0);
    } finally {
      await cleanupTestData(ids);
    }
  });
});
