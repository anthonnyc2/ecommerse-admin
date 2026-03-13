import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";
import { MovementType } from "../domain/entities/Inventory";

export class UpdateStock {
  constructor(private inventoryRepository: IInventoryRepository) {}

  async execute(variantId: string, quantity: number, type: MovementType, referenceId?: string) {
    if (!variantId) throw new Error("Variant ID is required");
    if (quantity === 0) throw new Error("Quantity must not be zero");

    return this.inventoryRepository.updateStock(variantId, quantity, type, referenceId);
  }
}
