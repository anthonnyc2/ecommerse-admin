export interface DbProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string | null;
  category_id: string | null;
  brand: string | null;
  active: boolean;
  created_via_purchase_order_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbCategory {
  id: string;
  name: string;
  slug: string;
  code: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbColor {
  id: string;
  name: string;
  hex_code: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbVariant {
  id: string;
  product_id: string;
  sku: string;
  price: number;
  compare_at_price: number | null;
  color: string | null;
  color_id: string | null;
  size: string | null;
  cost_eur: number;
  shipping_eur: number;
  exchange_rate: number;
  cost_price_bs: number;
  created_via_purchase_order_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbImage {
  id: string;
  product_id: string;
  url: string;
  position: number;
  color: string | null;
  color_id: string | null;
  created_at: string;
}

export interface DbInventory {
  variant_id: string;
  stock: number;
  updated_at: string;
}

export type InventoryAdjustmentReason = "LOSS" | "DAMAGE" | "THEFT" | "CORRECTION";

export interface DbMovement {
  id: string;
  variant_id: string;
  type: string;
  quantity: number;
  reference_id: string | null;
  created_at: string;
  adjustment_reason: InventoryAdjustmentReason | null;
}

export interface DbCustomer {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  note: string | null;
  created_at: string;
}

export interface DbSaleItem {
  id: string;
  sale_id: string;
  variant_id: string;
  quantity: number;
  price: number;
  cost_price: number;
  created_at: string;
}

export interface DbSale {
  id: string;
  customer_id: string | null;
  total: number;
  discount: number;
  shipping: number;
  status: string;
  tags: string[];
  payment_method: string;
  payment_status: "PAID" | "PARTIAL" | "PENDING";
  amount_paid: number;
  note: string | null;
  created_at: string;
}

export interface DbPayment {
  id: string;
  sale_id: string;
  amount: number;
  method: string;
  date: string;
  note: string | null;
}

// ── FIFO lot ledger ───────────────────────────────────────────────────────────

export type InventoryLotOrigin = "ORDER" | "ADJUSTMENT" | "LEGACY";
export type InventoryLotAllocationType = "SALE" | "ADJUSTMENT";
export type InventoryLotAllocationMethod = "LIVE_FIFO" | "BACKFILL_FIFO" | "ADJUSTMENT_FIFO";

export interface DbInventoryLot {
  id: string;
  variant_id: string;
  source_movement_id: string;
  purchase_order_item_id: string | null;
  origin_type: InventoryLotOrigin;
  initial_quantity: number;
  remaining_quantity: number;
  unit_cost_bs: number;
  received_at: string;
  created_at: string;
}

export interface DbInventoryLotAllocation {
  id: string;
  inventory_lot_id: string;
  inventory_movement_id: string | null;
  sale_item_id: string | null;
  quantity: number;
  allocation_type: InventoryLotAllocationType;
  allocation_method: InventoryLotAllocationMethod;
  reversed_at: string | null;
  created_at: string;
}

export interface DbCollectionRoi {
  collection_id: string;
  collection_name: string;
  season: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  total_invested_bs: number;
  total_recovered_bs: number;
  total_recovered_exact_bs: number;
  total_recovered_estimated_bs: number;
  roi_percent: number;
  attribution_health: Json;
}

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

// Joined Types for queries

export interface DbVariantWithInventory extends DbVariant {
  // Supabase can return inventory as an array (1-to-many select) or a plain object (1-to-1 PK join)
  inventory?: DbInventory[] | DbInventory | null;
}

export interface DbProductWithRelations extends DbProduct {
  product_variants: DbVariantWithInventory[];
  product_images: DbImage[];
  categories?: { code: string | null } | null;
}

export interface DbVariantWithProduct extends DbVariant {
  products: DbProduct;
}

export interface DbInventoryWithRelations extends DbInventory {
  product_variants:
    | (DbVariant & {
        products: DbProduct & {
          product_images: DbImage[];
        };
      })
    | null;
}

export interface DbShrinkageMovement {
  inventory_lot_allocations: {
    quantity: number;
    inventory_lots: { unit_cost_bs: number } | null;
  }[];
}

export interface DbSaleWithRelations extends DbSale {
  customers: DbCustomer | null;
  sale_items: DbSaleItem[];
}

// ── Bot Analytics ─────────────────────────────────────────────────────────────

export interface DbBotEvent {
  id: string;
  session_id: string;
  remote_jid: string;
  event_type:
    | "checkout_started"
    | "human_requested"
    | "product_queried"
    | "recommendation_shown"
    | "ad_interaction";
  metadata: Record<string, string | number | boolean | null>;
  created_at: string;
}
