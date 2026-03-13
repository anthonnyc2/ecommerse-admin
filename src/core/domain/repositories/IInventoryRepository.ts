import { Inventory, InventoryMovement, MovementType } from "../entities/Inventory";

export interface IInventoryRepository {
  getStockByVariant(variantId: string): Promise<Inventory | null>;
  getAllStock(): Promise<(Inventory & { variantData: { sku: string, size: string | null, color: string | null } | null, productData: { name: string } | null })[]>;
  updateStock(variantId: string, quantity: number, type: MovementType, referenceId?: string): Promise<Inventory>;
  getMovementsByVariant(variantId: string): Promise<InventoryMovement[]>;
}
