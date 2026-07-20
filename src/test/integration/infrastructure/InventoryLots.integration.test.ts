import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SupabaseCollectionRepository } from "../../../infrastructure/supabase/SupabaseCollectionRepository";
import { DeletePurchaseOrder } from "@/core/use-cases/DeletePurchaseOrder";
import { OrderDeletionForbiddenError } from "@/core/domain/errors/OrderDeletionForbiddenError";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

const EXCHANGE_RATE = 10;

// ==========================================================
// Fixtures: one category + product + variant per suite run.
// Each test owns its own collection / orders / sales so the
// shared variant can be reused without cross-test interference.
// ==========================================================

async function setup(client: SupabaseClient) {
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

  const { data: category, error: catError } = await client
    .from("categories")
    .insert({
      name: `LotCat-${uniqueSuffix}`,
      slug: `lot-cat-${uniqueSuffix}`,
      code: `L${uniqueSuffix.slice(-4)}`,
    })
    .select()
    .single();
  if (catError) throw new Error(`Setup category failed: ${catError.message}`);

  const { data: product, error: prodError } = await client
    .from("products")
    .insert({
      name: `LotProd-${uniqueSuffix}`,
      slug: `lot-prod-${uniqueSuffix}`,
      category_id: category.id,
    })
    .select()
    .single();
  if (prodError) throw new Error(`Setup product failed: ${prodError.message}`);

  const { data: variant, error: variantError } = await client
    .from("product_variants")
    .insert({
      product_id: product.id,
      sku: `SKU-LOT-${uniqueSuffix}`,
      price: 100,
    })
    .select()
    .single();
  if (variantError) throw new Error(`Setup variant failed: ${variantError.message}`);

  return {
    categoryId: category.id as string,
    productId: product.id as string,
    variantId: variant.id as string,
    uniqueSuffix,
    collectionIds: [] as string[],
    orderIds: [] as string[],
    saleIds: [] as string[],
  };
}

type Ctx = Awaited<ReturnType<typeof setup>>;

async function cleanup(client: SupabaseClient, ctx: Ctx) {
  // 1. Allocations first (they reference lots, movements and sale_items).
  const { data: lots } = await client
    .from("inventory_lots")
    .select("id")
    .eq("variant_id", ctx.variantId);
  const lotIds = (lots ?? []).map((l) => l.id);
  if (lotIds.length > 0) {
    await client.from("inventory_lot_allocations").delete().in("inventory_lot_id", lotIds);
  }

  // 2. Lots, then sale items / sales / payments.
  await client.from("inventory_lots").delete().eq("variant_id", ctx.variantId);
  if (ctx.saleIds.length > 0) {
    await client.from("sale_items").delete().in("sale_id", ctx.saleIds);
    await client.from("payments").delete().in("sale_id", ctx.saleIds);
    await client.from("sales").delete().in("id", ctx.saleIds);
  }

  // 3. Movements (referenced by lots/allocations, now removed).
  await client.from("inventory_movements").delete().eq("variant_id", ctx.variantId);

  // 4. Purchase orders and their items.
  if (ctx.orderIds.length > 0) {
    await client.from("purchase_order_items").delete().in("purchase_order_id", ctx.orderIds);
    await client.from("purchase_orders").delete().in("id", ctx.orderIds);
  }

  // 5. Collections, inventory, and the shared product graph.
  if (ctx.collectionIds.length > 0) {
    await client.from("collections").delete().in("id", ctx.collectionIds);
  }
  await client.from("inventory").delete().eq("variant_id", ctx.variantId);
  await client.from("product_variants").delete().eq("id", ctx.variantId);
  await client.from("products").delete().eq("id", ctx.productId);
  await client.from("categories").delete().eq("id", ctx.categoryId);
}

