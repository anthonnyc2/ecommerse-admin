import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Regression guard for the runtime "No lots available for variant X (short by N)"
// error raised by process_sale_inventory() when inventory.stock > SUM(remaining_quantity)
// over active inventory_lots for the variant.
//
// Root cause: ensure_legacy_lot() only synthesised a LEGACY lot for the
// "no active lots" case. When active lots existed but were insufficient, it
// returned silently and the FIFO loop aborted. Migration
// 20260721000002_legacy_lot_topup_partial_shortage.sql extends the helper so
// the partial-shortage case is also covered by a fresh LEGACY lot.
//
// Without the migration, these tests fail (no top-up lot is created, so
// either the assertion on lot count fails or the sale INSERT aborts with
// "No lots available").

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface Ctx {
  categoryId: string;
  productId: string;
  variantId: string;
  collectionIds: string[];
  orderIds: string[];
  saleIds: string[];
  uniqueSuffix: string;
}

async function setupVariant(ctx: Ctx): Promise<void> {
  const { data: category, error: catError } = await supabase
    .from("categories")
    .insert({
      name: `TopupCat-${ctx.uniqueSuffix}`,
      slug: `topup-cat-${ctx.uniqueSuffix}`,
      code: `T${ctx.uniqueSuffix.slice(-4)}`,
    })
    .select()
    .single();
  if (catError || !category) throw new Error(`category insert failed: ${catError?.message}`);
  ctx.categoryId = category.id as string;

  const { data: product, error: prodError } = await supabase
    .from("products")
    .insert({
      name: `TopupProd-${ctx.uniqueSuffix}`,
      slug: `topup-prod-${ctx.uniqueSuffix}`,
      category_id: ctx.categoryId,
    })
    .select()
    .single();
  if (prodError || !product) throw new Error(`product insert failed: ${prodError?.message}`);
  ctx.productId = product.id as string;

  const { data: variant, error: varError } = await supabase
    .from("product_variants")
    .insert({
      product_id: ctx.productId,
      sku: `TOPUP-${ctx.uniqueSuffix}`,
      price: 100,
      cost_price_bs: 50,
    })
    .select()
    .single();
  if (varError || !variant) throw new Error(`variant insert failed: ${varError?.message}`);
  ctx.variantId = variant.id as string;
}

async function teardown(ctx: Ctx): Promise<void> {
  // Reverse FK order, mark sales CANCELLED first so the deferred constraint
  // trigger on inventory_lot_allocations short-circuits.
  if (ctx.saleIds.length > 0) {
    await supabase.from("sales").update({ status: "CANCELLED" }).in("id", ctx.saleIds);
  }
  const { data: saleItems } = await supabase
    .from("sale_items")
    .select("id")
    .eq("variant_id", ctx.variantId);
  const saleItemIds = (saleItems ?? []).map((s) => s.id);
  if (saleItemIds.length > 0) {
    await supabase.from("inventory_lot_allocations").delete().in("sale_item_id", saleItemIds);
    await supabase.from("sale_items").delete().in("id", saleItemIds);
  }
  if (ctx.saleIds.length > 0) {
    await supabase.from("payments").delete().in("sale_id", ctx.saleIds);
    await supabase.from("sales").delete().in("id", ctx.saleIds);
  }

  await supabase.from("inventory_lots").delete().eq("variant_id", ctx.variantId);
  await supabase.from("inventory_movements").delete().eq("variant_id", ctx.variantId);
  await supabase.from("inventory").delete().eq("variant_id", ctx.variantId);

  if (ctx.orderIds.length > 0) {
    await supabase.from("purchase_order_items").delete().in("purchase_order_id", ctx.orderIds);
    await supabase.from("purchase_orders").delete().in("id", ctx.orderIds);
  }
  if (ctx.collectionIds.length > 0) {
    await supabase.from("collections").delete().in("id", ctx.collectionIds);
  }

  await supabase.from("product_variants").delete().eq("id", ctx.variantId);
  await supabase.from("products").delete().eq("id", ctx.productId);
  await supabase.from("categories").delete().eq("id", ctx.categoryId);
}

