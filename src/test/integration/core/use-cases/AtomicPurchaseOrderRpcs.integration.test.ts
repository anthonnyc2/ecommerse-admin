import { describe, it, expect } from "vitest";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey);

const BOB = "BOB";
const ORDER_DATE = "2026-04-01";

interface Ctx {
  collectionId: string;
  variantId: string;
  productId: string;
  categoryId: string;
  accountId: string;
  uniqueSuffix: string;
}

async function setupTestData(): Promise<Ctx> {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const { data: category } = await supabase
    .from("categories")
    .insert({
      name: `PO-RPC-Cat-${suffix}`,
      slug: `po-rpc-cat-${suffix}`,
      code: `P${suffix.slice(0, 2)}`,
    })
    .select()
    .single();

  const { data: product } = await supabase
    .from("products")
    .insert({
      name: `PO-RPC-Prod-${suffix}`,
      slug: `po-rpc-prod-${suffix}`,
      category_id: category.id,
    })
    .select()
    .single();

  const { data: variant } = await supabase
    .from("product_variants")
    .insert({ product_id: product.id, sku: `PO-RPC-SKU-${suffix}`, price: 100, cost_price_bs: 50 })
    .select()
    .single();

  const { data: collection } = await supabase
    .from("collections")
    .insert({ name: `PO-RPC-Coll-${suffix}` })
    .select()
    .single();

  const { data: account } = await supabase
    .from("financial_accounts")
    .insert({ name: `PO-RPC-Bank-${suffix}`, type: "BANK", currency: BOB })
    .select()
    .single();

  return {
    collectionId: collection.id,
    variantId: variant.id,
    productId: product.id,
    categoryId: category.id,
    accountId: account.id,
    uniqueSuffix: suffix,
  };
}

async function cleanupTestData(ctx: Ctx): Promise<void> {
  const { data: orders } = await supabase
    .from("purchase_orders")
    .select("id")
    .eq("collection_id", ctx.collectionId);
  const orderIds = (orders ?? []).map((o) => o.id);
  if (orderIds.length > 0) {
    await supabase.from("purchase_order_items").delete().in("purchase_order_id", orderIds);
  }
  await supabase.from("financial_transactions").delete().eq("account_id", ctx.accountId);
  await supabase.from("purchase_orders").delete().eq("collection_id", ctx.collectionId);
  await supabase.from("collections").delete().eq("id", ctx.collectionId);
  await supabase.from("financial_accounts").delete().eq("id", ctx.accountId);
  await supabase.from("product_variants").delete().eq("id", ctx.variantId);
  await supabase.from("products").delete().eq("id", ctx.productId);
  await supabase.from("categories").delete().eq("id", ctx.categoryId);
}

async function fundAccount(accountId: string, amount: number) {
  await supabase.from("financial_transactions").insert({
    account_id: accountId,
    type: "INCOME",
    amount,
    running_balance: amount,
    currency: BOB,
    reference_type: "INITIAL_BALANCE",
    description: "Saldo inicial de prueba",
  });
}