async function resetVariantInventory(client: SupabaseClient, variantId: string) {
  // The deferred constraint trigger on inventory_lot_allocations aborts
  // any delete that would leave SUM(active allocations) != sale_item.quantity
  // for a non-cancelled sale. Mark every prior sale CANCELLED first so the
  // trigger short-circuits, then drop allocations / sale_items / sales /
  // payments / lots / movements in FK-safe order.
  const { data: saleItems } = await client
    .from("sale_items")
    .select("id, sale_id")
    .eq("variant_id", variantId);
  const saleItemIds = (saleItems ?? []).map((s) => s.id);
  const saleIds = Array.from(new Set((saleItems ?? []).map((s) => s.sale_id)));

  if (saleIds.length > 0) {
    const { error: cancelErr } = await client
      .from("sales")
      .update({ status: "CANCELLED" })
      .in("id", saleIds);
    if (cancelErr) {
      throw new Error(`resetVariantInventory: sales cancel failed: ${cancelErr.message}`);
    }
  }

  const { data: lots } = await client
    .from("inventory_lots")
    .select("id")
    .eq("variant_id", variantId);
  const lotIds = (lots ?? []).map((lot) => lot.id);
  if (lotIds.length > 0) {
    const { error: allocErr } = await client
      .from("inventory_lot_allocations")
      .delete()
      .in("inventory_lot_id", lotIds);
    if (allocErr) throw new Error(`resetVariantInventory: allocations delete failed: ${allocErr.message}`);
    const { error: lotErr } = await client
      .from("inventory_lots")
      .delete()
      .in("id", lotIds);
    if (lotErr) throw new Error(`resetVariantInventory: lots delete failed: ${lotErr.message}`);
  }

  if (saleItemIds.length > 0) {
    const { error: saleItemErr } = await client
      .from("sale_items")
      .delete()
      .in("id", saleItemIds);
    if (saleItemErr) {
      throw new Error(`resetVariantInventory: sale_items delete failed: ${saleItemErr.message}`);
    }
  }
  if (saleIds.length > 0) {
    const { error: paymentErr } = await client
      .from("payments")
      .delete()
      .in("sale_id", saleIds);
    if (paymentErr) {
      throw new Error(`resetVariantInventory: payments delete failed: ${paymentErr.message}`);
    }
    const { error: saleErr } = await client
      .from("sales")
      .delete()
      .in("id", saleIds);
    if (saleErr) {
      throw new Error(`resetVariantInventory: sales delete failed: ${saleErr.message}`);
    }
  }

  const { error: movErr } = await client
    .from("inventory_movements")
    .delete()
    .eq("variant_id", variantId);
  if (movErr) throw new Error(`resetVariantInventory: movements delete failed: ${movErr.message}`);
  const { error: invErr } = await client
    .from("inventory")
    .upsert({ variant_id: variantId, stock: 0 });
  if (invErr) throw new Error(`resetVariantInventory: inventory upsert failed: ${invErr.message}`);
}

// Creates a collection + a fully RECEIVED purchase order, which fires the
// restock trigger and produces one ORDER lot per received item.
async function receiveOrder(
  repo: SupabaseCollectionRepository,
  ctx: Ctx,
  opts: { quantity: number; costEur: number; label: string },
) {
  const collection = await repo.create({ name: `${opts.label}-${ctx.uniqueSuffix}` });
  ctx.collectionIds.push(collection.id);

  const po = await repo.createPurchaseOrder({
    collectionId: collection.id,
    supplier: "Lot Supplier",
    orderDate: new Date().toISOString().split("T")[0],
    exchangeRate: EXCHANGE_RATE,
    items: [{ variantId: ctx.variantId, quantityOrdered: opts.quantity, costEur: opts.costEur }],
  });
  ctx.orderIds.push(po.id);

  await repo.receivePurchaseOrder(po.id, {
    receivedItems: [{ itemId: po.items[0].id, quantityReceived: opts.quantity }],
    shippingEur: 0,
    exchangeRate: EXCHANGE_RATE,
  });

  return { collectionId: collection.id, orderId: po.id, orderItemId: po.items[0].id };
}

