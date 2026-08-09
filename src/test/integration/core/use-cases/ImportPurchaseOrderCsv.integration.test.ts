import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { ImportPurchaseOrderCsv, CsvImportRow } from "@/core/use-cases/ImportPurchaseOrderCsv";

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("ImportPurchaseOrderCsv Integration Test", () => {
  const collectionRepo = new SupabaseCollectionRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const productRepo = new SupabaseProductRepository(supabase);

  const importUseCase = new ImportPurchaseOrderCsv(productRepo, collectionRepo);

  interface TestContext {
    collectionId: string;
    accountId: string;
    categoryName: string;
    categoryId: string;
    colorName: string;
    colorId: string;
  }

  const MOCK_DATE = "2026-04-01";

  async function setupTestData() {
    // 1. Crear Colección
    const collection = await collectionRepo.create({
      name: `CSV Test Coll ${Date.now()}`,
      season: "2026-CSV",
    });

    // 2. Crear Cuenta
    const { data: account, error: accError } = await supabase
      .from("financial_accounts")
      .insert({
        name: `CSV Test Bank ${Date.now()}`,
        type: "BANK",
        currency: "BOB",
      })
      .select()
      .single();

    if (accError || !account) throw new Error("Error al crear cuenta: " + accError?.message);

    // Saldo inicial
    await financialRepo.createTransaction({
      accountId: account.id,
      type: "INCOME",
      amount: 5000,
      currency: "BOB",
      referenceType: "INITIAL_BALANCE",
      description: "Saldo inicial",
    });

    // 3. Crear Categoría y Color Requeridos
    const categoryName = `Cat CSV ${Date.now()}`;
    const category = await productRepo.createCategory({
      name: categoryName,
      slug: `cat-csv-${Date.now()}`,
      code: "CSV",
    });

    const colorName = `Color CSV ${Date.now()}`;
    const color = await productRepo.createColor({
      name: colorName,
      hexCode: "#FF0000",
    });

    return {
      collectionId: collection.id,
      accountId: account.id,
      categoryName,
      categoryId: category.id,
      colorName,
      colorId: color.id,
    };
  }

  async function cleanup(ctx: TestContext) {
    if (!ctx) return;
    await supabase
      .from("purchase_order_items")
      .delete()
      .filter(
        "variant_id",
        "in",
        supabase
          .from("product_variants")
          .select("id")
          .filter(
            "product_id",
            "in",
            supabase.from("products").select("id").filter("category_id", "eq", ctx.categoryId),
          ),
      );
    await supabase.from("purchase_orders").delete().eq("collection_id", ctx.collectionId);
    await supabase.from("collections").delete().eq("id", ctx.collectionId);
    await supabase.from("financial_transactions").delete().eq("account_id", ctx.accountId);
    await supabase.from("financial_accounts").delete().eq("id", ctx.accountId);
    // Cleanup products created during test
    const { data: products } = await supabase
      .from("products")
      .select("id")
      .eq("category_id", ctx.categoryId);
    if (products) {
      for (const p of products) {
        await supabase.from("product_variants").delete().eq("product_id", p.id);
        await supabase.from("products").delete().eq("id", p.id);
      }
    }
    await productRepo.deleteCategory(ctx.categoryId);
    await productRepo.deleteColor(ctx.colorId);
  }

  it("debería importar un CSV con productos nuevos", async () => {
    const ctx = await setupTestData();

    try {
      const rows: CsvImportRow[] = [
        {
          productName: "CSV Product 1",
          category: ctx.categoryName,
          brand: "Test Brand",
          color: ctx.colorName,
          size: "M",
          sku: `SKU-CSV-${Date.now()}`,
          price: 150,
          compareAtPrice: 200,
          costEur: 10,
          quantity: 5,
        },
      ];

      const result = await importUseCase.execute({
        collectionId: ctx.collectionId,
        supplier: "CSV Supplier",
        orderDate: MOCK_DATE,
        exchangeRate: 8.5,
        shippingEur: 0,
        notes: "Test CSV Note",
        rows,
        // 5 qty * 10 costEur * 8.5 rate = 425 BOB
        payments: [{ accountId: ctx.accountId, amount: 425, currency: "BOB", exchangeRate: 8.5 }],
      });

      if (!result.success) {
        console.error("Import failed:", result.error, result.validationErrors);
      }
      expect(result.success).toBe(true);
      expect(result.order).toBeDefined();
      expect(result.order?.items).toHaveLength(1);

      const item = result.order?.items[0];
      expect(item?.productName).toBe("CSV Product 1");
      expect(item?.variantColor).toBe(ctx.colorName);
      expect(item?.variantSize).toBe("M");

      // Verificar transacción financiera
      const { data: transaction, error: txError } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("reference_id", result.order!.id)
        .maybeSingle();

      if (txError) console.error("Tx fetch error:", txError);
      expect(transaction).toBeDefined();
      expect(transaction?.amount).toBe(425); // 5 qty * 10 cost * 8.5 rate
    } finally {
      await cleanup(ctx);
    }
  });

  it("debería fallar si la categoría no existe", async () => {
    const ctx = await setupTestData();

    try {
      const rows: CsvImportRow[] = [
        {
          productName: "Bad Cat Product",
          category: "Non Existent Category",
          brand: "None",
          color: ctx.colorName,
          size: "L",
          sku: "BAD-CAT",
          price: 100,
          compareAtPrice: null,
          costEur: 5,
          quantity: 1,
        },
      ];

      const result = await importUseCase.execute({
        collectionId: ctx.collectionId,
        supplier: "Supplier",
        orderDate: MOCK_DATE,
        exchangeRate: 8,
        shippingEur: 0,
        notes: null,
        rows,
      });

      expect(result.success).toBe(false);
      expect(result.validationErrors).toContain(
        'Fila 2: La categoría "Non Existent Category" no existe en el sistema.',
      );
    } finally {
      await cleanup(ctx);
    }
  });

  it("debería manejar productos existentes y agregar nuevas variantes", async () => {
    const ctx = await setupTestData();

    try {
      // 1. Crear producto base
      const existingProduct = await productRepo.createProduct({
        name: "Existing Product",
        slug: "existing-product-" + Date.now(),
        category: ctx.categoryName,
        categoryId: ctx.categoryId,
        active: true,
        brand: "Existing",
        description: null,
      });

      const rows: CsvImportRow[] = [
        {
          productName: "Existing Product", // Mismo nombre
          category: ctx.categoryName,
          brand: "Existing",
          color: ctx.colorName,
          size: "XL", // Nueva talla
          sku: `SKU-XL-${Date.now()}`,
          price: 300,
          compareAtPrice: null,
          costEur: 20,
          quantity: 2,
        },
      ];

      const result = await importUseCase.execute({
        collectionId: ctx.collectionId,
        supplier: "Supplier XL",
        orderDate: MOCK_DATE,
        exchangeRate: 8,
        shippingEur: 0,
        notes: "Existing CSV",
        rows,
      });

      expect(result.success).toBe(true);

      // Verificar que el ID del producto es el mismo
      const { data: variants } = await supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", existingProduct.id);

      expect(variants).toBeDefined();
      expect(variants!).toHaveLength(1);
      expect(variants![0].size).toBe("XL");
    } finally {
      await cleanup(ctx);
    }
  });

  it("no debería dejar productos/variantes huérfanos si el pago excede el saldo disponible", async () => {
    const ctx = await setupTestData();

    try {
      const productName = `Orphan Test Product ${Date.now()}`;
      const rows: CsvImportRow[] = [
        {
          productName,
          category: ctx.categoryName,
          brand: "Test Brand",
          color: ctx.colorName,
          size: "M",
          sku: `SKU-ORPHAN-${Date.now()}`,
          price: 150,
          compareAtPrice: null,
          costEur: 10,
          quantity: 5,
        },
      ];

      const result = await importUseCase.execute({
        collectionId: ctx.collectionId,
        supplier: "Orphan Supplier",
        orderDate: MOCK_DATE,
        exchangeRate: 8.5,
        shippingEur: 0,
        notes: null,
        rows,
        // La cuenta solo tiene 5000 BOB de saldo inicial.
        payments: [
          { accountId: ctx.accountId, amount: 999999, currency: "BOB", exchangeRate: 8.5 },
        ],
      });

      expect(result.success).toBe(false);

      // No debe quedar ningún pedido creado (atomicidad de create_purchase_order_full)
      const { data: orders } = await supabase
        .from("purchase_orders")
        .select("id")
        .eq("collection_id", ctx.collectionId);
      expect(orders).toHaveLength(0);

      // Tampoco debe quedar el producto/variante creados momentos antes del fallo
      const { data: orphanProducts } = await supabase
        .from("products")
        .select("id")
        .eq("name", productName);
      expect(orphanProducts).toHaveLength(0);
    } finally {
      await cleanup(ctx);
    }
  });
});
