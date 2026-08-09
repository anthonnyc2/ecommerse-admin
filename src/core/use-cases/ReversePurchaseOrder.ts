import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { PurchaseOrderWithItems } from "../domain/entities/Collection";
import { OrderReversalBlockedError } from "../domain/errors/OrderReversalBlockedError";

export class ReversePurchaseOrder {
  constructor(private collectionRepository: ICollectionRepository) {}

  async execute(orderId: string, reason?: string | null): Promise<PurchaseOrderWithItems> {
    const order = await this.collectionRepository.getPurchaseOrderById(orderId);
    if (!order) {
      throw new Error("Pedido no encontrado.");
    }
    if (order.status !== "RECEIVED" && order.status !== "PARTIAL") {
      throw new Error(`No se puede revertir un pedido en estado ${order.status}.`);
    }

    // Pre-flight check for a fast, itemized error message. This has a
    // TOCTOU race against a concurrent sale, but that's fine: the RPC
    // re-validates the same condition atomically under a row lock — it is
    // the real safety boundary, this is purely a UX nicety.
    const consumedLots = await this.collectionRepository.getConsumedLotsForOrder(orderId);
    if (consumedLots.length > 0) {
      throw new OrderReversalBlockedError(orderId, consumedLots);
    }

    return this.collectionRepository.reversePurchaseOrder(orderId, reason);
  }
}
