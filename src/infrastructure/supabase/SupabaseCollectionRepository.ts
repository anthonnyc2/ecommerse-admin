import { type SupabaseClient } from "@supabase/supabase-js";
import { ICollectionRepository } from "@/core/domain/repositories/ICollectionRepository";
import { formatToZonedISODate } from "@/lib/utils/date";
import {
  Collection,
  CollectionWithStats,
  CreateCollectionInput,
  UpdateCollectionInput,
  PurchaseOrderWithItems,
  PurchaseOrderItemWithVariant,
  CreatePurchaseOrderInput,
  PurchaseOrderPaymentInput,
  ReceivePurchaseOrderInput,
  CatalogCandidate,
  ConsumedLotInfo,
} from "@/core/domain/entities/Collection";
import { type Json } from "./types";

// ==========================================================
// DB Row Types (snake_case → camelCase)
// ==========================================================

interface DbCollection {
  id: string;
  name: string;
  season: string | null;
  status: "OPEN" | "CLOSED";
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// The collection_roi VIEW uses different column names than the base table
interface DbCollectionRoi {
  collection_id: string; // c.id aliased as collection_id
  collection_name: string; // c.name aliased as collection_name
  season: string | null;
  status: "OPEN" | "CLOSED";
  notes: string | null;
  created_at: string;
  total_invested_bs: number;
  total_recovered_bs: number;
  total_recovered_exact_bs: number;
  total_recovered_estimated_bs: number;
  roi_percent: number;
  attribution_health: Json | null;
  total_shrinkage_bs: number;
}

interface DbPurchaseOrder {
  id: string;
  collection_id: string;
  supplier: string | null;
  order_date: string;
  received_date: string | null;
  shipping_eur: number | null;
  exchange_rate: number;
  status: "PENDING" | "PARTIAL" | "RECEIVED" | "CANCELLED" | "REVERSED";
  notes: string | null;
  reversed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface DbPurchaseOrderItem {
  id: string;
  purchase_order_id: string;
  variant_id: string;
  quantity_ordered: number;
  quantity_received: number;
  cost_eur: number;
  cost_price_bs: number;
  created_at: string;
  // Joined fields from product_variants + products (when fetched with select)
  product_variants?: {
    sku: string;
    color: string | null;
    size: string | null;
    products: { name: string } | null;
  } | null;
}

// ==========================================================
// Mappers
// ==========================================================

function mapCollection(row: DbCollectionRoi): CollectionWithStats {
  return {
    id: row.collection_id,
    name: row.collection_name,
    season: row.season,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    totalInvestedBs: Number(row.total_invested_bs ?? 0),
    totalRecoveredBs: Number(row.total_recovered_bs ?? 0),
    totalRecoveredExactBs: Number(row.total_recovered_exact_bs ?? 0),
    totalRecoveredEstimatedBs: Number(row.total_recovered_estimated_bs ?? 0),
    attributionHealth: row.attribution_health ?? null,
    roiPercent: Number(row.roi_percent ?? 0),
    totalShrinkageBs: Number(row.total_shrinkage_bs ?? 0),
  };
}

function mapPurchaseOrderItem(row: DbPurchaseOrderItem): PurchaseOrderItemWithVariant {
  return {
    id: row.id,
    purchaseOrderId: row.purchase_order_id,
    variantId: row.variant_id,
    quantityOrdered: row.quantity_ordered,
    quantityReceived: row.quantity_received,
    costEur: Number(row.cost_eur),
    costPriceBs: Number(row.cost_price_bs),
    createdAt: row.created_at,
    variantSku: row.product_variants?.sku,
    variantColor: row.product_variants?.color ?? null,
    variantSize: row.product_variants?.size ?? null,
    productName: row.product_variants?.products?.name ?? null,
  };
}

function mapPurchaseOrder(
  order: DbPurchaseOrder,
  items: DbPurchaseOrderItem[],
): PurchaseOrderWithItems {
  return {
    id: order.id,
    collectionId: order.collection_id,
    supplier: order.supplier,
    orderDate: order.order_date,
    receivedDate: order.received_date,
    shippingEur: order.shipping_eur != null ? Number(order.shipping_eur) : null,
    exchangeRate: Number(order.exchange_rate),
    status: order.status,
    notes: order.notes,
    reversedAt: order.reversed_at,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    items: items.map(mapPurchaseOrderItem),
  };
}

function mapPaymentsForRpc(payments?: PurchaseOrderPaymentInput[]) {
  if (!payments || payments.length === 0) return null;
  return payments.map((p) => ({
    account_id: p.accountId,
    amount: p.amount,
    currency: p.currency,
    exchange_rate: p.exchangeRate ?? null,
    description: p.description,
  }));
}

// ==========================================================
// Repository Implementation
// ==========================================================

const ITEMS_SELECT = `
  *,
  product_variants (
    sku,
    color,
    size,
    products ( name )
  )
`;

export class SupabaseCollectionRepository implements ICollectionRepository {
  constructor(private supabase: SupabaseClient) {}

