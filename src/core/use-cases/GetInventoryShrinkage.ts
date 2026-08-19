import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";

export interface InventoryShrinkage {
  totalValue: number;
  totalUnits: number;
}

/**
 * Values confirmed inventory losses (LOSS/DAMAGE/THEFT adjustments) for a date
 * range at their historical lot cost. Excludes CORRECTION adjustments, which
 * are data-entry fixes, not real losses.
 */
export class GetInventoryShrinkage {
  constructor(private inventoryRepository: IInventoryRepository) {}

  async execute(startDate: string, endDate: string): Promise<InventoryShrinkage> {
    return this.inventoryRepository.getShrinkageValue(startDate, endDate);
  }
}
