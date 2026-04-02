import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { GetCustomerBalance } from "@/core/use-cases/GetCustomerBalance";

// Setup Supabase Client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("GetCustomerBalance Integration Test", () => {
  const saleRepo = new SupabaseSaleRepository(supabase);
  const getCustomerBalance = new GetCustomerBalance(saleRepo);

  async function setupTestData() {
    // 1. Create Customer
    const { data: customer, error: custError } = await supabase
      .from("customers")
      .insert({
        name: "Test Debt Customer",
        phone: `TEST-${Date.now()}`,
      })
      .select()
      .single();

    if (custError) throw new Error(custError.message);

    return {
      customerId: customer.id,
    };
  }

  async function cleanupTestData(ctx: { customerId: string }) {
    await supabase.from("sales").delete().eq("customer_id", ctx.customerId);
    await supabase.from("customers").delete().eq("id", ctx.customerId);
  }

  it("debería calcular la deuda acumulada correctamente sumando ventas parciales", async () => {
    const ctx = await setupTestData();
    try {
      // Venta 1: Parcial (Total 100, Pagado 40) -> Deuda 60
      await supabase.from("sales").insert({
        customer_id: ctx.customerId,
        total: 100,
        amount_paid: 40,
        payment_status: "PARTIAL",
        status: "COMPLETED",
        payment_method: "Otro",
        tags: [],
      });

      // Venta 2: Pendiente (Total 50, Pagado 0) -> Deuda 50
      await supabase.from("sales").insert({
        customer_id: ctx.customerId,
        total: 50,
        amount_paid: 0,
        payment_status: "PENDING",
        status: "COMPLETED",
        payment_method: "Otro",
        tags: [],
      });

      // Venta 3: Pagada (Total 20, Pagado 20) -> Deuda 0
      await supabase.from("sales").insert({
        customer_id: ctx.customerId,
        total: 20,
        amount_paid: 20,
        payment_status: "PAID",
        status: "COMPLETED",
        payment_method: "Otro",
        tags: [],
      });

      // Venta 4: Cancelada (Total 100, Pagado 0) -> Deuda 0
      await supabase.from("sales").insert({
        customer_id: ctx.customerId,
        total: 100,
        amount_paid: 0,
        payment_status: "PENDING",
        status: "CANCELLED",
        payment_method: "Otro",
        tags: [],
      });

      const balance = await getCustomerBalance.execute(ctx.customerId);

      // Esperado: 60 + 50 = 110
      expect(balance).toBe(110);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería retornar 0 si todas las ventas están pagadas", async () => {
    const ctx = await setupTestData();
    try {
      await supabase.from("sales").insert({
        customer_id: ctx.customerId,
        total: 100,
        amount_paid: 100,
        payment_status: "PAID",
        status: "COMPLETED",
        payment_method: "Otro",
        tags: [],
      });

      const balance = await getCustomerBalance.execute(ctx.customerId);
      expect(balance).toBe(0);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería retornar 0 para un cliente sin ventas", async () => {
    const ctx = await setupTestData();
    try {
      const balance = await getCustomerBalance.execute(ctx.customerId);
      expect(balance).toBe(0);
    } finally {
      await cleanupTestData(ctx);
    }
  });
});
