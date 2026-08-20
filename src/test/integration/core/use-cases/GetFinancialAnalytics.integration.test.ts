import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { GetFinancialAnalytics } from "@/core/use-cases/GetFinancialAnalytics";

// Setup Supabase Client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("GetFinancialAnalytics Integration Test", () => {
  const saleRepo = new SupabaseSaleRepository(supabase);
  const expenseRepo = new SupabaseExpenseRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const inventoryRepo = new SupabaseInventoryRepository(supabase);
  const getAnalytics = new GetFinancialAnalytics(
    saleRepo,
    expenseRepo,
    financialRepo,
    inventoryRepo,
  );

  const TEST_TAG = "analyt-test";

  async function setupTestData() {
    // 1. Create a Product with Cost
    const { data: category, error: catError } = await supabase
      .from("categories")
      .insert({
        name: `AnalytCat ${Date.now()}`,
        slug: `acat-${Date.now()}`,
        code: `A${Date.now().toString().slice(-4)}`,
      })
      .select()
      .single();

    if (catError) throw new Error(`Category setup failed: ${catError.message}`);

    const { data: product, error: prodError } = await supabase
      .from("products")
      .insert({ name: "AnalytProd", slug: `aprod-${Date.now()}`, category_id: category.id })
      .select()
      .single();

    if (prodError) throw new Error(`Product setup failed: ${prodError.message}`);

    const { data: variant, error: varError } = await supabase
      .from("product_variants")
      .insert({
        product_id: product.id,
        sku: `SKU-A-${Date.now()}`,
        price: 50,
        cost_price_bs: 20, // COGS per unit = 20
      })
      .select()
      .single();

    if (varError) throw new Error(`Variant setup failed: ${varError.message}`);

    // Seed inventory so the FIFO sale trigger has stock to consume. The
    // ensure_legacy_lot() helper auto-creates a LEGACY lot from the stock
    // when no lots exist yet.
    await supabase
      .from("inventory")
      .insert({ variant_id: variant.id, stock: 10 })
      .then(({ error }) => {
        if (error) throw new Error(`Inventory seed failed: ${error.message}`);
      });

    // 2. Create Account for Expenses
    const { data: account, error: accError } = await supabase
      .from("financial_accounts")
      .insert({ name: `Analyt Bank ${Date.now()}`, type: "BANK", currency: "BOB" })
      .select()
      .single();

    if (accError) throw new Error(`Account setup failed: ${accError.message}`);

    return {
      categoryId: category.id,
      productId: product.id,
      variantId: variant.id,
      accountId: account.id,
    };
  }

  async function cleanupTestData(ctx: Awaited<ReturnType<typeof setupTestData>>) {
    if (!ctx) return;
    await supabase.from("financial_transactions").delete().eq("account_id", ctx.accountId);
    await supabase.from("expenses").delete().eq("account_id", ctx.accountId);
    await supabase.from("financial_accounts").delete().eq("id", ctx.accountId);

    // Delete ledger rows that reference the variant (lots, allocations) before
    // sale_items / movements so the FK constraints don't block cleanup.
    const { data: lots } = await supabase
      .from("inventory_lots")
      .select("id")
      .eq("variant_id", ctx.variantId);
    for (const lot of lots ?? []) {
      await supabase.from("inventory_lot_allocations").delete().eq("inventory_lot_id", lot.id);
    }
    await supabase.from("inventory_lots").delete().eq("variant_id", ctx.variantId);

    const { data: saleItemRows } = await supabase
      .from("sale_items")
      .select("id")
      .eq("variant_id", ctx.variantId);
    for (const si of saleItemRows ?? []) {
      await supabase.from("inventory_lot_allocations").delete().eq("sale_item_id", si.id);
    }
    await supabase.from("inventory_movements").delete().eq("variant_id", ctx.variantId);
    await supabase.from("sale_items").delete().eq("variant_id", ctx.variantId);

    // Cleanup sales with specific test tag
    await supabase.from("sales").delete().contains("tags", [TEST_TAG]);

    await supabase.from("inventory").delete().eq("variant_id", ctx.variantId);
    await supabase.from("product_variants").delete().eq("id", ctx.variantId);
    await supabase.from("products").delete().eq("id", ctx.productId);
    await supabase.from("categories").delete().eq("id", ctx.categoryId);
  }

  it("debería calcular correctamente la rentabilidad neta consolidando ventas y gastos", async () => {
    const ctx = await setupTestData();
    // Usamos una fecha aleatoria en el futuro para evitar colisiones si el cleanup falla
    const day = Math.floor(Math.random() * 28) + 1;
    const testDate = `2099-12-${day.toString().padStart(2, "0")}`;

    try {
      // Venta 1: 2 unidades (Price 50, Total 100, Cost 40)
      const sale1 = await saleRepo.createSale(
        {
          total: 100,
          paymentMethod: "Efectivo",
          tags: [TEST_TAG],
          amountPaid: 100,
          paymentStatus: "PAID",
          items: [],
        },
        [{ variantId: ctx.variantId, quantity: 2, price: 50, costPrice: 20 }],
      );
      await supabase
        .from("sales")
        .update({ created_at: `${testDate}T10:00:00Z` })
        .eq("id", sale1.id);

      // Venta 2: 1 unidad con Descuento (Price 50, Discount 10, Total 40, Cost 20)
      const sale2 = await saleRepo.createSale(
        {
          total: 40,
          discount: 10,
          paymentMethod: "Efectivo",
          tags: [TEST_TAG],
          amountPaid: 40,
          paymentStatus: "PAID",
          items: [],
        },
        [{ variantId: ctx.variantId, quantity: 1, price: 50, costPrice: 20 }],
      );
      await supabase
        .from("sales")
        .update({ created_at: `${testDate}T11:00:00Z` })
        .eq("id", sale2.id);

      // Gasto Operativo (OPEX): 15, categoría no mapeada -> cae en bucket "Otros"
      await expenseRepo.create({
        description: "Publicidad",
        amount: 15,
        category: "Marketing",
        date: new Date(`${testDate}T12:00:00`),
      });

      // Gasto Operativo (OPEX): 5, categoría exacta -> bucket "Impuestos"
      await expenseRepo.create({
        description: "Impuesto municipal",
        amount: 5,
        category: "Impuestos & Tasas",
        date: new Date(`${testDate}T12:30:00`),
      });

      // Venta Cancelada (No debería sumar)
      const cancelledSale = await saleRepo.createSale(
        {
          total: 500,
          paymentMethod: "Efectivo",
          tags: [TEST_TAG],
          amountPaid: 0,
          paymentStatus: "PENDING",
          items: [],
        },
        [{ variantId: ctx.variantId, quantity: 1, price: 500, costPrice: 400 }],
      );
      await supabase
        .from("sales")
        .update({
          status: "CANCELLED",
          created_at: `${testDate}T12:00:00Z`,
        })
        .eq("id", cancelledSale.id);

      // Ejecutar Analíticas
      const result = await getAnalytics.execute(testDate, testDate);

      /**
       * Cálculos Esperados:
       * totalGrossRevenue: (2*50) + (1*50) = 150
       * totalCost: (2*20) + (1*20) = 60
       * totalDiscounts: 10
       * totalOpex: 15 (Marketing, sin mapeo -> Otros) + 5 (Impuestos & Tasas) = 20
       * totalGrossProfit: 150 - 60 = 90
       * totalFinancialDrains: 10 + 20 + 0 (sin merma) = 30
       * netUtility: 90 - 30 = 60
       */
      expect(result.totalGrossRevenue).toBe(150);
      expect(result.totalCost).toBe(60);
      expect(result.totalDiscounts).toBe(10);
      expect(result.totalOpex).toBe(20);
      expect(result.opexByBucket["Otros"]).toBe(15);
      expect(result.opexByBucket["Impuestos"]).toBe(5);
      expect(result.totalShrinkage).toBe(0);
      expect(result.totalGrossProfit).toBe(90);
      expect(result.netUtility).toBe(60);
      expect(result.salesCount).toBe(2); // La cancelada no cuenta
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería retornar 0 si no hay operaciones en el rango de fechas", async () => {
    const ctx = await setupTestData();
    const pastDate = "2020-01-01";
    try {
      const result = await getAnalytics.execute(pastDate, pastDate);
      expect(result.netUtility).toBe(0);
      expect(result.salesCount).toBe(0);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería incluir transacciones MANUAL con affects_pnl=true convertidas a BOB, e ignorar las marcadas como false", async () => {
    const ctx = await setupTestData();
    const day = Math.floor(Math.random() * 28) + 1;
    const testDate = `2098-11-${day.toString().padStart(2, "0")}`;

    const { data: usdAccount, error: usdAccError } = await supabase
      .from("financial_accounts")
      .insert({ name: `Analyt USD ${Date.now()}`, type: "BANK", currency: "USD" })
      .select()
      .single();
    if (usdAccError) throw new Error(`USD account setup failed: ${usdAccError.message}`);

    try {
      // Fondeo inicial de la cuenta USD (INITIAL_BALANCE queda fuera del filtro
      // reference_type='MANUAL' de getManualPnlTransactions, así que no afecta los totales).
      await financialRepo.createTransaction({
        accountId: usdAccount.id,
        type: "INCOME",
        amount: 100,
        currency: "USD",
        referenceType: "INITIAL_BALANCE",
        description: "Fondeo de prueba",
        createdAt: `${testDate}T08:00:00Z`,
      });

      // Manual income en BOB, affects_pnl=true (default) -> debe sumar a Ventas
      await financialRepo.createTransaction({
        accountId: ctx.accountId,
        type: "INCOME",
        amount: 30,
        currency: "BOB",
        referenceType: "MANUAL",
        description: "Reembolso proveedor",
        createdAt: `${testDate}T09:00:00Z`,
      });

      // Manual expense en USD con tasa de cambio -> debe sumar a OPEX convertido a BOB
      await financialRepo.createTransaction({
        accountId: usdAccount.id,
        type: "EXPENSE",
        amount: 10,
        currency: "USD",
        referenceType: "MANUAL",
        exchangeRate: 7,
        description: "Comisión en efectivo",
        createdAt: `${testDate}T09:30:00Z`,
      });

      // Manual income marcado affects_pnl=false -> NO debe sumar (ej. aporte de capital)
      await financialRepo.createTransaction({
        accountId: ctx.accountId,
        type: "INCOME",
        amount: 500,
        currency: "BOB",
        referenceType: "MANUAL",
        affectsPnl: false,
        description: "Aporte de capital",
        createdAt: `${testDate}T10:00:00Z`,
      });

      const result = await getAnalytics.execute(testDate, testDate);

      expect(result.totalBilled).toBe(30);
      expect(result.totalCollected).toBe(30);
      expect(result.totalGrossRevenue).toBe(30);
      expect(result.totalOpex).toBe(70); // 10 USD * 7
      expect(result.netUtility).toBe(30 - 70);
    } finally {
      await supabase.from("financial_transactions").delete().eq("account_id", usdAccount.id);
      await supabase.from("financial_accounts").delete().eq("id", usdAccount.id);
      await cleanupTestData(ctx);
    }
  });

  it("debería incluir la merma de inventario (LOSS/DAMAGE/THEFT) en totalShrinkage y excluir CORRECTION", async () => {
    const ctx = await setupTestData();
    const day = Math.floor(Math.random() * 28) + 1;
    const testDate = `2097-10-${day.toString().padStart(2, "0")}`;

    // Variante dedicada, sin stock pre-sembrado (a diferencia de ctx.variantId),
    // para controlar el lote y su costo sin interferencia de un lote LEGACY.
    const { data: shrinkVariant, error: shrinkVarError } = await supabase
      .from("product_variants")
      .insert({
        product_id: ctx.productId,
        sku: `SKU-SHRINK-${Date.now()}`,
        price: 50,
        cost_price_bs: 20,
      })
      .select()
      .single();
    if (shrinkVarError) {
      throw new Error(`Shrinkage variant setup failed: ${shrinkVarError.message}`);
    }

    try {
      // Restock inicial: crea el primer lote (unit_cost_bs=0 por defecto en updateStock)
      await inventoryRepo.updateStock(shrinkVariant.id, 10, "RESTOCK");
      await supabase
        .from("inventory_lots")
        .update({ unit_cost_bs: 25 })
        .eq("variant_id", shrinkVariant.id);

      // Ajustes: 3 unidades de merma real (LOSS) + 2 de corrección (excluida)
      await inventoryRepo.updateStock(shrinkVariant.id, -3, "ADJUSTMENT", undefined, "LOSS");
      await inventoryRepo.updateStock(shrinkVariant.id, -2, "ADJUSTMENT", undefined, "CORRECTION");

      // updateStock no acepta fecha custom -> reubicamos los movimientos ADJUSTMENT
      // dentro del rango de fecha del test (el RESTOCK no importa: getShrinkageValue
      // solo lee movimientos type=ADJUSTMENT).
      await supabase
        .from("inventory_movements")
        .update({ created_at: `${testDate}T09:00:00Z` })
        .eq("variant_id", shrinkVariant.id)
        .eq("type", "ADJUSTMENT");

      const result = await getAnalytics.execute(testDate, testDate);

      expect(result.totalShrinkage).toBe(75); // 3 unidades * 25 Bs (CORRECTION excluida)
      expect(result.totalFinancialDrains).toBe(75);
      expect(result.netUtility).toBe(-75);
    } finally {
      const { data: lots } = await supabase
        .from("inventory_lots")
        .select("id")
        .eq("variant_id", shrinkVariant.id);
      for (const lot of lots ?? []) {
        await supabase.from("inventory_lot_allocations").delete().eq("inventory_lot_id", lot.id);
      }
      await supabase.from("inventory_lots").delete().eq("variant_id", shrinkVariant.id);
      await supabase.from("inventory_movements").delete().eq("variant_id", shrinkVariant.id);
      await supabase.from("inventory").delete().eq("variant_id", shrinkVariant.id);
      await supabase.from("product_variants").delete().eq("id", shrinkVariant.id);
      await cleanupTestData(ctx);
    }
  });
});
