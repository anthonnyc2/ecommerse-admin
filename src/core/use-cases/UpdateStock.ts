import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";
import { AdjustmentReason, MovementType } from "../domain/entities/Inventory";

export class UpdateStock {
  constructor(private inventoryRepository: IInventoryRepository) {}

  async execute(
    variantId: string,
    quantity: number,
    type: MovementType,
    referenceId?: string,
    reason?: AdjustmentReason,
  ) {
    if (!variantId) throw new Error("Variant ID is required");
    if (quantity === 0) throw new Error("Quantity must not be zero");
    if (type === "ADJUSTMENT" && quantity < 0 && !reason) {
      throw new Error("Adjustment reason is required for stock reductions");
    }

    return this.inventoryRepository.updateStock(variantId, quantity, type, referenceId, reason);
  }
}
