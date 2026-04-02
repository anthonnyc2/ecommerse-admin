import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { RegisterSale } from "../../../../core/use-cases/RegisterSale";
import { RegisterPayment } from "../../../../core/use-cases/RegisterPayment";
import { SupabaseSaleRepository } from "../../../../infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseInventoryRepository } from "../../../../infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseFinancialRepository } from "../../../../infrastructure/supabase/SupabaseFinancialRepository";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("RegisterPayment (Integración de Cobros)", () => {
  let registerSale: RegisterSale;
  let registerPayment: RegisterPayment;

  beforeAll(() => {
    const saleRepo = new SupabaseSaleRepository(supabase);
    const inventoryRepo = new SupabaseInventoryRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);

    registerSale = new RegisterSale(saleRepo, inventoryRepo, financialRepo);
    registerPayment = new RegisterPayment(saleRepo, financialRepo);
  });

  async function setupTestData(stock: number = 5) {
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

    const { data: category, error: catError } = await supabase
      .from("categories")
      .insert({
        name: `PayCat-${uniqueSuffix}`,
        slug: `pay-cat-${uniqueSuffix}`,
        code: `P${uniqueSuffix.slice(-6)}`,
      })
      .select()
      .single();

    if (catError) throw new Error(`Category setup failed: ${catError.message}`);

    const { data: product } = await supabase
      .from("products")
      .insert({
        name: `PayProd-${uniqueSuffix}`,
        slug: `pay-prod-${uniqueSuffix}`,
        category_id: category.id,
      })
      .select()
      .single();

    const { data: variant } = await supabase
      .from("product_variants")
      .insert({
        product_id: product.id,
        sku: `SKU-P-${uniqueSuffix}`,
        price: 330,
        cost_price_bs: 100,
      })
      .select()
      .single();

    await supabase.from("inventory").upsert({ variant_id: variant.id, stock });

    const { data: account, error: accError } = await supabase
      .from("financial_accounts")
      .insert({
        name: `Bank-P-${uniqueSuffix}`,
        type: "BANK",
        currency: "BOB",
      })
      .select()
      .single();

    if (accError) throw new Error(`Account setup failed: ${accError.message}`);

    const { data: customer, error: custError } = await supabase
      .from("customers")
      .insert({
        name: `Cust-P-${uniqueSuffix}`,
        phone: `555-${uniqueSuffix.slice(-6)}`,
      })
      .select()
      .single();

    if (custError) {
      console.error("Customer setup failed:", custError);
      throw new Error(`Customer setup failed: ${custError.message}`);
    }

    return {
      categoryId: category.id,
      productId: product.id,
      variantId: variant.id,
      accountId: account.id,
      customerId: customer.id,
      uniqueSuffix,
    };
  }

  async function cleanupTestData(ctx: Awaited<ReturnType<typeof setupTestData>>) {
    const { data: saleItems } = await supabase
      .from("sale_items")
      .select("sale_id")
      .eq("variant_id", ctx.variantId);

    const saleIds = saleItems?.map((si) => si.sale_id) || [];

    if (saleIds.length > 0) {
      await supabase.from("financial_transactions").delete().in("reference_id", saleIds);
      await supabase.from("payments").delete().in("sale_id", saleIds);
      await supabase.from("sale_items").delete().in("sale_id", saleIds);
      await supabase.from("sales").delete().in("id", saleIds);
    }

    await supabase.from("financial_accounts").delete().eq("id", ctx.accountId);
    await supabase.from("inventory").delete().eq("variant_id", ctx.variantId);
    await supabase.from("product_variants").delete().eq("id", ctx.variantId);
    await supabase.from("products").delete().eq("id", ctx.productId);
    await supabase.from("categories").delete().eq("id", ctx.categoryId);
    await supabase.from("customers").delete().eq("id", ctx.customerId);
  }

  it("debería gestionar el flujo completo de cobros de una venta a crédito", async () => {
    const ctx = await setupTestData(5);
    try {
      // --- PASO 1: CREAR VENTA PARCIAL (330 total, paga 100) ---
      const saleInput = {
        customerId: ctx.customerId,
        total: 330,
        paymentMethod: "Efectivo",
        paymentStatus: "PARTIAL" as const,
        amountPaid: 100,
        accountId: ctx.accountId,
        currency: "BOB" as const,
        tags: ["Test Crédito"],
      };

      const items = [{ variantId: ctx.variantId, quantity: 1, price: 330 }];
      const sale = await registerSale.execute(saleInput, items);

      // Verificación inicial
      const { data: initialSale } = await supabase
        .from("sales")
        .select("*")
        .eq("id", sale.id)
        .single();
      expect(initialSale?.amount_paid).toBe(100);
      expect(initialSale?.payment_status).toBe("PARTIAL");

      // --- PASO 2: REALIZAR UN ABONO INTERMEDIO (150 BOB) ---
      const paymentResult = await registerPayment.execute({
        saleId: sale.id,
        amount: 150,
        method: "Transferencia",
        accountId: ctx.accountId,
        currency: "BOB" as const,
        note: "Abono intermedio",
      });

      expect(paymentResult).toBe(true);

      // Verificación de Venta actualizada
      const { data: midSale } = await supabase.from("sales").select("*").eq("id", sale.id).single();
      expect(midSale?.amount_paid).toBe(250); // 100 + 150
      expect(midSale?.payment_status).toBe("PARTIAL");

      // --- PASO 3: PAGO FINAL (80 BOB para completar 330) ---
      await registerPayment.execute({
        saleId: sale.id,
        amount: 80,
        method: "Efectivo",
        accountId: ctx.accountId,
        currency: "BOB" as const,
      });

      // Verificación de Cierre de Venta
      const { data: finalSale } = await supabase
        .from("sales")
        .select("*")
        .eq("id", sale.id)
        .single();
      expect(finalSale?.amount_paid).toBe(330);
      expect(finalSale?.payment_status).toBe("PAID");
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería fallar si el abono supera el saldo pendiente", async () => {
    const ctx = await setupTestData(2);
    try {
      const flashSale = await registerSale.execute(
        {
          customerId: ctx.customerId,
          total: 100,
          paymentMethod: "Efectivo",
          paymentStatus: "PARTIAL" as const,
          amountPaid: 20,
          accountId: ctx.accountId,
          currency: "BOB" as const,
          tags: [],
        },
        [{ variantId: ctx.variantId, quantity: 1, price: 100 }],
      );

      // Intentamos abonar 200 (cuando solo debe 80)
      await expect(
        registerPayment.execute({
          saleId: flashSale.id,
          amount: 200,
          method: "Efectivo",
          accountId: ctx.accountId,
          currency: "BOB" as const,
        }),
      ).rejects.toThrow(/supera el saldo pendiente/);
    } finally {
      await cleanupTestData(ctx);
    }
  });
});
