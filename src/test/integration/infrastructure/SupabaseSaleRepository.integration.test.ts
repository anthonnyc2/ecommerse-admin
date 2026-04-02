import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseSaleRepository } from "../../../infrastructure/supabase/SupabaseSaleRepository";
import { MESSAGES } from "@/lib/messages";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("SupabaseSaleRepository Integration (CRM & Customers)", () => {
  let repository: SupabaseSaleRepository;

  beforeAll(() => {
    repository = new SupabaseSaleRepository(supabase);
  });

  async function setupTestData() {
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // Create base customer
    const { data: customer, error } = await supabase
      .from("customers")
      .insert({
        name: `Cust-${uniqueSuffix}`,
        phone: `555-${uniqueSuffix.slice(-6)}`,
        email: `test-${uniqueSuffix}@example.com`,
      })
      .select()
      .single();

    if (error) {
      console.error("Failed to setup test customer:", error);
      throw new Error(`Setup failed: ${error.message}`);
    }

    return {
      customerId: customer.id,
      uniqueSuffix,
      phone: customer.phone,
      email: customer.email,
    };
  }

  async function cleanupTestData(ctx: { customerId: string }) {
    // Delete potential sales created for this customer
    await supabase.from("sales").delete().eq("customer_id", ctx.customerId);
    // Delete customer
    await supabase.from("customers").delete().eq("id", ctx.customerId);
  }

  describe("Customer Management (CRUD)", () => {
    it("debería crear un nuevo cliente con éxito", async () => {
      const uniqueSuffix = Date.now().toString();
      const newCustomer = {
        name: `Juan ${uniqueSuffix}`,
        phone: `99-${uniqueSuffix.slice(-4)}`,
      };

      const result = await repository.createCustomer(newCustomer);
      expect(result.id).toBeDefined();
      expect(result.name).toBe(newCustomer.name);

      await cleanupTestData({ customerId: result.id });
    });

    it("debería fallar si el teléfono está duplicado", async () => {
      const ctx = await setupTestData();
      try {
        const duplicate = {
          name: "Otro Juan",
          phone: ctx.phone,
        };

        await expect(repository.createCustomer(duplicate)).rejects.toThrow(
          MESSAGES.ERRORS.DUPLICATE_CUSTOMER,
        );
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería actualizar los datos de un cliente", async () => {
      const ctx = await setupTestData();
      try {
        const updated = await repository.updateCustomer(ctx.customerId, {
          name: "Nombre Actualizado",
          note: "Nueva nota",
        });

        expect(updated.name).toBe("Nombre Actualizado");
        expect(updated.note).toBe("Nueva nota");
      } finally {
        await cleanupTestData(ctx);
      }
    });
  });

  describe("CRM Logic (Debts & Balances)", () => {
    it("debería calcular correctamente la deuda total del cliente (getCustomerBalance)", async () => {
      const ctx = await setupTestData();
      try {
        // Creamos 2 ventas para este cliente
        // Venta 1: $1000, pagado $400 -> Deuda $600
        await supabase.from("sales").insert({
          customer_id: ctx.customerId,
          total: 1000,
          amount_paid: 400,
          status: "COMPLETED",
        });

        // Venta 2: $500, pagado $500 -> Deuda $0
        await supabase.from("sales").insert({
          customer_id: ctx.customerId,
          total: 500,
          amount_paid: 500,
          status: "COMPLETED",
        });

        // Venta 3 (CANCELADA): $2000, pagado $0 -> Deuda $0 (No debe contar)
        await supabase.from("sales").insert({
          customer_id: ctx.customerId,
          total: 2000,
          amount_paid: 0,
          status: "CANCELLED",
        });

        const balance = await repository.getCustomerBalance(ctx.customerId);
        expect(Number(balance)).toBe(600);
      } finally {
        await cleanupTestData(ctx);
      }
    });

    it("debería permitir reasignar una venta a otro cliente (updateSaleCustomer)", async () => {
      const ctxA = await setupTestData();
      const ctxB = await setupTestData();

      try {
        // 1. Crear venta para Cliente A
        const { data: sale } = await supabase
          .from("sales")
          .insert({
            customer_id: ctxA.customerId,
            total: 100,
            status: "COMPLETED",
          })
          .select()
          .single();

        // 2. Reasignar a Cliente B
        await repository.updateSaleCustomer(sale.id, ctxB.customerId);

        // 3. Verificar
        const { data: dbSale } = await supabase
          .from("sales")
          .select("customer_id")
          .eq("id", sale.id)
          .single();
        expect(dbSale, "La venta debería existir").not.toBeNull();
        expect(dbSale?.customer_id).toBe(ctxB.customerId);
      } finally {
        await cleanupTestData(ctxA);
        await cleanupTestData(ctxB);
      }
    });
  });
});