// Inserts a sale header + one sale_item. The AFTER INSERT trigger on
// sale_items consumes lots FIFO and writes LIVE_FIFO allocations.
async function createSale(
  client: SupabaseClient,
  ctx: Ctx,
  opts: {
    variantId: string;
    quantity: number;
    price: number;
    amountPaid: number;
    discount?: number;
  },
) {
  const total = opts.price * opts.quantity - (opts.discount ?? 0);
  const { data: sale, error: saleError } = await client
    .from("sales")
    .insert({
      total,
      discount: opts.discount ?? 0,
      shipping: 0,
      amount_paid: opts.amountPaid,
      status: "COMPLETED",
      payment_status: opts.amountPaid >= total ? "PAID" : "PARTIAL",
    })
    .select()
    .single();
  if (saleError) throw new Error(`createSale header failed: ${saleError.message}`);
  ctx.saleIds.push(sale.id);

  const { data: item, error: itemError } = await client
    .from("sale_items")
    .insert({
      sale_id: sale.id,
      variant_id: opts.variantId,
      quantity: opts.quantity,
      price: opts.price,
    })
    .select()
    .single();
  if (itemError) throw new Error(`createSale item failed: ${itemError.message}`);

  return { saleId: sale.id as string, saleItemId: item.id as string };
}