  // ----------------------------------------------------------
  // Collections
  // ----------------------------------------------------------

  async getAll(): Promise<CollectionWithStats[]> {
    const { data, error } = await this.supabase
      .from("collection_roi")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return (data as DbCollectionRoi[]).map(mapCollection);
  }

  async getById(id: string): Promise<CollectionWithStats | null> {
    const { data, error } = await this.supabase
      .from("collection_roi")
      .select("*")
      .eq("collection_id", id)
      .maybeSingle();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw new Error(error.message);
    }

    const collection = mapCollection(data as DbCollectionRoi);

    // Enrich with orders
    const orders = await this.getPurchaseOrdersByCollection(id);
    collection.orders = orders;

    return collection;
  }

  async create(data: CreateCollectionInput): Promise<Collection> {
    const { data: row, error } = await this.supabase
      .from("collections")
      .insert({
        name: data.name,
        season: data.season ?? null,
        notes: data.notes ?? null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    const r = row as DbCollection;
    return {
      id: r.id,
      name: r.name,
      season: r.season,
      status: r.status,
      notes: r.notes,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  async update(id: string, data: UpdateCollectionInput): Promise<Collection> {
    const { data: row, error } = await this.supabase
      .from("collections")
      .update({
        ...(data.name !== undefined && { name: data.name }),
        ...(data.season !== undefined && { season: data.season }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.notes !== undefined && { notes: data.notes }),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    const r = row as DbCollection;
    return {
      id: r.id,
      name: r.name,
      season: r.season,
      status: r.status,
      notes: r.notes,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  async delete(id: string): Promise<boolean> {
    const { error } = await this.supabase.from("collections").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return true;
  }

  // ----------------------------------------------------------
  // Purchase Orders
  // ----------------------------------------------------------

  async getPurchaseOrdersByCollection(collectionId: string): Promise<PurchaseOrderWithItems[]> {
    const { data: orders, error: ordersError } = await this.supabase
      .from("purchase_orders")
      .select("*")
      .eq("collection_id", collectionId)
      .order("order_date", { ascending: false });

    if (ordersError) throw new Error(ordersError.message);
    if (!orders || orders.length === 0) return [];

    const orderIds = (orders as DbPurchaseOrder[]).map((o) => o.id);

    const { data: items, error: itemsError } = await this.supabase
      .from("purchase_order_items")
      .select(ITEMS_SELECT)
      .in("purchase_order_id", orderIds);

    if (itemsError) throw new Error(itemsError.message);

    const itemsByOrder = new Map<string, DbPurchaseOrderItem[]>();
    for (const item of (items ?? []) as DbPurchaseOrderItem[]) {
      const list = itemsByOrder.get(item.purchase_order_id) ?? [];
      list.push(item);
      itemsByOrder.set(item.purchase_order_id, list);
    }

    return (orders as DbPurchaseOrder[]).map((o) =>
      mapPurchaseOrder(o, itemsByOrder.get(o.id) ?? []),
    );
  }

  async getPurchaseOrderById(orderId: string): Promise<PurchaseOrderWithItems | null> {
    const { data: order, error } = await this.supabase
      .from("purchase_orders")
      .select("*")
      .eq("id", orderId)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw new Error(error.message);
    }

    const { data: items, error: itemsError } = await this.supabase
      .from("purchase_order_items")
      .select(ITEMS_SELECT)
      .eq("purchase_order_id", orderId);

    if (itemsError) throw new Error(itemsError.message);

    return mapPurchaseOrder(order as DbPurchaseOrder, (items ?? []) as DbPurchaseOrderItem[]);
  }

  async createPurchaseOrderFull(
    data: CreatePurchaseOrderInput & { payments?: PurchaseOrderPaymentInput[] },
  ): Promise<PurchaseOrderWithItems> {
    const { data: rpcResult, error } = await this.supabase.rpc("create_purchase_order_full", {
      p_collection_id: data.collectionId,
      p_supplier: data.supplier ?? null,
      p_order_date: data.orderDate,
      p_exchange_rate: data.exchangeRate,
      p_shipping_eur: data.shippingEur ?? null,
      p_notes: data.notes ?? null,
      p_items: data.items.map((item) => ({
        variant_id: item.variantId,
        quantity_ordered: item.quantityOrdered,
        cost_eur: item.costEur,
      })),
      p_payments: mapPaymentsForRpc(data.payments),
    });

    if (error) throw new Error(error.message);

    const orderId = (rpcResult as { order_id: string }).order_id;
    const result = await this.getPurchaseOrderById(orderId);
    if (!result) throw new Error("Pedido creado pero no se pudo recuperar.");
    return result;
  }

  async receivePurchaseOrder(
    orderId: string,
    data: ReceivePurchaseOrderInput,
  ): Promise<PurchaseOrderWithItems> {
    // 1. Update each item's quantity_received
    for (const receivedItem of data.receivedItems) {
      const { error } = await this.supabase
        .from("purchase_order_items")
        .update({ quantity_received: receivedItem.quantityReceived })
        .eq("id", receivedItem.itemId);

      if (error)
        throw new Error(`Error al actualizar item ${receivedItem.itemId}: ${error.message}`);
    }

    // 2. Determine new status: PARTIAL if any item received < ordered, else RECEIVED
    const { data: items, error: itemsError } = await this.supabase
      .from("purchase_order_items")
      .select("quantity_ordered, quantity_received")
      .eq("purchase_order_id", orderId);

    if (itemsError) throw new Error(itemsError.message);

    const allItems = items as { quantity_ordered: number; quantity_received: number }[];
    const isPartial = allItems.some((i) => i.quantity_received < i.quantity_ordered);
    const newStatus = isPartial ? "PARTIAL" : "RECEIVED";

    // 3. Update the order: set status + shipping + exchange_rate + received_date
    //    The DB trigger will fire here and update inventory + cost_price_bs
    const { error: updateError } = await this.supabase
      .from("purchase_orders")
      .update({
        status: newStatus,
        shipping_eur: data.shippingEur,
        ...(data.exchangeRate !== undefined && { exchange_rate: data.exchangeRate }),
        received_date: formatToZonedISODate(new Date()),
      })
      .eq("id", orderId);

    if (updateError) throw new Error(updateError.message);

    const result = await this.getPurchaseOrderById(orderId);
    if (!result) throw new Error("No se pudo recuperar el pedido tras marcarlo como recibido.");
    return result;
  }

  async cancelPurchaseOrder(orderId: string, deleteCatalog = false): Promise<boolean> {
    const { error } = await this.supabase.rpc("cancel_purchase_order_full", {
      p_order_id: orderId,
      p_delete_catalog: deleteCatalog,
    });

    if (error) throw new Error(error.message);
    return true;
  }

  async getCatalogCandidatesForOrder(orderId: string): Promise<CatalogCandidate[]> {
    const { data, error } = await this.supabase.rpc("get_purchase_order_catalog_candidates", {
      p_order_id: orderId,
    });

    if (error) throw new Error(error.message);

    return (
      (data ?? []) as {
        variant_id: string;
        variant_sku: string;
        product_id: string;
        product_name: string;
      }[]
    ).map((row) => ({
      variantId: row.variant_id,
      variantSku: row.variant_sku,
      productId: row.product_id,
      productName: row.product_name,
    }));
  }

  async deletePurchaseOrder(orderId: string): Promise<boolean> {
    // 0. Clean up inventory_lot_allocations and inventory_lots that point at
    //    the order's items. The new schema's RESTRICT FKs from
    //    inventory_lots.purchase_order_item_id and
    //    inventory_lot_allocations.inventory_movement_id prevent the item
    //    delete below from succeeding otherwise.
    const { data: items } = await this.supabase
      .from("purchase_order_items")
      .select("id")
      .eq("purchase_order_id", orderId);
    const itemIds = (items ?? []).map((r) => r.id);
    if (itemIds.length > 0) {
      const { data: lots } = await this.supabase
        .from("inventory_lots")
        .select("id")
        .in("purchase_order_item_id", itemIds);
      const lotIds = (lots ?? []).map((l) => l.id);
      if (lotIds.length > 0) {
        await this.supabase
          .from("inventory_lot_allocations")
          .delete()
          .in("inventory_lot_id", lotIds);
        await this.supabase.from("inventory_lots").delete().in("id", lotIds);
      }
    }

    // 1. Borrar los items primero (por integridad referencial si no hay cascada)
    const { error: itemsError } = await this.supabase
      .from("purchase_order_items")
      .delete()
      .eq("purchase_order_id", orderId);

    if (itemsError)
      throw new Error("Error al eliminar los productos del pedido: " + itemsError.message);

    // 2. Borrar la cabecera del pedido
    const { error: orderError } = await this.supabase
      .from("purchase_orders")
      .delete()
      .eq("id", orderId);

    if (orderError) throw new Error("Error al eliminar el pedido: " + orderError.message);

    return true;
  }

  async updatePurchaseOrderFull(
    orderId: string,
    data: CreatePurchaseOrderInput & { payments?: PurchaseOrderPaymentInput[] },
  ): Promise<PurchaseOrderWithItems> {
    const { error } = await this.supabase.rpc("update_purchase_order_full", {
      p_order_id: orderId,
      p_collection_id: data.collectionId,
      p_supplier: data.supplier ?? null,
      p_order_date: data.orderDate,
      p_exchange_rate: data.exchangeRate,
      p_shipping_eur: data.shippingEur ?? null,
      p_notes: data.notes ?? null,
      p_items: data.items.map((item) => ({
        variant_id: item.variantId,
        quantity_ordered: item.quantityOrdered,
        cost_eur: item.costEur,
      })),
      p_payments: mapPaymentsForRpc(data.payments),
    });

    if (error) throw new Error(error.message);

    const result = await this.getPurchaseOrderById(orderId);
    if (!result) throw new Error("Pedido actualizado pero no se pudo recuperar.");
    return result;
  }

  async getConsumedLotsForOrder(orderId: string): Promise<ConsumedLotInfo[]> {
    const { data, error } = await this.supabase.rpc("get_purchase_order_consumed_lots", {
      p_order_id: orderId,
    });

    if (error) throw new Error(error.message);

    return (
      (data ?? []) as {
        purchase_order_item_id: string;
        variant_id: string;
        variant_sku: string;
        lot_id: string;
        initial_quantity: number;
        remaining_quantity: number;
        consumed_quantity: number;
      }[]
    ).map((row) => ({
      purchaseOrderItemId: row.purchase_order_item_id,
      variantId: row.variant_id,
      variantSku: row.variant_sku,
      lotId: row.lot_id,
      initialQuantity: row.initial_quantity,
      remainingQuantity: row.remaining_quantity,
      consumedQuantity: row.consumed_quantity,
    }));
  }

  async reversePurchaseOrder(
    orderId: string,
    reason?: string | null,
  ): Promise<PurchaseOrderWithItems> {
    const { error } = await this.supabase.rpc("reverse_purchase_order_full", {
      p_order_id: orderId,
      p_reason: reason ?? null,
    });

    if (error) throw new Error(error.message);

    const result = await this.getPurchaseOrderById(orderId);
    if (!result) throw new Error("Pedido revertido pero no se pudo recuperar.");
    return result;
  }
}
