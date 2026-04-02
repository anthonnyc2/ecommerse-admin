import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";

export class DeletePurchaseOrder {
  constructor(private collectionRepository: ICollectionRepository) {}

  async execute(orderId: string): Promise<boolean> {
    return await this.collectionRepository.deletePurchaseOrder(orderId);
  }
}
