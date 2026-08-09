import {
  Collection,
  CollectionWithStats,
  CreateCollectionInput,
  UpdateCollectionInput,
  PurchaseOrderWithItems,
  CreatePurchaseOrderInput,
  PurchaseOrderPaymentInput,
  ReceivePurchaseOrderInput,
  CatalogCandidate,
} from "../entities/Collection";

export interface ICollectionRepository {
  // --- Collections ---
  getAll(): Promise<CollectionWithStats[]>;
  getById(id: string): Promise<CollectionWithStats | null>;
  create(data: CreateCollectionInput): Promise<Collection>;
  update(id: string, data: UpdateCollectionInput): Promise<Collection>;
  delete(id: string): Promise<boolean>;

  // --- Purchase Orders ---
  getPurchaseOrdersByCollection(collectionId: string): Promise<PurchaseOrderWithItems[]>;
  getPurchaseOrderById(orderId: string): Promise<PurchaseOrderWithItems | null>;

  /**
   * Crea una orden de compra (status inicial PENDING), sus líneas y, si se
   * pasan pagos, sus transacciones financieras, en una sola transacción
   * de BD (RPC create_purchase_order_full). Si algo falla, no queda nada a medias.
   */
  createPurchaseOrderFull(
    data: CreatePurchaseOrderInput & { payments?: PurchaseOrderPaymentInput[] },
  ): Promise<PurchaseOrderWithItems>;

  /**
   * Marca la orden como RECEIVED o PARTIAL.
   * El trigger de BD incrementa el stock automáticamente.
   */
  receivePurchaseOrder(
    orderId: string,
    data: ReceivePurchaseOrderInput,
  ): Promise<PurchaseOrderWithItems>;

  /**
   * Cancela una orden PENDING. No afecta inventario.
   * Si `deleteCatalog` es true, además elimina (en la misma transacción) los
   * products/product_variants creados exclusivamente por este pedido y no
   * referenciados por ningún otro pedido.
   */
  cancelPurchaseOrder(orderId: string, deleteCatalog?: boolean): Promise<boolean>;

  /**
   * Products/variants que serían eliminados si se cancela este pedido PENDING
   * con `deleteCatalog = true`. Uso: previsualización en la UI antes de confirmar.
   */
  getCatalogCandidatesForOrder(orderId: string): Promise<CatalogCandidate[]>;

  /**
   * Elimina físicamente una orden de compra y sus items.
   * Uso exclusivo para rollback o limpiezas de sistema.
   */
  deletePurchaseOrder(orderId: string): Promise<boolean>;

  /**
   * Actualiza una orden PENDING, sus líneas y, si se pasan pagos, reemplaza
   * sus transacciones financieras, en una sola transacción de BD
   * (RPC update_purchase_order_full). Omitir `payments` deja las transacciones
   * existentes intactas.
   */
  updatePurchaseOrderFull(
    orderId: string,
    data: CreatePurchaseOrderInput & { payments?: PurchaseOrderPaymentInput[] },
  ): Promise<PurchaseOrderWithItems>;
}
