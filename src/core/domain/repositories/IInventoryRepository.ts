import {
  AdjustmentReason,
  Inventory,
  InventoryMovement,
  MovementType,
} from "../entities/Inventory";

export interface IInventoryRepository {
  getStockByVariant(variantId: string): Promise<Inventory | null>;
  getAllStock(): Promise<
    (Inventory & {
      variantData: {
        sku: string;
        size: string | null;
        color: string | null;
      } | null;
      productData: {
        name: string;
        imageUrl?: string | null;
      } | null;
    })[]
  >;
  getPaginatedStock(options: {
    page: number;
    limit: number;
    search?: string;
    stockStatus?: "in-stock" | "out-of-stock";
  }): Promise<{
    stock: (Inventory & {
      variantData: {
        sku: string;
        size: string | null;
        color: string | null;
      } | null;
      productData: {
        name: string;
        imageUrl?: string | null;
      } | null;
    })[];
    total: number;
  }>;
  updateStock(
    variantId: string,
    quantity: number,
    type: MovementType,
    referenceId?: string,
    reason?: AdjustmentReason,
  ): Promise<Inventory>;
  getMovementsByVariant(variantId: string): Promise<InventoryMovement[]>;
  getVariantDetail(
    variantId: string,
  ): Promise<import("../entities/Inventory").VariantDetail | null>;
  getShrinkageValue(
    startDate: string,
    endDate: string,
  ): Promise<{
    totalValue: number;
    totalUnits: number;
  }>;
}
