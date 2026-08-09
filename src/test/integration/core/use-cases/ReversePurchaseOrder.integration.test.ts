import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { RegisterPurchaseOrder } from "@/core/use-cases/RegisterPurchaseOrder";
import { ConfirmPurchaseReceipt } from "@/core/use-cases/ConfirmPurchaseReceipt";
import { ReversePurchaseOrder } from "@/core/use-cases/ReversePurchaseOrder";
import { RegisterSale } from "@/core/use-cases/RegisterSale";
import { OrderReversalBlockedError } from "@/core/domain/errors/OrderReversalBlockedError";

/**
 * TEST DE INTEGRACIÓN: ReversePurchaseOrder (Fase 2)
 *
 * Valida que revertir un pedido RECEIVED:
 * 1. Repone el stock exactamente a su valor previo a la recepción.
 * 2. Elimina el lote FIFO creado por el pedido.
 * 3. Marca el pedido como REVERSED (reversed_at seteado, quantity_received en 0).
 * 4. Se BLOQUEA por completo (nada cambia) si alguna unidad ya fue vendida —
 *    tanto a nivel del use-case como directamente en la RPC.
 */
describe("ReversePurchaseOrder (Integración)", () => {
  let supabase: SupabaseClient;
  let collectionRepo: SupabaseCollectionRepository;
  let registerPurchaseOrder: RegisterPurchaseOrder;
  let confirmPurchaseReceipt: ConfirmPurchaseReceipt;
  let reversePurchaseOrder: ReversePurchaseOrder;
  let registerSale: RegisterSale;

  let categoryId = "";
  let productId = "";
  let customerId = "";
  let accountId = "";

  beforeAll(async () => {
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    const suffix = `reverse-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const { data: cat } = await supabase
      .from("categories")
      .insert({ name: `RevCat-${suffix}`, slug: `rev-cat-${suffix}`, code: `V${suffix.slice(-4)}` })
      .select()
      .single();
    categoryId = cat!.id as string;

    const { data: prod } = await supabase
      .from("products")
      .insert({ name: `RevProd-${suffix}`, slug: `rev-prod-${suffix}`, category_id: categoryId })
      .select()
      .single();
    productId = prod!.id as string;

    const { data: customer } = await supabase
      .from("customers")
      .insert({
        name: `RevCustomer-${suffix}`,
        phone: `555-${suffix.slice(-4)}-${Date.now().toString().slice(-4)}`,
      })
      .select()
      .single();
    customerId = customer!.id as string;

    const { data: account } = await supabase
      .from("financial_accounts")
      .insert({ name: `RevBank-${suffix}`, type: "BANK", currency: "BOB" })
      .select()
      .single();
    accountId = account!.id as string;

    await supabase.from("financial_transactions").insert({
      account_id: accountId,
      type: "INCOME",
      amount: 100000,
      running_balance: 100000,
      currency: "BOB",
      reference_type: "INITIAL_BALANCE",
      description: "Saldo inicial de prueba",
    });

    collectionRepo = new SupabaseCollectionRepository(supabase);
    const saleRepo = new SupabaseSaleRepository(supabase);
    const inventoryRepo = new SupabaseInventoryRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);

    registerPurchaseOrder = new RegisterPurchaseOrder(collectionRepo);
    confirmPurchaseReceipt = new ConfirmPurchaseReceipt(collectionRepo, financialRepo);
    reversePurchaseOrder = new ReversePurchaseOrder(collectionRepo);
    registerSale = new RegisterSale(saleRepo, inventoryRepo, financialRepo);
  });

  afterAll(async () => {
    await supabase.from("customers").delete().eq("id", customerId);
    await supabase.from("financial_transactions").delete().eq("account_id", accountId);
    await supabase.from("financial_accounts").delete().eq("id", accountId);
    await supabase.from("products").delete().eq("id", productId);
    await supabase.from("categories").delete().eq("id", categoryId);
  });

  async function createReceivedOrder(suffix: string, quantity: number) {
    const { data: variant } = await supabase
      .from("product_variants")
      .insert({ product_id: productId, sku: `SKU-REV-${suffix}`, price: 100 })
      .select()
      .single();
    const variantId = variant!.id as string;

    const { data: collection } = await supabase
      .from("collections")
      .insert({ name: `RevColl-${suffix}` })
      .select()
      .single();
    const collectionId = collection!.id as string;

    const order = await registerPurchaseOrder.execute({
      collectionId,
      orderDate: "2026-04-01",
      exchangeRate: 10,
      items: [{ variantId, quantityOrdered: quantity, costEur: 5 }],
      supplier: "Reverse Test Supplier",
      payments: [{ accountId, amount: quantity * 5 * 10, currency: "BOB" }],
    });

    const received = await confirmPurchaseReceipt.execute({
      orderId: order.id,
      collectionId,
      shippingEur: 0,
      receivedItems: [{ itemId: order.items[0].id, quantityReceived: quantity }],
    });

    return { orderId: received.id, variantId, collectionId };
  }

  async function cleanupOrder(orderId: string, variantId: string, collectionId: string) {
    const { data: lots } = await supabase
      .from("inventory_lots")
      .select("id")
      .eq("variant_id", variantId);
    for (const lot of lots ?? []) {
      await supabase.from("inventory_lot_allocations").delete().eq("inventory_lot_id", lot.id);
    }
    await supabase
      .from("inventory_lot_allocations")
      .delete()
      .in(
        "sale_item_id",
        (await supabase.from("sale_items").select("id").eq("variant_id", variantId)).data?.map(
          (r: { id: string }) => r.id,
        ) ?? [],
      );
    await supabase.from("inventory_lots").delete().eq("variant_id", variantId);
    await supabase.from("inventory_movements").delete().eq("variant_id", variantId);
    await supabase.from("sale_items").delete().eq("variant_id", variantId);
    await supabase.from("sales").delete().eq("customer_id", customerId);
    await supabase.from("purchase_order_items").delete().eq("purchase_order_id", orderId);
    await supabase.from("purchase_orders").delete().eq("id", orderId);
    await supabase.from("collections").delete().eq("id", collectionId);
    await supabase.from("inventory").delete().eq("variant_id", variantId);
    await supabase.from("product_variants").delete().eq("id", variantId);
  }

  it("revierte stock, borra el lote y marca el pedido como REVERSED (camino feliz)", async () => {
    const suffix = `${Date.now()}-happy`;
    const { orderId, variantId, collectionId } = await createReceivedOrder(suffix, 8);

    const { data: stockAfterReceive } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    expect(stockAfterReceive!.stock).toBe(8);

    const { data: txsBefore } = await supabase
      .from("financial_transactions")
      .select("id")
      .eq("reference_type", "PURCHASE_ORDER")
      .eq("reference_id", orderId);
    expect(txsBefore).toHaveLength(1);

    const reversed = await reversePurchaseOrder.execute(orderId, "prueba de reversión");
    expect(reversed.status).toBe("REVERSED");

    const { data: txsAfter } = await supabase
      .from("financial_transactions")
      .select("id")
      .eq("reference_type", "PURCHASE_ORDER")
      .eq("reference_id", orderId);
    expect(txsAfter).toHaveLength(0);

    const { data: stockAfterReverse } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    expect(stockAfterReverse!.stock).toBe(0);

    const { data: lots } = await supabase
      .from("inventory_lots")
      .select("id")
      .eq("variant_id", variantId);
    expect(lots).toHaveLength(0);

    const { data: orderRow } = await supabase
      .from("purchase_orders")
      .select("status, reversed_at")
      .eq("id", orderId)
      .single();
    expect(orderRow!.status).toBe("REVERSED");
    expect(orderRow!.reversed_at).not.toBeNull();

    const { data: items } = await supabase
      .from("purchase_order_items")
      .select("quantity_received")
      .eq("purchase_order_id", orderId);
    expect(items!.every((i: { quantity_received: number }) => i.quantity_received === 0)).toBe(
      true,
    );

    await cleanupOrder(orderId, variantId, collectionId);
  });

  it("bloquea la reversión por completo si parte del stock ya fue vendido, sin cambiar nada", async () => {
    const suffix = `${Date.now()}-blocked`;
    const { orderId, variantId, collectionId } = await createReceivedOrder(suffix, 10);

    await registerSale.execute(
      {
        customerId,
        total: 100,
        paymentMethod: "Efectivo",
        paymentStatus: "PAID" as const,
        amountPaid: 100,
        accountId,
        currency: "BOB" as const,
        tags: ["Test Reversal Block"],
      },
      [{ variantId, quantity: 3, price: 100 }],
    );

    const { data: stockBefore } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    expect(stockBefore!.stock).toBe(7);

    await expect(reversePurchaseOrder.execute(orderId)).rejects.toBeInstanceOf(
      OrderReversalBlockedError,
    );

    const { data: stockAfter } = await supabase
      .from("inventory")
      .select("stock")
      .eq("variant_id", variantId)
      .single();
    expect(stockAfter!.stock).toBe(7);

    const { data: orderRow } = await supabase
      .from("purchase_orders")
      .select("status")
      .eq("id", orderId)
      .single();
    expect(orderRow!.status).toBe("RECEIVED");

    const { data: txs } = await supabase
      .from("financial_transactions")
      .select("id")
      .eq("reference_type", "PURCHASE_ORDER")
      .eq("reference_id", orderId);
    expect(txs).toHaveLength(1);

    const { data: lots } = await supabase
      .from("inventory_lots")
      .select("id, remaining_quantity, initial_quantity")
      .eq("variant_id", variantId);
    expect(lots).toHaveLength(1);
    expect(lots![0].remaining_quantity).toBe(7);
    expect(lots![0].initial_quantity).toBe(10);

    await cleanupOrder(orderId, variantId, collectionId);
  });

  it("la RPC directa también bloquea la reversión, saltándose el pre-chequeo de la capa TS", async () => {
    const suffix = `${Date.now()}-rpc-direct`;
    const { orderId, variantId, collectionId } = await createReceivedOrder(suffix, 5);

    await registerSale.execute(
      {
        customerId,
        total: 100,
        paymentMethod: "Efectivo",
        paymentStatus: "PAID" as const,
        amountPaid: 100,
        accountId,
        currency: "BOB" as const,
        tags: ["Test Reversal RPC Direct"],
      },
      [{ variantId, quantity: 1, price: 100 }],
    );

    const { error } = await supabase.rpc("reverse_purchase_order_full", {
      p_order_id: orderId,
      p_reason: null,
    });
    expect(error).not.toBeNull();

    const { data: orderRow } = await supabase
      .from("purchase_orders")
      .select("status")
      .eq("id", orderId)
      .single();
    expect(orderRow!.status).toBe("RECEIVED");

    await cleanupOrder(orderId, variantId, collectionId);
  });
});