describe("Atomic Purchase Order RPCs", () => {
  it("create_purchase_order_full crea el pedido, sus items y su pago en una sola transacción", async () => {
    const ctx = await setupTestData();
    try {
      await fundAccount(ctx.accountId, 10000);

      const { data, error } = await supabase.rpc("create_purchase_order_full", {
        p_collection_id: ctx.collectionId,
        p_supplier: "RPC Supplier",
        p_order_date: ORDER_DATE,
        p_exchange_rate: 8.5,
        p_shipping_eur: 0,
        p_notes: null,
        p_items: [{ variant_id: ctx.variantId, quantity_ordered: 5, cost_eur: 10 }],
        p_payments: [
          { account_id: ctx.accountId, amount: 425, currency: BOB, description: "Pago de prueba" },
        ],
      });

      expect(error).toBeNull();
      expect(data.order_id).toBeDefined();

      const { data: items } = await supabase
        .from("purchase_order_items")
        .select("*")
        .eq("purchase_order_id", data.order_id);
      expect(items).toHaveLength(1);

      const { data: txs } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("reference_id", data.order_id);
      expect(txs).toHaveLength(1);
      expect(Number(txs![0].amount)).toBe(425);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("create_purchase_order_full no deja nada creado si el pago excede el saldo disponible", async () => {
    const ctx = await setupTestData();
    try {
      await fundAccount(ctx.accountId, 100);

      const { error } = await supabase.rpc("create_purchase_order_full", {
        p_collection_id: ctx.collectionId,
        p_supplier: "RPC Supplier Overdraft",
        p_order_date: ORDER_DATE,
        p_exchange_rate: 8.5,
        p_shipping_eur: 0,
        p_notes: null,
        p_items: [{ variant_id: ctx.variantId, quantity_ordered: 5, cost_eur: 10 }],
        p_payments: [{ account_id: ctx.accountId, amount: 999999, currency: BOB }],
      });

      expect(error).not.toBeNull();

      const { data: orders } = await supabase
        .from("purchase_orders")
        .select("id")
        .eq("collection_id", ctx.collectionId);
      expect(orders).toHaveLength(0);

      const { data: items } = await supabase
        .from("purchase_order_items")
        .select("id")
        .eq("variant_id", ctx.variantId);
      expect(items).toHaveLength(0);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("update_purchase_order_full reemplaza items y pago atómicamente", async () => {
    const ctx = await setupTestData();
    try {
      await fundAccount(ctx.accountId, 10000);

      const { data: created } = await supabase.rpc("create_purchase_order_full", {
        p_collection_id: ctx.collectionId,
        p_supplier: "RPC Update Supplier",
        p_order_date: ORDER_DATE,
        p_exchange_rate: 8.5,
        p_shipping_eur: 0,
        p_notes: null,
        p_items: [{ variant_id: ctx.variantId, quantity_ordered: 5, cost_eur: 10 }],
        p_payments: [{ account_id: ctx.accountId, amount: 425, currency: BOB }],
      });

      const { error: updateError } = await supabase.rpc("update_purchase_order_full", {
        p_order_id: created.order_id,
        p_collection_id: ctx.collectionId,
        p_supplier: "RPC Update Supplier",
        p_order_date: ORDER_DATE,
        p_exchange_rate: 8.5,
        p_shipping_eur: 0,
        p_notes: null,
        p_items: [{ variant_id: ctx.variantId, quantity_ordered: 10, cost_eur: 10 }],
        p_payments: [{ account_id: ctx.accountId, amount: 850, currency: BOB }],
      });

      expect(updateError).toBeNull();

      const { data: txs } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("reference_id", created.order_id);
      expect(txs).toHaveLength(1);
      expect(Number(txs![0].amount)).toBe(850);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("update_purchase_order_full preserva la transacción original si el nuevo pago excede el saldo", async () => {
    const ctx = await setupTestData();
    try {
      await fundAccount(ctx.accountId, 10000);

      const { data: created } = await supabase.rpc("create_purchase_order_full", {
        p_collection_id: ctx.collectionId,
        p_supplier: "RPC Update Overdraft",
        p_order_date: ORDER_DATE,
        p_exchange_rate: 8.5,
        p_shipping_eur: 0,
        p_notes: null,
        p_items: [{ variant_id: ctx.variantId, quantity_ordered: 5, cost_eur: 10 }],
        p_payments: [{ account_id: ctx.accountId, amount: 425, currency: BOB }],
      });

      const { error: updateError } = await supabase.rpc("update_purchase_order_full", {
        p_order_id: created.order_id,
        p_collection_id: ctx.collectionId,
        p_supplier: "RPC Update Overdraft",
        p_order_date: ORDER_DATE,
        p_exchange_rate: 8.5,
        p_shipping_eur: 0,
        p_notes: null,
        p_items: [{ variant_id: ctx.variantId, quantity_ordered: 5, cost_eur: 10 }],
        p_payments: [{ account_id: ctx.accountId, amount: 999999, currency: BOB }],
      });

      expect(updateError).not.toBeNull();

      const { data: txs } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("reference_id", created.order_id);
      expect(txs).toHaveLength(1);
      expect(Number(txs![0].amount)).toBe(425);
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("cancel_purchase_order_full con deleteCatalog borra productos/variantes creados exclusivamente por el pedido", async () => {
    const ctx = await setupTestData();
    try {
      // El producto/variante se crean SIN tag todavía: created_via_purchase_order_id
      // tiene FK a purchase_orders, así que el pedido debe existir primero. Esto
      // mirra exactamente el orden que sigue ImportPurchaseOrderCsv.execute().
      const { data: ownProduct } = await supabase
        .from("products")
        .insert({
          name: `PO-RPC-Owned-Prod-${ctx.uniqueSuffix}`,
          slug: `po-rpc-owned-${ctx.uniqueSuffix}`,
          category_id: ctx.categoryId,
        })
        .select()
        .single();

      const { data: ownVariant } = await supabase
        .from("product_variants")
        .insert({
          product_id: ownProduct.id,
          sku: `PO-RPC-OWNED-SKU-${ctx.uniqueSuffix}`,
          price: 100,
          cost_price_bs: 50,
        })
        .select()
        .single();

      const { data: created, error } = await supabase.rpc("create_purchase_order_full", {
        p_collection_id: ctx.collectionId,
        p_supplier: "RPC Cancel+Delete Supplier",
        p_order_date: ORDER_DATE,
        p_exchange_rate: 8.5,
        p_shipping_eur: 0,
        p_notes: null,
        p_items: [{ variant_id: ownVariant.id, quantity_ordered: 3, cost_eur: 5 }],
        p_payments: null,
      });
      expect(error).toBeNull();
      const orderId = created.order_id;

      // Tagueo posterior a la creación del pedido (lo que hace el use-case tras el RPC).
      await supabase
        .from("products")
        .update({ created_via_purchase_order_id: orderId })
        .eq("id", ownProduct.id);
      await supabase
        .from("product_variants")
        .update({ created_via_purchase_order_id: orderId })
        .eq("id", ownVariant.id);

      const { error: cancelError } = await supabase.rpc("cancel_purchase_order_full", {
        p_order_id: orderId,
        p_delete_catalog: true,
      });
      expect(cancelError).toBeNull();

      const { data: orderRow } = await supabase
        .from("purchase_orders")
        .select("id")
        .eq("id", orderId)
        .maybeSingle();
      expect(orderRow).toBeNull();

      const { data: variantRow } = await supabase
        .from("product_variants")
        .select("id")
        .eq("id", ownVariant.id)
        .maybeSingle();
      expect(variantRow).toBeNull();

      const { data: productRow } = await supabase
        .from("products")
        .select("id")
        .eq("id", ownProduct.id)
        .maybeSingle();
      expect(productRow).toBeNull();
    } finally {
      await cleanupTestData(ctx);
    }
  });

  it("cancel_purchase_order_full con deleteCatalog no borra una variante reutilizada por otro pedido PENDING", async () => {
    const ctx = await setupTestData();
    try {
      const { data: ownProduct } = await supabase
        .from("products")
        .insert({
          name: `PO-RPC-Shared-Prod-${ctx.uniqueSuffix}`,
          slug: `po-rpc-shared-${ctx.uniqueSuffix}`,
          category_id: ctx.categoryId,
        })
        .select()
        .single();

      const { data: sharedVariant } = await supabase
        .from("product_variants")
        .insert({
          product_id: ownProduct.id,
          sku: `PO-RPC-SHARED-SKU-${ctx.uniqueSuffix}`,
          price: 100,
          cost_price_bs: 50,
        })
        .select()
        .single();

      const { data: firstOrder } = await supabase.rpc("create_purchase_order_full", {
        p_collection_id: ctx.collectionId,
        p_supplier: "Shared Supplier 1",
        p_order_date: ORDER_DATE,
        p_exchange_rate: 8.5,
        p_shipping_eur: 0,
        p_notes: null,
        p_items: [{ variant_id: sharedVariant.id, quantity_ordered: 3, cost_eur: 5 }],
        p_payments: null,
      });
      const orderId = firstOrder.order_id;

      await supabase
        .from("products")
        .update({ created_via_purchase_order_id: orderId })
        .eq("id", ownProduct.id);
      await supabase
        .from("product_variants")
        .update({ created_via_purchase_order_id: orderId })
        .eq("id", sharedVariant.id);

      // Un segundo pedido PENDING reutiliza la misma variante.
      const { data: secondOrder } = await supabase.rpc("create_purchase_order_full", {
        p_collection_id: ctx.collectionId,
        p_supplier: "Shared Supplier 2",
        p_order_date: ORDER_DATE,
        p_exchange_rate: 8.5,
        p_shipping_eur: 0,
        p_notes: null,
        p_items: [{ variant_id: sharedVariant.id, quantity_ordered: 2, cost_eur: 5 }],
        p_payments: null,
      });

      const { error: cancelError } = await supabase.rpc("cancel_purchase_order_full", {
        p_order_id: orderId,
        p_delete_catalog: true,
      });
      expect(cancelError).toBeNull();

      // La variante sigue existiendo porque el segundo pedido aún la referencia.
      const { data: variantRow } = await supabase
        .from("product_variants")
        .select("id")
        .eq("id", sharedVariant.id)
        .maybeSingle();
      expect(variantRow).not.toBeNull();

      await supabase
        .from("purchase_order_items")
        .delete()
        .eq("purchase_order_id", secondOrder.order_id);
      await supabase.from("purchase_orders").delete().eq("id", secondOrder.order_id);
      await supabase.from("product_variants").delete().eq("id", sharedVariant.id);
      await supabase.from("products").delete().eq("id", ownProduct.id);
    } finally {
      await cleanupTestData(ctx);
    }
  });
});
