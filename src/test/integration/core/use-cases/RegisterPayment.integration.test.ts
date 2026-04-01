import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { RegisterSale } from "../../../../core/use-cases/RegisterSale";
import { RegisterPayment } from "../../../../core/use-cases/RegisterPayment";
import { SupabaseSaleRepository } from "../../../../infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseInventoryRepository } from "../../../../infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseFinancialRepository } from "../../../../infrastructure/supabase/SupabaseFinancialRepository";

/**
 * TEST DE INTEGRACIÓN: RegisterPayment (Abonos a Crédito)
 *
 * Este test valida que una venta a plazos funcione correctamente:
 * 1. La venta nace como PARTIAL con un abono inicial.
 * 2. Los abonos nuevos se suman correctamente al amount_paid.
 * 3. Se generan transacciones financieras por cada abono.
 * 4. Al completar el total, la venta pasa a PAID automáticamente.
 */
describe("RegisterPayment (Integración de Cobros)", () => {
  let registerSale: RegisterSale;
  let registerPayment: RegisterPayment;
  let supabase: ReturnType<typeof createClient>;

  // Aislamiento: Usamos una cuenta y variante específica para no chocar con otros tests
  const accountId = "e287cce4-53e9-4694-91c8-1f26d80a4a35"; // Fondos de FB (BOB)
  const variantId = "07ab3375-b54e-486a-90d5-42cc0a4d6df6"; // Conjunto Iris (Stock: 1)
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
    registerPayment = new RegisterPayment(saleRepo, financialRepo);
  });

  it("debería gestionar el flujo completo de cobros de una venta a crédito", async () => {
    // --- PASO 1: CREAR VENTA PARCIAL (330 total, paga 100) ---
    const saleInput = {
      customerId,
      total: 330,
      paymentMethod: "Efectivo",
      paymentStatus: "PARTIAL" as const,
      amountPaid: 100,
      accountId,
      currency: "BOB" as const,
      tags: ["Test Crédito"],
    };

    const items = [{ variantId, quantity: 1, price: 330 }];
    const sale = await registerSale.execute(saleInput, items);

    // Verificación inicial
    const { data: initialSale } = await supabase
      .from("sales")
      .select("*")
      .eq("id", sale.id)
      .single();
    const typedInitialSale = initialSale as unknown as {
      amount_paid: number;
      payment_status: string;
    };
    expect(typedInitialSale.amount_paid).toBe(100);
    expect(typedInitialSale.payment_status).toBe("PARTIAL");

    // --- PASO 2: REALIZAR UN ABONO INTERMEDIO (150 BOB) ---
    const paymentResult = await registerPayment.execute({
      saleId: sale.id,
      amount: 150,
      method: "Transferencia",
      accountId,
      currency: "BOB" as const,
      note: "Abono intermedio",
    });

    expect(paymentResult).toBe(true);

    // Verificación de Venta actualizada
    const { data: midSale } = await supabase.from("sales").select("*").eq("id", sale.id).single();
    const typedMidSale = midSale as unknown as { amount_paid: number; payment_status: string };
    expect(typedMidSale.amount_paid).toBe(250); // 100 + 150
    expect(typedMidSale.payment_status).toBe("PARTIAL");

    // Verificación de Transacción Financiera
    const { data: transactions } = await supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_id", sale.id)
      .eq("amount", 150);

    const typedTransactions = transactions as unknown as { type: string }[] | null;
    expect(typedTransactions).toHaveLength(1);
    expect(typedTransactions?.[0].type).toBe("INCOME");

    // --- PASO 3: PAGO FINAL (80 BOB para completar 330) ---
    await registerPayment.execute({
      saleId: sale.id,
      amount: 80,
      method: "Efectivo",
      accountId,
      currency: "BOB" as const,
    });

    // Verificación de Cierre de Venta
    const { data: finalSale } = await supabase.from("sales").select("*").eq("id", sale.id).single();
    const typedFinalSale = finalSale as unknown as { amount_paid: number; payment_status: string };
    expect(typedFinalSale.amount_paid).toBe(330);
    expect(typedFinalSale.payment_status).toBe("PAID");

    // Verificación de Historial de Pagos
    const { data: payments } = await supabase.from("payments").select("*").eq("sale_id", sale.id);
    expect(payments).toHaveLength(3); // El inicial de 100 + el abono de 150 + el final de 80
  });

  it("debería fallar si el abono supera el saldo pendiente", async () => {
    // Reutilizamos la venta anterior o creamos una pequeña (Total 100, pagado 100 en el test anterior? no, nuevas variables)
    // Crearemos una venta flash para esto
    const flashSale = await registerSale.execute(
      {
        customerId,
        total: 100,
        paymentMethod: "Efectivo",
        paymentStatus: "PARTIAL" as const,
        amountPaid: 20,
        accountId,
        currency: "BOB" as const,
        tags: [],
      },
      [{ variantId: "651212d2-2686-49e0-8d97-ab94010e7ac2", quantity: 1, price: 100 }],
    ); // Conjunto Perla

    // Intentamos abonar 200 (cuando solo debe 80)
    await expect(
      registerPayment.execute({
        saleId: flashSale.id,
        amount: 200,
        method: "Efectivo",
        accountId,
        currency: "BOB" as const,
      }),
    ).rejects.toThrow(/supera el saldo pendiente/);
  });
});
