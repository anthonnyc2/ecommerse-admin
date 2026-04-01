import { describe, it, expect, beforeAll } from "vitest";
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
  let supabase: ReturnType<typeof createClient>;

  // Usamos una variante con stock mínimo para notar el cambio (1 -> 0 -> 1)
  const variantId = "aabb3b7e-f7de-48a3-997f-50a62c84b43a"; // Blusa L (Stock inicial: 1)
  const accountId = "80263bc5-9f88-4a56-b5a9-14e968756a0e"; // Cuenta BCP (BOB)
  const customerId = "31000000-0000-0000-0000-000000000001"; // Cliente de Prueba

  beforeAll(() => {
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    const saleRepo = new SupabaseSaleRepository(supabase);
    const inventoryRepo = new SupabaseInventoryRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);

    registerSale = new RegisterSale(saleRepo, inventoryRepo, financialRepo);
    cancelSale = new CancelSale(saleRepo);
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
