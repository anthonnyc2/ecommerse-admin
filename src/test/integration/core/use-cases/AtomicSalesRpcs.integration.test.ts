import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey);

interface Ctx {
  customerId: string;
  variantId: string;
  productId: string;
  categoryId: string;
  accountId: string;
  uniqueSuffix: string;
}

async function setupTestData(stock: number = 10): Promise<Ctx> {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const { data: category } = await supabase
    .from("categories")
    .insert({
      name: `POS-RPC-Cat-${suffix}`,
      slug: `cat-rpc-${suffix}`,
      code: `R${suffix.slice(0, 2)}`,
    })
    .select()
    .single();

  const { data: product } = await supabase
    .from("products")
    .insert({
      name: `POS-RPC-Prod-${suffix}`,
      slug: `prod-rpc-${suffix}`,
      category_id: category.id,
    })
    .select()
    .single();

  const { data: variant } = await supabase
    .from("product_variants")
    .insert({
      product_id: product.id,
      sku: `RPC-SKU-${suffix}`,
      price: 100,
      cost_price_bs: 50,
    })
    .select()
    .single();

  await supabase.from("inventory").upsert({ variant_id: variant.id, stock });

  const { data: account } = await supabase
    .from("financial_accounts")
    .insert({
      name: `RPC-Bank-${suffix}`,
      type: "BANK",
      currency: "BOB",
    })
    .select()
    .single();

  const { data: customer } = await supabase
    .from("customers")
    .insert({
      name: `RPC-Customer-${suffix}`,
      phone: `7${suffix.replace(/[^0-9]/g, "").slice(0, 7)}`,
    })
    .select()
    .single();

  return {
    customerId: customer.id,
    variantId: variant.id,
    productId: product.id,
    categoryId: category.id,
    accountId: account.id,
    uniqueSuffix: suffix,
  };
}

async function cleanupTestData(ctx: Ctx): Promise<void> {
  const { data: sales } = await supabase
    .from("sales")
    .select("id")
    .or(
      `customer_id.eq.${ctx.customerId},note.like.%${ctx.uniqueSuffix}%`,
    );
  const saleIds = (sales ?? []).map((s) => s.id);

  if (saleIds.length > 0) {
    await supabase
      .from("app_idempotency_keys")
      .delete()
      .in("sale_id", saleIds);
    await supabase
      .from("financial_transactions")
      .delete()
      .in("reference_id", saleIds);
    await supabase.from("payments").delete().in("sale_id", saleIds);
    await supabase.from("sale_items").delete().in("sale_id", saleIds);
    await supabase.from("sales").delete().in("id", saleIds);
  }

  await supabase
    .from("financial_accounts")
    .delete()
    .eq("id", ctx.accountId);
  await supabase.from("inventory").delete().eq("variant_id", ctx.variantId);
  await supabase
    .from("product_variants")
    .delete()
    .eq("id", ctx.variantId);
  await supabase.from("products").delete().eq("id", ctx.productId);
  await supabase.from("categories").delete().eq("id", ctx.categoryId);
  await supabase.from("customers").delete().eq("id", ctx.customerId);
}

function buildItemsJson(variantId: string, qty: number, price: number) {
  return JSON.stringify([
    { variant_id: variantId, quantity: qty, price },
  ]);
}

function buildPaymentsJson(accountId: string, amount: number, method: string) {
  return JSON.stringify([
    { account_id: accountId, amount, method, currency: "BOB" },
  ]);
}