describe("Inventory lots recovery (integration)", () => {
  let repo: SupabaseCollectionRepository;
  let ctx: Ctx;

  beforeAll(async () => {
    repo = new SupabaseCollectionRepository(supabase);
    ctx = await setup(supabase);
  });

  afterAll(async () => {
    await cleanup(supabase, ctx);
  });

  it("attributes a one-lot sale to its order with exact recovery", async () => {
    await resetVariantInventory(supabase, ctx.variantId);
    const { collectionId, orderItemId } = await receiveOrder(repo, ctx, {
      quantity: 5,
      costEur: 20,
      label: "OneLot",
    });

    // Sell 2 units, fully paid, no discount -> recovery = 2 * 100 = 200 BOB.
    const { saleItemId } = await createSale(supabase, ctx, {
      variantId: ctx.variantId,
      quantity: 2,
      price: 100,
      amountPaid: 200,
    });

    // Exactly one LIVE_FIFO allocation, pointing at the single ORDER lot.
    const { data: allocations } = await supabase
      .from("inventory_lot_allocations")
      .select("quantity, allocation_method, inventory_lot_id, sale_item_id")
      .eq("sale_item_id", saleItemId)
      .is("reversed_at", null);
    expect(allocations).toHaveLength(1);
    expect(allocations![0].allocation_method).toBe("LIVE_FIFO");
    expect(allocations![0].quantity).toBe(2);

    const { data: lot } = await supabase
      .from("inventory_lots")
      .select("purchase_order_item_id, origin_type, remaining_quantity, initial_quantity")
      .eq("id", allocations![0].inventory_lot_id)
      .single();
    expect(lot!.origin_type).toBe("ORDER");
    expect(lot!.purchase_order_item_id).toBe(orderItemId);
    expect(lot!.initial_quantity).toBe(5);
    expect(lot!.remaining_quantity).toBe(3); // 5 received - 2 sold

    const stats = await repo.getById(collectionId);
    expect(Number(stats!.totalRecoveredExactBs)).toBeCloseTo(200, 2);
    expect(Number(stats!.totalRecoveredEstimatedBs)).toBe(0);
    expect(Number(stats!.totalRecoveredBs)).toBeCloseTo(200, 2);
  });

  it("splits a sale across two lots and reports FIFO attribution", async () => {
    await resetVariantInventory(supabase, ctx.variantId);
    // Two orders for the same variant -> two ORDER lots.
    const first = await receiveOrder(repo, ctx, { quantity: 3, costEur: 10, label: "SplitA" });
    const second = await receiveOrder(repo, ctx, { quantity: 4, costEur: 15, label: "SplitB" });

    // Both lots inherit the same received_date (today), so FIFO would fall back
    // to the lot uuid tiebreak. Force a strictly-older received_at on the first
    // order's lot and a strictly-newer one on the second so consumption order
    // is deterministic regardless of the tiebreak behaviour.
    const firstOrder = await repo.getPurchaseOrderById(first.orderId);
    const secondOrder = await repo.getPurchaseOrderById(second.orderId);
    const firstItemId = firstOrder!.items[0].id;
    const secondItemId = secondOrder!.items[0].id;
    await supabase
      .from("inventory_lots")
      .update({ received_at: "2000-01-01T00:00:00Z" })
      .eq("purchase_order_item_id", firstItemId);
    await supabase
      .from("inventory_lots")
      .update({ received_at: "2001-01-01T00:00:00Z" })
      .eq("purchase_order_item_id", secondItemId);

    // Sell 5 units -> 3 from the first lot, 2 from the second (FIFO).
    const { saleItemId } = await createSale(supabase, ctx, {
      variantId: ctx.variantId,
      quantity: 5,
      price: 100,
      amountPaid: 500,
    });

    const { data: allocations } = await supabase
      .from("inventory_lot_allocations")
      .select("quantity, allocation_method, inventory_lot_id")
      .eq("sale_item_id", saleItemId)
      .is("reversed_at", null);
    expect(allocations).toHaveLength(2);
    expect(allocations!.every((a) => a.allocation_method === "LIVE_FIFO")).toBe(true);
    expect(allocations!.reduce((sum, a) => sum + a.quantity, 0)).toBe(5);

    // Map each allocation back to its purchase_order_item to confirm FIFO order.
    const lotIds = allocations!.map((a) => a.inventory_lot_id);
    const { data: lots } = await supabase
      .from("inventory_lots")
      .select("id, purchase_order_item_id, received_at, remaining_quantity")
      .in("id", lotIds);
    const lotById = new Map(lots!.map((l) => [l.id, l]));

    const firstLotAlloc = allocations!.find(
      (a) => lotById.get(a.inventory_lot_id)!.purchase_order_item_id === firstItemId,
    );
    const secondLotAlloc = allocations!.find(
      (a) => lotById.get(a.inventory_lot_id)!.purchase_order_item_id === secondItemId,
    );

    // Oldest lot (first order, qty 3) fully drained; newest lot partially used.
    expect(firstLotAlloc!.quantity).toBe(3);
    expect(secondLotAlloc!.quantity).toBe(2);
    expect(lotById.get(firstLotAlloc!.inventory_lot_id)!.remaining_quantity).toBe(0);
    expect(lotById.get(secondLotAlloc!.inventory_lot_id)!.remaining_quantity).toBe(2);

    // Recovery is split across the two collections; the sum equals the sale value.
    const firstStats = await repo.getById(first.collectionId);
    const secondStats = await repo.getById(second.collectionId);
    const combined =
      Number(firstStats!.totalRecoveredExactBs) + Number(secondStats!.totalRecoveredExactBs);
    expect(combined).toBeCloseTo(500, 2);
    expect(Number(firstStats!.totalRecoveredExactBs)).toBeCloseTo(300, 2);
    expect(Number(secondStats!.totalRecoveredExactBs)).toBeCloseTo(200, 2);
  });

  it("restores the original lots on cancellation", async () => {
    await resetVariantInventory(supabase, ctx.variantId);
    await receiveOrder(repo, ctx, { quantity: 6, costEur: 12, label: "Cancel" });

    const { saleId, saleItemId } = await createSale(supabase, ctx, {
      variantId: ctx.variantId,
      quantity: 4,
      price: 100,
      amountPaid: 400,
    });

    // Snapshot the lot the sale drew from before cancelling.
    const { data: preAlloc } = await supabase
      .from("inventory_lot_allocations")
      .select("inventory_lot_id, quantity")
      .eq("sale_item_id", saleItemId)
      .is("reversed_at", null);
    const lotId = preAlloc![0].inventory_lot_id;

    const { data: lotBefore } = await supabase
      .from("inventory_lots")
      .select("remaining_quantity, initial_quantity")
      .eq("id", lotId)
      .single();
    expect(lotBefore!.remaining_quantity).toBe(lotBefore!.initial_quantity - 4);

    // Cancel via the lot-aware RPC (wrapped by cancel_sale_full in production).
    const { error: cancelError } = await supabase.rpc("cancel_sale_and_return_inventory", {
      sale_uuid: saleId,
    });
    expect(cancelError).toBeNull();

    // Original lot restored to its initial quantity.
    const { data: lotAfter } = await supabase
      .from("inventory_lots")
      .select("remaining_quantity, initial_quantity")
      .eq("id", lotId)
      .single();
    expect(lotAfter!.remaining_quantity).toBe(lotAfter!.initial_quantity);

    // Allocations for the cancelled sale are marked reversed.
    const { data: activeAfter } = await supabase
      .from("inventory_lot_allocations")
      .select("id")
      .eq("sale_item_id", saleItemId)
      .is("reversed_at", null);
    expect(activeAfter).toHaveLength(0);

    const { data: reversedAfter } = await supabase
      .from("inventory_lot_allocations")
      .select("id, reversed_at")
      .eq("sale_item_id", saleItemId)
      .not("reversed_at", "is", null);
    expect(reversedAfter!.length).toBeGreaterThanOrEqual(1);

    // Sale status flipped to CANCELLED.
    const { data: sale } = await supabase.from("sales").select("status").eq("id", saleId).single();
    expect(sale!.status).toBe("CANCELLED");
  });

  it("marks backfilled sales as estimated", async () => {
    const collection = await repo.create({ name: `Backfill-${ctx.uniqueSuffix}` });
    ctx.collectionIds.push(collection.id);

    const purchaseOrder = await repo.createPurchaseOrder({
      collectionId: collection.id,
      supplier: "Lot Supplier",
      orderDate: new Date().toISOString().split("T")[0],
      exchangeRate: EXCHANGE_RATE,
      items: [{ variantId: ctx.variantId, quantityOrdered: 5, costEur: 20 }],
    });
    ctx.orderIds.push(purchaseOrder.id);
    const orderItem = purchaseOrder.items[0];

    const { data: movement, error: movementError } = await supabase
      .from("inventory_movements")
      .insert({
        variant_id: ctx.variantId,
        type: "RESTOCK",
        quantity: 5,
        reference_id: orderItem.id,
      })
      .select()
      .single();
    expect(movementError).toBeNull();
    expect(movement).not.toBeNull();

    const { data: lot, error: lotError } = await supabase
      .from("inventory_lots")
      .insert({
        variant_id: ctx.variantId,
        source_movement_id: movement!.id,
        purchase_order_item_id: orderItem.id,
        origin_type: "ORDER",
        initial_quantity: 5,
        remaining_quantity: 5,
        unit_cost_bs: 200,
        received_at: "1999-01-01T00:00:00Z",
      })
      .select()
      .single();
    expect(lotError).toBeNull();
    expect(lot).not.toBeNull();

    const { data: sale, error: saleError } = await supabase
      .from("sales")
      .insert({
        total: 300,
        discount: 0,
        shipping: 0,
        amount_paid: 300,
        status: "COMPLETED",
        payment_status: "PAID",
      })
      .select()
      .single();
    expect(saleError).toBeNull();
    expect(sale).not.toBeNull();
    ctx.saleIds.push(sale!.id);

    const { data: saleItem, error: saleItemError } = await supabase
      .from("sale_items")
      .insert({ sale_id: sale!.id, variant_id: ctx.variantId, quantity: 3, price: 100 })
      .select()
      .single();
    expect(saleItemError).toBeNull();
    expect(saleItem).not.toBeNull();

    const { data: saleMovement, error: saleMovementError } = await supabase
      .from("inventory_movements")
      .insert({
        variant_id: ctx.variantId,
        type: "SALE",
        quantity: 3,
        reference_id: sale!.id,
      })
      .select()
      .single();
    expect(saleMovementError).toBeNull();
    expect(saleMovement).not.toBeNull();

    // The sale_item insert above already fired process_sale_inventory, which
    // created a LIVE_FIFO allocation against the lot. Re-classify that
    // auto-row in place to BACKFILL_FIFO with the SALE movement. A single
    // UPDATE keeps the row count at 1 and avoids the constraint trigger
    // firing on an intermediate state (delete would leave SUM(active)=0).
    const { error: allocationError } = await supabase
      .from("inventory_lot_allocations")
      .update({
        allocation_method: "BACKFILL_FIFO",
        inventory_movement_id: saleMovement!.id,
      })
      .eq("sale_item_id", saleItem!.id)
      .is("reversed_at", null);
    expect(allocationError).toBeNull();

    const { data: allocations, error: allocationsError } = await supabase
      .from("inventory_lot_allocations")
      .select("allocation_method, quantity")
      .eq("sale_item_id", saleItem!.id)
      .is("reversed_at", null);
    expect(allocationsError).toBeNull();
    expect(allocations).toHaveLength(1);
    expect(allocations![0].allocation_method).toBe("BACKFILL_FIFO");
    expect(allocations![0].quantity).toBe(3);

    const { data: roi, error: roiError } = await supabase
      .from("collection_roi")
      .select("total_recovered_estimated_bs, total_recovered_exact_bs")
      .eq("collection_id", collection.id)
      .single();
    expect(roiError).toBeNull();
    expect(Number(roi!.total_recovered_estimated_bs)).toBeGreaterThan(0);
    expect(Number(roi!.total_recovered_exact_bs)).toBe(0);
  });

  it("sums total_recovered_exact + total_recovered_estimated = total_recovered for every collection", async () => {
    const { data: rows, error } = await supabase
      .from("collection_roi")
      .select(
        "collection_id, total_recovered_bs, total_recovered_exact_bs, total_recovered_estimated_bs",
      );
    expect(error).toBeNull();
    expect(rows!.length).toBeGreaterThan(0);

    for (const row of rows!) {
      const exact = Number(row.total_recovered_exact_bs ?? 0);
      const estimated = Number(row.total_recovered_estimated_bs ?? 0);
      const total = Number(row.total_recovered_bs ?? 0);
      expect(total).toBeCloseTo(exact + estimated, 2);
    }
  });

  it("returns unpaid sales as zero recovery without division errors", async () => {
    const { collectionId } = await receiveOrder(repo, ctx, {
      quantity: 4,
      costEur: 25,
      label: "Unpaid",
    });

    // Sale with a positive total but zero paid -> paid_ratio = 0.
    await createSale(supabase, ctx, {
      variantId: ctx.variantId,
      quantity: 2,
      price: 100,
      amountPaid: 0,
    });

    // The view must evaluate without a division-by-zero error and report 0.
    const { data: stats, error: statsError } = await supabase
      .from("collection_roi")
      .select("total_recovered_exact_bs, total_recovered_estimated_bs, total_recovered_bs, roi_percent")
      .eq("collection_id", collectionId)
      .single();
    expect(statsError).toBeNull();
    expect(Number(stats!.total_recovered_exact_bs)).toBe(0);
    expect(Number(stats!.total_recovered_estimated_bs)).toBe(0);
    expect(Number(stats!.total_recovered_bs)).toBe(0);
    expect(Number(stats!.roi_percent)).toBe(0);
  });

  it("rejects cancellation of a RECEIVED purchase order", async () => {
    const { orderId } = await receiveOrder(repo, ctx, {
      quantity: 3,
      costEur: 18,
      label: "Received",
    });

    // Confirm the order really is RECEIVED after the restock trigger fired.
    const received = await repo.getPurchaseOrderById(orderId);
    expect(received!.status).toBe("RECEIVED");

    const useCase = new DeletePurchaseOrder(repo);
    await expect(useCase.execute(orderId)).rejects.toBeInstanceOf(OrderDeletionForbiddenError);

    // The guard must run before any delete, so the order still exists.
    const stillThere = await repo.getPurchaseOrderById(orderId);
    expect(stillThere).not.toBeNull();
    expect(stillThere!.status).toBe("RECEIVED");
  });
});
