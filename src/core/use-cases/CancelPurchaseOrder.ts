import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";

export class CancelPurchaseOrder {
  constructor(private collectionRepository: ICollectionRepository) {}

  async execute(orderId: string, deleteCatalog = false): Promise<boolean> {
    return this.collectionRepository.cancelPurchaseOrder(orderId, deleteCatalog);
  }
}
