// ==========================================================
// ENTIDADES DE DOMINIO: Colecciones y Lotes de Compra
// ==========================================================

export type CollectionStatus = "OPEN" | "CLOSED";
export type PurchaseOrderStatus = "PENDING" | "PARTIAL" | "RECEIVED" | "CANCELLED" | "REVERSED";

// Una temporada / grupo de compras
export interface Collection {
  id: string;
  name: string;
  season?: string | null; // Ej: "2026-VERANO"
  status: CollectionStatus;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

// Orden de compra asociada a una colección
export interface PurchaseOrder {
  id: string;
  collectionId: string;
  supplier?: string | null;
  orderDate: string; // ISO date string
  receivedDate?: string | null;
  shippingEur?: number | null; // Costo de envío real (puede ser null hasta recibir)
  exchangeRate: number;
  status: PurchaseOrderStatus;
  notes?: string | null;
  reversedAt?: string | null; // Seteado cuando status pasa a REVERSED
  createdAt?: string;
  updatedAt?: string;
}

// Línea de producto dentro de una orden de compra
export interface PurchaseOrderItem {
  id: string;
  purchaseOrderId: string;
  variantId: string;
  quantityOrdered: number;
  quantityReceived: number;
  costEur: number; // Costo unitario neto en EUR
  costPriceBs: number; // Costo final en Bs (calculado al recibir: incluye envío)
  createdAt?: string;
}

// ==========================================================
// TIPOS ENRIQUECIDOS (para la UI)
// ==========================================================

// PurchaseOrder con sus líneas y datos de variante para mostrar en UI
export interface PurchaseOrderWithItems extends PurchaseOrder {
  items: PurchaseOrderItemWithVariant[];
}

export interface PurchaseOrderItemWithVariant extends PurchaseOrderItem {
  variantSku?: string;
  variantColor?: string | null;
  variantSize?: string | null;
  productName?: string | null;
}

// Colección con sus órdenes y estadísticas de ROI
export interface CollectionWithStats extends Collection {
  orders?: PurchaseOrderWithItems[];
  totalInvestedBs: number; // Suma de cost_price_bs * quantity_received de todos los items
  totalRecoveredBs: number; // Suma de ventas de variantes de esta colección
  totalRecoveredExactBs?: number;
  totalRecoveredEstimatedBs?: number;
  attributionHealth?: unknown;
  roiPercent: number; // (totalRecoveredBs / totalInvestedBs) * 100
  totalShrinkageBs: number; // Valor de merma (LOSS/DAMAGE/THEFT) de lotes atribuidos a esta colección
}

// ==========================================================
// TIPOS DE INPUT (para crear/actualizar)
// ==========================================================

export type CreateCollectionInput = Pick<Collection, "name"> &
  Partial<Pick<Collection, "season" | "notes">>;
export type UpdateCollectionInput = Partial<
  Pick<Collection, "name" | "season" | "status" | "notes">
>;

export interface CreatePurchaseOrderInput {
  collectionId: string;
  supplier?: string | null;
  orderDate: string;
  shippingEur?: number | null;
  exchangeRate: number;
  notes?: string | null;
  items: CreatePurchaseOrderItemInput[];
}

export interface CreatePurchaseOrderItemInput {
  variantId: string;
  quantityOrdered: number;
  costEur: number;
}

// Al recibir la orden, se confirma cuántas unidades llegaron realmente
export interface ReceivePurchaseOrderInput {
  shippingEur: number; // Costo de envío real (obligatorio al recibir)
  exchangeRate?: number; // Por si cambió la tasa al momento de recibir
  receivedItems: {
    itemId: string;
    quantityReceived: number;
  }[];
}

// Pago asociado a la creación/edición atómica de un pedido (RPC create_purchase_order_full / update_purchase_order_full)
export interface PurchaseOrderPaymentInput {
  accountId: string;
  amount: number;
  currency: string;
  exchangeRate?: number | null;
  description: string;
}

// Producto/variante que sería eliminado si se cancela un pedido PENDING con `deleteCatalog = true`
export interface CatalogCandidate {
  variantId: string;
  variantSku: string;
  productId: string;
  productName: string;
}

// Lote FIFO de este pedido que ya fue parcial o totalmente consumido (vendido
// o ajustado). Si existe al menos uno, la reversión de un pedido RECEIVED/PARTIAL
// debe bloquearse por completo.
export interface ConsumedLotInfo {
  purchaseOrderItemId: string;
  variantId: string;
  variantSku: string;
  lotId: string;
  initialQuantity: number;
  remainingQuantity: number;
  consumedQuantity: number;
}
