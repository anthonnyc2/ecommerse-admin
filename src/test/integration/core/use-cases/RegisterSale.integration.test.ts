import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { RegisterSale } from "../../../../core/use-cases/RegisterSale";
import { SupabaseSaleRepository } from "../../../../infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseInventoryRepository } from "../../../../infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseFinancialRepository } from "../../../../infrastructure/supabase/SupabaseFinancialRepository";

/**
 * TEST DE INTEGRACIÓN: RegisterSale (Use Case)
 *
 * Este es el test de orquestación principal.
 * Valida que el Use Case coordine correctamente:
 * 1. La creación de la venta (SaleRepo)
 * 2. El descuento de stock (InventoryRepo/Triggers)
 * 3. El registro del dinero en la cuenta (FinancialRepo)
 */
describe("RegisterSale (Integración del Caso de Uso)", () => {
  let useCase: RegisterSale;
  let supabase: ReturnType<typeof createClient>;

  // Datos reales únicos para este archivo (aislados de otros tests)
  const variantId = "185ac2d3-e2d0-4b3a-a911-8f7ec76e7afd"; // Conjunto Mar (Stock inicial: 1)
  const accountId = "bb6229fb-f69e-40dd-9278-bebb77282382"; // Caja Efectivo
  const customerId = "31000000-0000-0000-0000-000000000001"; // Cliente de Prueba

  beforeAll(() => {
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    // Instanciamos los repositorios reales
    const saleRepo = new SupabaseSaleRepository(supabase);
    const inventoryRepo = new SupabaseInventoryRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);

    // Instanciamos el Use Case con sus dependencias reales
    useCase = new RegisterSale(saleRepo, inventoryRepo, financialRepo);
  });

  it("debería registrar una venta completa que afecte stock y saldo bancario", async () => {
    // --- PASO 1: CAPTURAR ESTADO INICIAL ---

    // 1.1 Saldo inicial de la cuenta
    const { data: initialBalances } = await supabase.rpc("get_account_balances");
    const initialBalance =
      (initialBalances as unknown as { account_id: string; balance: number }[])?.find(
        (a) => a.account_id === accountId,
      )?.balance || 0;

    // 1.2 Stock inicial
    const { data: initialStockData } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    const initialStock = (initialStockData as unknown as { stock: number }).stock;

    // --- PASO 2: EJECUTAR EL CASO DE USO ---
    const input = {
      customerId,
      total: 330,
      paymentMethod: "Efectivo",
      paymentStatus: "PAID" as const,
      amountPaid: 330,
      accountId,
      currency: "BOB" as const,
      tags: ["Test de Integración UseCase"],
    };

    const items = [{ variantId, quantity: 1, price: 330 }];

    const result = await useCase.execute(input, items);

    // --- PASO 3: VERIFICACIONES (EL "360 GRADOS") ---

    // 3.1 Venta creada
    expect(result.id).toBeDefined();

    // 3.2 STOCK: Debería haber bajado (vía trigger en la BD)
    const { data: finalStockData } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    expect((finalStockData as unknown as { stock: number }).stock).toBe(initialStock - 1);

    // 3.3 FINANZAS: El saldo de la cuenta debe haber subido
    // El Use Case llama a financialRepository.createTransaction
    const { data: finalBalances } = await supabase.rpc("get_account_balances");
    const finalBalance =
      (finalBalances as unknown as { account_id: string; balance: number }[])?.find(
        (a) => a.account_id === accountId,
      )?.balance || 0;

    expect(Number(finalBalance)).toBe(Number(initialBalance) + 330);

    // 3.4 TRANSACCIÓN: Verificar que exista el registro en el libro mayor
    const { data: transaction } = await supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_id", result.id)
      .eq("type", "INCOME")
      .single();

    expect(transaction).not.toBeNull();
    expect((transaction as unknown as { amount: number }).amount).toBe(330);
  });

  it("debería fallar si no hay stock suficiente", async () => {
    const input = {
      total: 330,
      paymentMethod: "Efectivo",
      paymentStatus: "PAID" as const,
      amountPaid: 330,
      accountId,
      currency: "BOB" as const,
      tags: [],
    };

    const excessiveItems = [{ variantId, quantity: 999, price: 330 }];

    // El Use Case valida el stock antes de proceder
    await expect(useCase.execute(input, excessiveItems)).rejects.toThrow(/Stock insuficiente/);
  });

  it("debería fallar si el producto tiene stock cero", async () => {
    const zeroStockVariantId = "68f2a6b1-d61f-4bbe-b5b0-9746458127f6"; // Conjunto IDGJ (Stock: 0)

    const input = {
      total: 330,
      paymentMethod: "Efectivo",
      paymentStatus: "PAID" as const,
      amountPaid: 330,
      accountId,
      currency: "BOB" as const,
      tags: [],
    };

    const items = [{ variantId: zeroStockVariantId, quantity: 1, price: 330 }];

    // Validamos que el Use Case detecte el stock 0
    await expect(useCase.execute(input, items)).rejects.toThrow(/Stock insuficiente/);
  });

  it("debería registrar un egreso automático si se incluye flete (shipping)", async () => {
    const shippingAmount = 25;
    const secondVariantId = "60310dba-d89a-45ff-8548-439e5e4e352f"; // Conjunto Sol (Stock inicial: 1)

    const input = {
      customerId,
      total: 330,
      paymentMethod: "Efectivo",
      paymentStatus: "PAID" as const,
      amountPaid: 330,
      accountId,
      currency: "BOB" as const,
      tags: ["Test Envío"],
      shipping: shippingAmount,
      shippingAccountId: accountId,
    };

    const items = [{ variantId: secondVariantId, quantity: 1, price: 330 }];

    const result = await useCase.execute(input, items);

    // Verificamos que exista la transacción de EGRESO por el envío
    const { data: shippingExpense } = await supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_id", result.id)
      .eq("type", "EXPENSE")
      .single();

    expect(shippingExpense).not.toBeNull();
    const typedExpense = shippingExpense as unknown as { amount: number; description: string };
    expect(typedExpense.amount).toBe(shippingAmount);
    expect(typedExpense.description).toContain("Pago Delivery");
  });

  it("debería registrar una venta con múltiples métodos de pago (Multicuenta)", async () => {
    const bcpAccountId = "80263bc5-9f88-4a56-b5a9-14e968756a0e"; // BCP (BOB)

    const multiAccountVariantId = "7eb81e6f-b178-4eab-91da-3b238c3d78a2"; // Conjunto Luna (Stock: 1)

    const input = {
      customerId,
      total: 500,
      paymentMethod: "Mixto",
      paymentStatus: "PAID" as const,
      amountPaid: 500,
      accountId, // Usamos la de Efectivo para el input principal (aunque el usecase use los payments)
      currency: "BOB" as const,
      tags: ["Test Mixto"],
    };

    const items = [{ variantId: multiAccountVariantId, quantity: 1, price: 500 }];

    const payments = [
      { method: "Efectivo", amount: 200, accountId: accountId, currency: "BOB" as const },
      {
        method: "Transferencia BCP",
        amount: 300,
        accountId: bcpAccountId,
        currency: "BOB" as const,
      },
    ];

    const result = await useCase.execute(input, items, payments);

    // VERIFICACIÓN: Deben existir exactamente 2 transacciones financieras para esta venta
    const { data: transactions } = await supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_id", result.id)
      .eq("reference_type", "SALE");

    expect(transactions).toHaveLength(2);

    const typedTxs = transactions as unknown as { account_id: string; amount: number }[];
    const efectivoTx = typedTxs?.find((t) => t.account_id === accountId);
    const bcpTx = typedTxs?.find((t) => t.account_id === bcpAccountId);

    expect(efectivoTx).toBeDefined();
    expect(Number(efectivoTx?.amount)).toBe(200);

    expect(bcpTx).toBeDefined();
    expect(Number(bcpTx?.amount)).toBe(300);
  });

  it("debería registrar una venta con descuento y validar el ingreso neto", async () => {
    const discountVariantId = "11dafbad-2647-46d1-a5cc-513fb096629f"; // Conjunto Aurora (Stock: 1)
    const discountAmount = 50;

    const input = {
      customerId,
      total: 450, // 500 (precio) - 50 (descuento)
      discount: discountAmount,
      paymentMethod: "Efectivo",
      paymentStatus: "PAID" as const,
      amountPaid: 450,
      accountId,
      currency: "BOB" as const,
      tags: ["Test Descuento"],
    };

    const items = [
      { variantId: discountVariantId, quantity: 1, price: 500 }, // Precio de lista
    ];

    const result = await useCase.execute(input, items);

    // VERIFICACIÓN A: Datos de la Venta
    const { data: dbSale } = await supabase.from("sales").select("*").eq("id", result.id).single();

    const typedSale = dbSale as unknown as { total: number; discount: number };
    expect(typedSale.total).toBe(450);
    expect(typedSale.discount).toBe(50);

    // VERIFICACIÓN B: Finanzas (Debe entrar el NETO)
    const { data: transaction } = await supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_id", result.id)
      .eq("type", "INCOME")
      .single();

    expect((transaction as unknown as { amount: number }).amount).toBe(450);
  });
});