describe("Atomic sales RPCs integration tests", () => {
  beforeAll(() => {
    if (!supabaseUrl || !supabaseKey) {
      throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
    }
  });

  it("create_sale_full marks the sale as PENDING when there are no initial payments", async () => {
    const ctx = await setupTestData(5);
    try {
      const { data, error } = await supabase.rpc("create_sale_full", {
        p_idempotency_key: `pending-${ctx.uniqueSuffix}`,
        p_customer_id: ctx.customerId,
        p_discount: 0,
        p_shipping: 0,
        p_tags: ["En Tienda"],
        p_note: `PENDING ${ctx.uniqueSuffix}`,
        p_created_at: new Date().toISOString(),
        p_items: buildItemsJson(ctx.variantId, 2, 100),
        p_payments: JSON.stringify([]),
      });
      expect(error).toBeNull();
      expect(data).toMatchObject({
        total: 200,
        amount_paid: 0,
        payment_status: "PENDING",
      });

      const { data: sale } = await supabase
        .from("sales")
        .select("payment_status, amount_paid, total, status")
        .eq("id", (data as { sale_id: string }).sale_id)
        .single();
      expect(sale).toMatchObject({
        payment_status: "PENDING",
        amount_paid: 0,
        total: 200,
        status: "COMPLETED",
      });

      const { data: stock } = await supabase
        .from("inventory")
        .select("stock")
        .eq("variant_id", ctx.variantId)
        .single();
      expect(stock?.stock).toBe(3);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("create_sale_full marks the sale as PARTIAL when the initial payment is less than the total", async () => {
    const ctx = await setupTestData(10);
    try {
      const { data, error } = await supabase.rpc("create_sale_full", {
        p_idempotency_key: `partial-${ctx.uniqueSuffix}`,
        p_customer_id: ctx.customerId,
        p_discount: 0,
        p_shipping: 0,
        p_tags: ["En Tienda"],
        p_note: `PARTIAL ${ctx.uniqueSuffix}`,
        p_created_at: new Date().toISOString(),
        p_items: buildItemsJson(ctx.variantId, 1, 100),
        p_payments: buildPaymentsJson(ctx.accountId, 60, "Efectivo"),
      });
      expect(error).toBeNull();
      expect(data).toMatchObject({
        total: 100,
        amount_paid: 60,
        payment_status: "PARTIAL",
      });
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("create_sale_full rejects discount greater than the items subtotal", async () => {
    const ctx = await setupTestData(5);
    try {
      const { error } = await supabase.rpc("create_sale_full", {
        p_idempotency_key: `bad-discount-${ctx.uniqueSuffix}`,
        p_customer_id: ctx.customerId,
        p_discount: 500,
        p_shipping: 0,
        p_tags: ["En Tienda"],
        p_note: `BAD ${ctx.uniqueSuffix}`,
        p_created_at: new Date().toISOString(),
        p_items: buildItemsJson(ctx.variantId, 1, 100),
        p_payments: buildPaymentsJson(ctx.accountId, 0, "Efectivo"),
      });
      expect(error).not.toBeNull();
      expect(error!.message).toMatch(/Discount/i);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("create_sale_full propagates a backdated created_at to payments and ledger", async () => {
    const ctx = await setupTestData(5);
    try {
      const backdated = new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString();

      const { data, error } = await supabase.rpc("create_sale_full", {
        p_idempotency_key: `retro-${ctx.uniqueSuffix}`,
        p_customer_id: ctx.customerId,
        p_discount: 0,
        p_shipping: 0,
        p_tags: ["En Tienda"],
        p_note: `RETRO ${ctx.uniqueSuffix}`,
        p_created_at: backdated,
        p_items: buildItemsJson(ctx.variantId, 1, 100),
        p_payments: buildPaymentsJson(ctx.accountId, 100, "Efectivo"),
      });
      expect(error).toBeNull();
      const saleId = (data as { sale_id: string }).sale_id;

      const { data: payments } = await supabase
        .from("payments")
        .select("date, created_at")
        .eq("sale_id", saleId);
      for (const p of payments ?? []) {
        expect(new Date(p.date).toISOString()).toBe(backdated);
        expect(new Date(p.created_at).toISOString()).toBe(backdated);
      }

      const { data: ledger } = await supabase
        .from("financial_transactions")
        .select("created_at")
        .eq("reference_id", saleId);
      for (const tx of ledger ?? []) {
        expect(new Date(tx.created_at).toISOString()).toBe(backdated);
      }
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("create_sale_full is idempotent on the same key", async () => {
    const ctx = await setupTestData(10);
    try {
      const args = {
        p_idempotency_key: `idem-${ctx.uniqueSuffix}`,
        p_customer_id: ctx.customerId,
        p_discount: 0,
        p_shipping: 0,
        p_tags: ["En Tienda"],
        p_note: `IDEM ${ctx.uniqueSuffix}`,
        p_created_at: new Date().toISOString(),
        p_items: buildItemsJson(ctx.variantId, 1, 100),
        p_payments: buildPaymentsJson(ctx.accountId, 100, "Efectivo"),
      };

      const { data: first } = await supabase.rpc("create_sale_full", args);
      const { data: second } = await supabase.rpc("create_sale_full", args);
      expect((first as { sale_id: string }).sale_id).toBe(
        (second as { sale_id: string }).sale_id,
      );

      // Stock should have been decremented exactly once.
      const { data: stock } = await supabase
        .from("inventory")
        .select("stock")
        .eq("variant_id", ctx.variantId)
        .single();
      expect(stock?.stock).toBe(9);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("register_sale_payment_full rejects overpayment and remains atomic", async () => {
    const ctx = await setupTestData(10);
    try {
      const { data: createData } = await supabase.rpc("create_sale_full", {
        p_idempotency_key: `for-payment-${ctx.uniqueSuffix}`,
        p_customer_id: ctx.customerId,
        p_discount: 0,
        p_shipping: 0,
        p_tags: ["En Tienda"],
        p_note: `FOR-PAY ${ctx.uniqueSuffix}`,
        p_created_at: new Date().toISOString(),
        p_items: buildItemsJson(ctx.variantId, 1, 100),
        p_payments: JSON.stringify([]),
      });
      const saleId = (createData as { sale_id: string }).sale_id;

      const { error } = await supabase.rpc("register_sale_payment_full", {
        p_idempotency_key: `overpay-${ctx.uniqueSuffix}`,
        p_sale_id: saleId,
        p_amount: 200,
        p_method: "Efectivo",
        p_note: null,
        p_account_id: ctx.accountId,
        p_currency: "BOB",
        p_created_at: new Date().toISOString(),
      });
      expect(error).not.toBeNull();
      expect(error!.message).toMatch(/pending balance/i);

      const { data: sale } = await supabase
        .from("sales")
        .select("payment_status, amount_paid")
        .eq("id", saleId)
        .single();
      expect(sale?.amount_paid).toBe(0);
      expect(sale?.payment_status).toBe("PENDING");
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("register_sale_payment_full advances PARTIAL then PAID and is idempotent", async () => {
    const ctx = await setupTestData(10);
    try {
      const { data: createData } = await supabase.rpc("create_sale_full", {
        p_idempotency_key: `partial-pay-${ctx.uniqueSuffix}`,
        p_customer_id: ctx.customerId,
        p_discount: 0,
        p_shipping: 0,
        p_tags: ["En Tienda"],
        p_note: `PARTIAL-PAY ${ctx.uniqueSuffix}`,
        p_created_at: new Date().toISOString(),
        p_items: buildItemsJson(ctx.variantId, 1, 100),
        p_payments: JSON.stringify([]),
      });
      const saleId = (createData as { sale_id: string }).sale_id;

      const payArgs = {
        p_idempotency_key: `abono-${ctx.uniqueSuffix}`,
        p_sale_id: saleId,
        p_amount: 60,
        p_method: "QR",
        p_note: "abono",
        p_account_id: ctx.accountId,
        p_currency: "BOB",
        p_created_at: new Date().toISOString(),
      };
      const { data: pay1 } = await supabase.rpc("register_sale_payment_full", payArgs);
      const { data: pay2 } = await supabase.rpc("register_sale_payment_full", payArgs);
      expect((pay1 as { payment_id: string }).payment_id).toBe(
        (pay2 as { payment_id: string }).payment_id,
      );

      const { data: saleAfterPartial } = await supabase
        .from("sales")
        .select("payment_status, amount_paid")
        .eq("id", saleId)
        .single();
      expect(saleAfterPartial).toMatchObject({
        amount_paid: 60,
        payment_status: "PARTIAL",
      });

      const { data: pay3 } = await supabase.rpc("register_sale_payment_full", {
        p_idempotency_key: `liquida-${ctx.uniqueSuffix}`,
        p_sale_id: saleId,
        p_amount: 40,
        p_method: "Efectivo",
        p_note: "liquida",
        p_account_id: ctx.accountId,
        p_currency: "BOB",
        p_created_at: new Date().toISOString(),
      });
      expect((pay3 as { payment_status: string }).payment_status).toBe("PAID");

      const { data: saleFinal } = await supabase
        .from("sales")
        .select("payment_status, amount_paid")
        .eq("id", saleId)
        .single();
      expect(saleFinal).toMatchObject({
        amount_paid: 100,
        payment_status: "PAID",
      });
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("update_sale_customer rejects changes to a cancelled sale", async () => {
    const ctx = await setupTestData(5);
    try {
      const { data: createData } = await supabase.rpc("create_sale_full", {
        p_idempotency_key: `cancel-me-${ctx.uniqueSuffix}`,
        p_customer_id: ctx.customerId,
        p_discount: 0,
        p_shipping: 0,
        p_tags: ["En Tienda"],
        p_note: `CANCEL-ME ${ctx.uniqueSuffix}`,
        p_created_at: new Date().toISOString(),
        p_items: buildItemsJson(ctx.variantId, 1, 100),
        p_payments: buildPaymentsJson(ctx.accountId, 100, "Efectivo"),
      });
      const saleId = (createData as { sale_id: string }).sale_id;

      const { error: cancelError } = await supabase.rpc("cancel_sale_full", {
        p_sale_id: saleId,
      });
      expect(cancelError).toBeNull();

      const { error: updateError } = await supabase.rpc("update_sale_customer", {
        p_sale_id: saleId,
        p_customer_id: null,
      });
      expect(updateError).not.toBeNull();
      expect(updateError!.message).toMatch(/cancelled/i);
    } finally {
      await cleanupTestData(ctx);
    }
  });
});