async function countLots(client: SupabaseClient, variantId: string): Promise<number> {
  const { count, error } = await client
    .from("inventory_lots")
    .select("*", { count: "exact", head: true })
    .eq("variant_id", variantId);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

async function sumRemaining(client: SupabaseClient, variantId: string): Promise<number> {
  const { data, error } = await client
    .from("inventory_lots")
    .select("remaining_quantity")
    .eq("variant_id", variantId)
    .gt("remaining_quantity", 0);
  if (error) throw new Error(error.message);
  return (data ?? []).reduce((sum, row) => sum + (row.remaining_quantity as number), 0);
}

describe("ensure_legacy_lot() top-up branch", () => {
  const ctx: Ctx = {
    categoryId: "",
    productId: "",
    variantId: "",
    collectionIds: [],
    orderIds: [],
    saleIds: [],
    uniqueSuffix: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  };

  beforeAll(async () => {
    await setupVariant(ctx);
  });

  afterAll(async () => {
    await teardown(ctx);
  });

  it("is a no-op when inventory.stock = 0", async () => {
    await supabase.from("inventory").upsert({ variant_id: ctx.variantId, stock: 0 });
    await supabase.from("inventory_lots").delete().eq("variant_id", ctx.variantId);

    const { error } = await supabase.rpc("ensure_legacy_lot", {
      p_variant_id: ctx.variantId,
    });
    expect(error).toBeNull();
    expect(await countLots(supabase, ctx.variantId)).toBe(0);
  });

  it("creates a LEGACY lot when stock > 0 and no active lots exist", async () => {
    await supabase.from("inventory").upsert({ variant_id: ctx.variantId, stock: 3 });
    await supabase.from("inventory_lots").delete().eq("variant_id", ctx.variantId);
    expect(await countLots(supabase, ctx.variantId)).toBe(0);

    const { error } = await supabase.rpc("ensure_legacy_lot", {
      p_variant_id: ctx.variantId,
    });
    expect(error).toBeNull();
    expect(await countLots(supabase, ctx.variantId)).toBe(1);
    expect(await sumRemaining(supabase, ctx.variantId)).toBe(3);
  });

  it("is a no-op when SUM(remaining_quantity) already covers stock", async () => {
    // stock=5, lots remaining=5 → no top-up needed.
    await supabase.from("inventory").upsert({ variant_id: ctx.variantId, stock: 5 });
    await supabase.from("inventory_lots").delete().eq("variant_id", ctx.variantId);

    const { error: movErr } = await supabase.from("inventory_movements").insert({
      variant_id: ctx.variantId,
      type: "ADJUSTMENT",
      quantity: 0,
      reference_id: null,
    });
    expect(movErr).toBeNull();
    const { data: anchor } = await supabase
      .from("inventory_movements")
      .select("id")
      .eq("variant_id", ctx.variantId)
      .order("created_at", { ascending: true })
      .limit(1)
      .single();
    expect(anchor?.id).toBeDefined();

    const { error: lotErr } = await supabase.from("inventory_lots").insert({
      variant_id: ctx.variantId,
      source_movement_id: anchor!.id,
      origin_type: "ADJUSTMENT",
      initial_quantity: 5,
      remaining_quantity: 5,
      unit_cost_bs: 0,
    });
    expect(lotErr).toBeNull();
    expect(await sumRemaining(supabase, ctx.variantId)).toBe(5);

    const { error } = await supabase.rpc("ensure_legacy_lot", {
      p_variant_id: ctx.variantId,
    });
    expect(error).toBeNull();
    // Still 1 lot — no top-up row was inserted.
    expect(await countLots(supabase, ctx.variantId)).toBe(1);
    expect(await sumRemaining(supabase, ctx.variantId)).toBe(5);
  });

  it("creates a top-up LEGACY lot when stock > SUM(remaining_quantity)", async () => {
    // stock=5, lots remaining=4 → top-up of 1 unit, then sum == stock.
    await supabase.from("inventory").upsert({ variant_id: ctx.variantId, stock: 5 });
    await supabase.from("inventory_lots").delete().eq("variant_id", ctx.variantId);
    await supabase.from("inventory_movements").delete().eq("variant_id", ctx.variantId);

    const { data: anchor } = await supabase
      .from("inventory_movements")
      .insert({
        variant_id: ctx.variantId,
        type: "ADJUSTMENT",
        quantity: 0,
        reference_id: null,
      })
      .select()
      .single();
    expect(anchor?.id).toBeDefined();

    const { error: lotErr } = await supabase.from("inventory_lots").insert({
      variant_id: ctx.variantId,
      source_movement_id: anchor!.id,
      origin_type: "ADJUSTMENT",
      initial_quantity: 5,
      remaining_quantity: 4, // already drained by 1
      unit_cost_bs: 0,
    });
    expect(lotErr).toBeNull();
    expect(await sumRemaining(supabase, ctx.variantId)).toBe(4);

    const { error } = await supabase.rpc("ensure_legacy_lot", {
      p_variant_id: ctx.variantId,
    });
    expect(error).toBeNull();

    // A new LEGACY lot of size 1 should have been synthesised.
    expect(await countLots(supabase, ctx.variantId)).toBe(2);
    expect(await sumRemaining(supabase, ctx.variantId)).toBe(5);
  });

  it("lets process_sale_inventory() succeed when stock > lot remaining_quantity by 1 (the production scenario)", async () => {
    // Reproduce the exact bug: variant with inventory.stock=2, one lot
    // remaining=1, sell 2. Without the top-up, the FIFO loop aborts with
    // "No lots available (short by 1)". With the top-up, the sale commits.
    await supabase.from("inventory").upsert({ variant_id: ctx.variantId, stock: 2 });
    await supabase.from("inventory_lots").delete().eq("variant_id", ctx.variantId);
    await supabase.from("inventory_movements").delete().eq("variant_id", ctx.variantId);

    const { data: anchor } = await supabase
      .from("inventory_movements")
      .insert({
        variant_id: ctx.variantId,
        type: "ADJUSTMENT",
        quantity: 0,
        reference_id: null,
      })
      .select()
      .single();

    await supabase.from("inventory_lots").insert({
      variant_id: ctx.variantId,
      source_movement_id: anchor!.id,
      origin_type: "ADJUSTMENT",
      initial_quantity: 2,
      remaining_quantity: 1,
      unit_cost_bs: 0,
    });

    const { data: sale, error: saleError } = await supabase
      .from("sales")
      .insert({
        total: 200,
        discount: 0,
        shipping: 0,
        amount_paid: 200,
        status: "COMPLETED",
        payment_status: "PAID",
      })
      .select()
      .single();
    expect(saleError).toBeNull();
    ctx.saleIds.push(sale!.id as string);

    const { error: itemError } = await supabase.from("sale_items").insert({
      sale_id: sale!.id,
      variant_id: ctx.variantId,
      quantity: 2,
      price: 100,
    });
    // The trigger should NOT raise "No lots available" — ensure_legacy_lot
    // synthesised the missing unit on demand.
    expect(itemError).toBeNull();
    expect(await sumRemaining(supabase, ctx.variantId)).toBe(0);
  });
});
