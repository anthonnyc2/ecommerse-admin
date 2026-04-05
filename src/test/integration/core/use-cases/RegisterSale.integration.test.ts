import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { RegisterSale } from "../../../../core/use-cases/RegisterSale";
import { SupabaseSaleRepository } from "../../../../infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseInventoryRepository } from "../../../../infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseFinancialRepository } from "../../../../infrastructure/supabase/SupabaseFinancialRepository";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("RegisterSale Integration Tests (Business Rules)", () => {
  let useCase: RegisterSale;
  let saleRepo: SupabaseSaleRepository;

  beforeAll(() => {
    saleRepo = new SupabaseSaleRepository(supabase);
    const inventoryRepo = new SupabaseInventoryRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);
    useCase = new RegisterSale(saleRepo, inventoryRepo, financialRepo);
  });

  async function setupTestData(stock: number = 5) {
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

    const { data: category } = await supabase
      .from("categories")
      .insert({
        name: `POS-Cat-${uniqueSuffix}`,
        slug: `cat-${uniqueSuffix}`,
        code: `C${uniqueSuffix.substring(0, 2)}`,
      })
      .select()
      .single();

    const { data: product } = await supabase
      .from("products")
      .insert({
        name: `POS-Prod-${uniqueSuffix}`,
        slug: `prod-${uniqueSuffix}`,
        category_id: category.id,
      })
      .select()
      .single();

    const { data: variant } = await supabase
      .from("product_variants")
      .insert({
        product_id: product.id,
        sku: `SKU-${uniqueSuffix}`,
        price: 100,
        cost_price_bs: 50,
      })
      .select()
      .single();

    await supabase.from("inventory").upsert({ variant_id: variant.id, stock });

    const { data: account } = await supabase
      .from("financial_accounts")
      .insert({
        name: `Bank-${uniqueSuffix}`,
        type: "BANK",
        currency: "BOB",
      })
      .select()
      .single();

    const { data: customer } = await supabase
      .from("customers")
      .insert({
        name: `Customer-${uniqueSuffix}`,
        phone: `555-${uniqueSuffix.substring(0, 4)}`,
      })
      .select()
      .single();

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

  it("debería registrar una venta simple y afectar stock y finanzas (Aislamiento Total)", async () => {
    const ctx = await setupTestData(10);
    try {
      const input = {
        customerId: ctx.customerId,
        total: 100,
        paymentMethod: "Efectivo",
        paymentStatus: "PAID" as const,
        amountPaid: 100,
        accountId: ctx.accountId,
        currency: "BOB" as const,
        tags: ["POS-Test"],
      };

      const items = [{ variantId: ctx.variantId, quantity: 1, price: 100 }];
      const result = await useCase.execute(input, items);

      expect(result.id).toBeDefined();

      const { data: stockData } = await supabase
        .from("inventory")
        .select("stock")
        .eq("variant_id", ctx.variantId)
        .single();
      expect(stockData?.stock).toBe(9);

      const { data: tx } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("reference_id", result.id)
        .single();
      expect(Number(tx?.amount)).toBe(100);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería permitir vender exactamente el stock disponible (Stock Límite)", async () => {
    const ctx = await setupTestData(1);
    try {
      const input = {
        total: 100,
        paymentMethod: "Efectivo",
        paymentStatus: "PAID" as const,
        amountPaid: 100,
        accountId: ctx.accountId,
        currency: "BOB" as const,
        tags: ["POS-Test-Limit"],
      };

      const items = [{ variantId: ctx.variantId, quantity: 1, price: 100 }];
      const result = await useCase.execute(input, items);

      expect(result.id).toBeDefined();

      const { data: stockData } = await supabase
        .from("inventory")
        .select("stock")
        .eq("variant_id", ctx.variantId)
        .single();
      expect(stockData?.stock).toBe(0);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería fallar si se intenta vender más del stock disponible (Validación de Regla)", async () => {
    const ctx = await setupTestData(5);
    try {
      const input = {
        total: 600,
        paymentMethod: "Efectivo",
        paymentStatus: "PAID" as const,
        amountPaid: 600,
        accountId: ctx.accountId,
        currency: "BOB" as const,
        tags: ["POS-Test-Exceed"],
      };

      const items = [{ variantId: ctx.variantId, quantity: 6, price: 100 }];

      await expect(useCase.execute(input, items)).rejects.toThrow(/Stock insuficiente/);

      const { data: stockData } = await supabase
        .from("inventory")
        .select("stock")
        .eq("variant_id", ctx.variantId)
        .single();
      expect(stockData?.stock).toBe(5);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería lanzar error de base de datos si ocurre una condición de carrera (Concurrencia)", async () => {
    const ctx = await setupTestData(1);
    try {
      const input = {
        total: 100,
        paymentMethod: "Efectivo",
        paymentStatus: "PAID" as const,
        amountPaid: 100,
        accountId: ctx.accountId,
        currency: "BOB" as const,
        tags: ["POS-Test-Race"],
      };
      const items = [{ variantId: ctx.variantId, quantity: 1, price: 100 }];

      const results = await Promise.allSettled([
        useCase.execute(input, items),
        useCase.execute(input, items),
      ]);

      const fulfilled = results.filter((r) => r.status === "fulfilled");
      const rejected = results.filter((r) => r.status === "rejected");

      expect(fulfilled.length).toBe(1);
      expect(rejected.length).toBe(1);

      const { data: stockData } = await supabase
        .from("inventory")
        .select("stock")
        .eq("variant_id", ctx.variantId)
        .single();
      expect(stockData?.stock).toBe(0);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería revertir (CANCELAR) la venta si falla el registro financiero (Mecanismo de Reversión)", async () => {
    const ctx = await setupTestData(5);
    try {
      const input = {
        total: 100,
        paymentMethod: "Efectivo",
        paymentStatus: "PAID" as const,
        amountPaid: 100,
        accountId: "invalid-uuid",
        currency: "BOB" as const,
        tags: ["POS-Test-Rollback"],
      };

      const items = [{ variantId: ctx.variantId, quantity: 1, price: 100 }];

      await expect(useCase.execute(input, items)).rejects.toThrow();

      const { data: sale } = await supabase
        .from("sales")
        .select("*")
        .contains("tags", ["POS-Test-Rollback"])
        .maybeSingle();

      expect(sale, "La venta debería existir tras el fallo").not.toBeNull();
      expect(sale?.status).toBe("CANCELLED");

      const { data: stockData } = await supabase
        .from("inventory")
        .select("stock")
        .eq("variant_id", ctx.variantId)
        .single();
      expect(stockData?.stock).toBe(5);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("debería registrar una venta con fecha retroactiva y propagar la fecha a finanzas (Ventas Pasadas)", async () => {
    const ctx = await setupTestData(10);
    try {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 3); // Hace 3 días
      const createdAt = pastDate.toISOString();

      const input = {
        customerId: ctx.customerId,
        total: 100,
        paymentMethod: "Efectivo",
        paymentStatus: "PAID" as const,
        amountPaid: 100,
        accountId: ctx.accountId,
        currency: "BOB" as const,
        tags: ["POS-Test-Retro"],
        createdAt, // Fecha personalizada
      };

      const items = [{ variantId: ctx.variantId, quantity: 1, price: 100 }];
      const result = await useCase.execute(input, items);

      expect(result.id).toBeDefined();

      // Verificar que la venta adquirió la fecha pasada
      const { data: sale } = await supabase
        .from("sales")
        .select("created_at")
        .eq("id", result.id)
        .single();
      expect(new Date(sale?.created_at).getTime()).toBe(new Date(createdAt).getTime());

      // Verificar que la transacción financiera heredó la misma fecha y hora
      const { data: tx } = await supabase
        .from("financial_transactions")
        .select("created_at")
        .eq("reference_id", result.id)
        .single();
      expect(new Date(tx?.created_at).getTime()).toBe(new Date(createdAt).getTime());
    } finally {
      await cleanupTestData(ctx);
    }
  });
});
