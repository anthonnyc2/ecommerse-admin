import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { OrderDeletionForbiddenError } from "../domain/errors/OrderDeletionForbiddenError";

export class DeletePurchaseOrder {
  constructor(private collectionRepository: ICollectionRepository) {}

  async execute(orderId: string): Promise<boolean> {
    const order = await this.collectionRepository.getPurchaseOrderById(orderId);
    if (!order) return false;
    if (order.status === "RECEIVED" || order.status === "PARTIAL") {
      throw new OrderDeletionForbiddenError(orderId, order.status);
    }
    return this.collectionRepository.deletePurchaseOrder(orderId);
  }
}
