import {
  Collection,
  CollectionWithStats,
  CreateCollectionInput,
  UpdateCollectionInput,
  PurchaseOrderWithItems,
  CreatePurchaseOrderInput,
  ReceivePurchaseOrderInput,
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
   * Crea una orden de compra con sus líneas de productos.
   * El status inicial es PENDING.
   */
  createPurchaseOrder(data: CreatePurchaseOrderInput): Promise<PurchaseOrderWithItems>;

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
   */
  cancelPurchaseOrder(orderId: string): Promise<boolean>;

  /**
   * Elimina físicamente una orden de compra y sus items.
   * Uso exclusivo para rollback o limpiezas de sistema.
   */
  deletePurchaseOrder(orderId: string): Promise<boolean>;

  /**
   * Actualiza una orden PENDING y sus líneas.
   */
  updatePurchaseOrder(
    orderId: string,
    data: CreatePurchaseOrderInput,
  ): Promise<PurchaseOrderWithItems>;
}
