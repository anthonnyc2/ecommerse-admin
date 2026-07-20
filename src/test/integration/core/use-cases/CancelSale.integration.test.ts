import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { RegisterSale } from "../../../../core/use-cases/RegisterSale";
import { CancelSale } from "../../../../core/use-cases/CancelSale";
import { SupabaseSaleRepository } from "../../../../infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseInventoryRepository } from "../../../../infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseFinancialRepository } from "../../../../infrastructure/supabase/SupabaseFinancialRepository";

/**
 * TEST DE INTEGRACIÓN: CancelSale (Cancelación Atómica)
 *
 * Este test valida que al anular una venta:
 * 1. El stock devuelva a su estado original (Inventory)
 * 2. Las transacciones financieras se eliminen (Financial Transactions)
 * 3. El saldo de la cuenta regrese a su estado inicial (Accounts)
 */
describe("CancelSale (Integración)", () => {
  let registerSale: RegisterSale;
  let cancelSale: CancelSale;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let supabase: any;

  // Variante con stock mínimo para notar el cambio (1 -> 0 -> 1).
  // Se crea dinámicamente en beforeAll porque db reset no conserva datos.
  let variantId = "";
  let productId = "";
  let categoryId = "";
  let accountId = "";
  let customerId = "";

  beforeAll(async () => {
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    const suffix = `cancel-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // Crear jerarquía mínima: categoría → producto → variante.
    const { data: cat } = await supabase
      .from("categories")
      .insert({
        name: `CancelCat-${suffix}`,
        slug: `cancel-cat-${suffix}`,
        code: `C${suffix.slice(-4)}`,
      })
      .select()
      .single();
    categoryId = cat!.id as string;

    const { data: prod } = await supabase
      .from("products")
      .insert({
        name: `CancelProd-${suffix}`,
        slug: `cancel-prod-${suffix}`,
        category_id: categoryId,
      })
      .select()
      .single();
    productId = prod!.id as string;

    const { data: varRow } = await supabase
      .from("product_variants")
      .insert({ product_id: productId, sku: `SKU-CANCEL-${suffix}`, price: 200 })
      .select()
      .single();
    variantId = varRow!.id as string;

    // Insertar customer con UUID dinámico (la DB lo genera) para que la FK
    // de sales.customer_id no aborte el createSale. No usar UUID fijo: el
    // seed.sql carga '31000000-...' y colisionaría.
    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .insert({
        name: `CancelCustomer-${suffix}`,
        phone: `555-${suffix.slice(-4)}-${Date.now().toString().slice(-4)}`,
      })
      .select()
      .single();
    if (customerError) {
      throw new Error(`Customer setup failed: ${customerError.message}`);
    }
    customerId = customer.id as string;

    // Crear cuenta BOB dinámica para que la FK de financial_transactions.account_id
    // no aborte el RegisterSale (la cuenta BCP fija no existe tras db reset).
    const { data: account, error: accountError } = await supabase
      .from("financial_accounts")
      .insert({ name: `CancelBank-${suffix}`, type: "BANK", currency: "BOB" })
      .select()
      .single();
    if (accountError) {
      throw new Error(`Account setup failed: ${accountError.message}`);
    }
    accountId = account!.id as string;

    // Stock inicial 1. No creamos lote aquí: el trigger de venta
    // (process_sale_inventory) autocrea un LEGACY lot vía
    // ensure_legacy_lot() si el stock existe pero no hay lotes.
    await supabase.from("inventory").insert({ variant_id: variantId, stock: 1 });

    const saleRepo = new SupabaseSaleRepository(supabase);
    const inventoryRepo = new SupabaseInventoryRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);

    registerSale = new RegisterSale(saleRepo, inventoryRepo, financialRepo);
    cancelSale = new CancelSale(saleRepo);
  });

  afterAll(async () => {
    if (!supabase || !variantId || !customerId) return;
    // Limpiar en orden: allocations → lots → movements → inventory → variante → producto → categoría.
    const { data: lots } = await supabase
      .from("inventory_lots")
      .select("id")
      .eq("variant_id", variantId);
    for (const lot of lots ?? []) {
      await supabase.from("inventory_lot_allocations").delete().eq("inventory_lot_id", lot.id);
    }
    await supabase
      .from("inventory_lot_allocations")
      .delete()
      .in(
        "sale_item_id",
        (await supabase.from("sale_items").select("id").eq("variant_id", variantId)).data?.map(
          (r: { id: string }) => r.id,
        ) ?? [],
      );
    await supabase.from("inventory_lots").delete().eq("variant_id", variantId);
    await supabase.from("inventory_movements").delete().eq("variant_id", variantId);
    await supabase.from("sale_items").delete().eq("variant_id", variantId);
    await supabase.from("sales").delete().eq("customer_id", customerId);
    await supabase.from("inventory").delete().eq("variant_id", variantId);
    await supabase.from("product_variants").delete().eq("id", variantId);
    await supabase.from("products").delete().eq("id", productId);
    await supabase.from("categories").delete().eq("id", categoryId);
    await supabase.from("customers").delete().eq("id", customerId);
    if (accountId) {
      await supabase.from("financial_transactions").delete().eq("account_id", accountId);
      await supabase.from("financial_accounts").delete().eq("id", accountId);
    }
  });

  it("debería revertir stock y dinero después de cancelar una venta", async () => {
    // --- PASO 1: CAPTURAR ESTADO INICIAL ---
    const { data: initialBalances } = await supabase.rpc("get_account_balances");
    const initialBalance =
      (initialBalances as unknown as { account_id: string; balance: number }[])?.find(
        (a) => a.account_id === accountId,
      )?.balance || 0;

    const { data: initialStockData } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    const initialStock = (initialStockData as unknown as { stock: number }).stock;
    expect(initialStock).toBe(1);

    // --- PASO 2: CREAR UNA VENTA ---
    const input = {
      customerId,
      total: 200,
      paymentMethod: "Efectivo",
      paymentStatus: "PAID" as const,
      amountPaid: 200,
      accountId,
      currency: "BOB" as const,
      tags: ["Test Cancelación"],
    };

    const items = [{ variantId, quantity: 1, price: 200 }];
    const sale = await registerSale.execute(input, items);

    // Verificación rápida de que el stock bajó tras la venta
    const { data: midStockData } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    expect((midStockData as unknown as { stock: number }).stock).toBe(initialStock - 1);

    // --- PASO 3: CANCELAR LA VENTA ---
    const success = await cancelSale.execute(sale.id);
    expect(success).toBe(true);

    // --- PASO 4: VERIFICACIÓN FINAL (EL "DESHACER") ---

    // 4.1 Inventario: Debería haber vuelto a su valor inicial
    const { data: finalStockData } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    expect((finalStockData as unknown as { stock: number }).stock).toBe(initialStock);

    // 4.2 Finanzas: No deben quedar transacciones de esa venta
    const { data: transactions } = await supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_id", sale.id);
    expect(transactions).toHaveLength(0);

    // 4.3 Saldo: Debe haber vuelto a su valor inicial
    const { data: finalBalances } = await supabase.rpc("get_account_balances");
    const finalBalance =
      (finalBalances as unknown as { account_id: string; balance: number }[])?.find(
        (a) => a.account_id === accountId,
      )?.balance || 0;

    expect(Number(finalBalance)).toBe(Number(initialBalance));

    // 4.4 Estado de la venta: Debe ser 'CANCELLED'
    const { data: cancelledSale } = await supabase
      .from("sales")
      .select("status")
      .eq("id", sale.id)
      .single();
    expect((cancelledSale as unknown as { status: string }).status).toBe("CANCELLED");
  });
});
