import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { UpdatePurchaseOrder } from "@/core/use-cases/UpdatePurchaseOrder";
import { RegisterPurchaseOrder } from "@/core/use-cases/RegisterPurchaseOrder";

// Setup Supabase Client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("UpdatePurchaseOrder Integration Test", () => {
  const collectionRepo = new SupabaseCollectionRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const productRepo = new SupabaseProductRepository(supabase);

  const registerPurchaseOrder = new RegisterPurchaseOrder(collectionRepo);
  const updatePurchaseOrder = new UpdatePurchaseOrder(collectionRepo);
  const MOCK_DATE = "2026-04-01";

  async function setupTestData() {
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // 1. Create Collection
    const collection = await collectionRepo.create({
      name: `Update Test Coll ${uniqueSuffix}`,
      season: "2026-UPDT",
    });

    // 2. Create Account with balance
    const { data: account, error: accError } = await supabase
      .from("financial_accounts")
      .insert({
        name: `Update Test Bank ${uniqueSuffix}`,
        type: "BANK",
        currency: "BOB",
      })
      .select()
      .single();

    if (accError || !account) {
      console.error("Account setup failed:", accError);
      throw new Error("Error al crear cuenta: " + accError?.message);
    }

    await financialRepo.createTransaction({
      accountId: account.id,
      type: "INCOME",
      amount: 10000,
      currency: "BOB",
      referenceType: "INITIAL_BALANCE",
      description: "Balance inicial",
    });

    // 3. Create Category, Product and Variant
    const categoryName = `Cat Update ${uniqueSuffix}`;
    const { data: category, error: catError } = await supabase
      .from("categories")
      .insert({
        name: categoryName,
        slug: `cat-updt-${uniqueSuffix}`,
        code: `U${uniqueSuffix.slice(-4)}`,
      })
      .select()
      .single();

    if (catError || !category) {
      console.error("Category setup failed:", catError);
      throw new Error("Error al crear categoría: " + catError?.message);
    }

    const product = await productRepo.createProduct({
      name: `Prod Update ${uniqueSuffix}`,
      slug: `prod-updt-${uniqueSuffix}`,
      category: categoryName,
      categoryId: category.id,
      active: true,
      brand: "UpdateBrand",
      description: "",
    });

    const variants = await productRepo.createProductVariants([
      {
        productId: product.id,
        sku: `SKU-UPDT-${uniqueSuffix}`,
        price: 150,
        compareAtPrice: null,
        costEur: 10,
        shippingEur: 0,
        exchangeRate: 8,
        costPriceBs: 80,
        color: "Negro",
        size: "L",
      },
    ]);

    return {
      collectionId: collection.id,
      accountId: account.id,
      categoryId: category.id,
      productId: product.id,
      variantId: variants[0].id,
      uniqueSuffix,
    };
  }

  async function cleanupTestData(ctx: Awaited<ReturnType<typeof setupTestData>>) {
    if (!ctx) return;
    await supabase.from("purchase_order_items").delete().eq("variant_id", ctx.variantId);
    await supabase.from("purchase_orders").delete().eq("collection_id", ctx.collectionId);
    await supabase.from("collections").delete().eq("id", ctx.collectionId);
    await supabase.from("financial_transactions").delete().eq("account_id", ctx.accountId);
    await supabase.from("financial_accounts").delete().eq("id", ctx.accountId);
    await supabase.from("product_variants").delete().eq("id", ctx.variantId);
    await supabase.from("products").delete().eq("id", ctx.productId);
    await productRepo.deleteCategory(ctx.categoryId);
  }

  it("debería actualizar la cabecera del pedido (proveedor y notas) correctamente", async () => {
    const ctx = await setupTestData();
    try {
      // 1. Crear pedido inicial (PENDING)
      const order = await registerPurchaseOrder.execute({
        collectionId: ctx.collectionId,
        orderDate: MOCK_DATE,
        exchangeRate: 8.5,
        items: [{ variantId: ctx.variantId, quantityOrdered: 10, costEur: 10 }],
        supplier: "Original Supplier",
        notes: "Original Notes",
      });

      // 2. Actualizar pedido
      const updatedOrder = await updatePurchaseOrder.execute({
        orderId: order.id,
        collectionId: ctx.collectionId,
        orderDate: "2026-04-02",
        exchangeRate: 8.5,
        items: [{ variantId: ctx.variantId, quantityOrdered: 10, costEur: 10 }], // Mismos items
        supplier: "Updated Supplier",
        notes: "Updated Notes",
      });

      expect(updatedOrder.supplier).toBe("Updated Supplier");
      expect(updatedOrder.notes).toBe("Updated Notes");
      expect(updatedOrder.orderDate).toBe("2026-04-02");
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería reemplazar la transacción financiera anterior cuando se editan montos", async () => {
    const ctx = await setupTestData();
    try {
      // 1. Crear pedido con pago (10 items * 10 cost * 8.5 rate = 850 BOB)
      const order = await registerPurchaseOrder.execute({
        collectionId: ctx.collectionId,
        orderDate: MOCK_DATE,
        exchangeRate: 8.5,
        items: [{ variantId: ctx.variantId, quantityOrdered: 10, costEur: 10 }],
        supplier: "Supplier Edit Fin",
        payments: [{ accountId: ctx.accountId, amount: 850, currency: "BOB", exchangeRate: 8.5 }],
      });

      // Verificar transacciones antes
      const { data: txsBefore } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("reference_id", order.id);
      expect(txsBefore).toHaveLength(1);
      expect(txsBefore![0].amount).toBe(850);

      // 2. Actualizar pedido cambiando cantidad (20 items * 10 cost * 8.5 rate = 1700 BOB)
      await updatePurchaseOrder.execute({
        orderId: order.id,
        collectionId: ctx.collectionId,
        orderDate: MOCK_DATE,
        exchangeRate: 8.5,
        items: [{ variantId: ctx.variantId, quantityOrdered: 20, costEur: 10 }],
        supplier: "Supplier Edit Fin",
        payments: [{ accountId: ctx.accountId, amount: 1700, currency: "BOB", exchangeRate: 8.5 }],
      });

      // 3. Verificar impacto financiero
      const { data: txsAfter } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("reference_id", order.id);

      // Debe haber exactamente 1 transacción (la nueva)
      expect(txsAfter).toHaveLength(1);
      expect(txsAfter![0].amount).toBe(1700);
      expect(txsAfter![0].id).not.toBe(txsBefore![0].id); // ID diferente as it was recreated
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería utilizar customRate si se proporciona durante la actualización", async () => {
    const ctx = await setupTestData();
    try {
      const order = await registerPurchaseOrder.execute({
        collectionId: ctx.collectionId,
        orderDate: MOCK_DATE,
        exchangeRate: 8.5,
        items: [{ variantId: ctx.variantId, quantityOrdered: 5, costEur: 20 }],
        supplier: "Supplier Rate Test",
      });

      // Actualizar con customRate: 5 items * 20 cost * 9.5 custom rate = 950 BOB
      await updatePurchaseOrder.execute({
        orderId: order.id,
        collectionId: ctx.collectionId,
        orderDate: MOCK_DATE,
        exchangeRate: 8.5,
        items: [{ variantId: ctx.variantId, quantityOrdered: 5, costEur: 20 }],
        supplier: "Supplier Rate Test",
        payments: [{ accountId: ctx.accountId, amount: 950, currency: "BOB", exchangeRate: 9.5 }],
      });

      const { data: transaction } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("reference_id", order.id)
        .single();

      expect(transaction?.amount).toBe(950);
      expect(transaction?.exchange_rate).toBe(9.5);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("no debería perder la transacción original si el nuevo pago excede el saldo disponible", async () => {
    const ctx = await setupTestData();
    try {
      // 1. Crear pedido con pago válido (10 * 10 * 8.5 = 850 BOB, cuenta tiene 10000)
      const order = await registerPurchaseOrder.execute({
        collectionId: ctx.collectionId,
        orderDate: MOCK_DATE,
        exchangeRate: 8.5,
        items: [{ variantId: ctx.variantId, quantityOrdered: 10, costEur: 10 }],
        supplier: "Supplier Overdraft Edit",
        payments: [{ accountId: ctx.accountId, amount: 850, currency: "BOB", exchangeRate: 8.5 }],
      });

      const { data: txsBefore } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("reference_id", order.id);
      expect(txsBefore).toHaveLength(1);

      // 2. Intentar editar con un pago que excede el saldo disponible (más de 10000 BOB)
      await expect(
        updatePurchaseOrder.execute({
          orderId: order.id,
          collectionId: ctx.collectionId,
          orderDate: MOCK_DATE,
          exchangeRate: 8.5,
          items: [{ variantId: ctx.variantId, quantityOrdered: 10, costEur: 10 }],
          supplier: "Supplier Overdraft Edit",
          payments: [
            { accountId: ctx.accountId, amount: 999999, currency: "BOB", exchangeRate: 8.5 },
          ],
        }),
      ).rejects.toThrow();

      // 3. La transacción original debe seguir intacta (no se perdió al fallar el reemplazo)
      const { data: txsAfter } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("reference_id", order.id);
      expect(txsAfter).toHaveLength(1);
      expect(txsAfter![0].id).toBe(txsBefore![0].id);
      expect(txsAfter![0].amount).toBe(850);
    } finally {
      await cleanupTestData(ctx);
    }
  });
});
