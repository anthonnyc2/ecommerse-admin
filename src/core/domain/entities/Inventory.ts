export interface Inventory {
  variantId: string;
  stock: number;
  updatedAt?: string;
}

export type MovementType = 'SALE' | 'RESTOCK' | 'ADJUSTMENT' | 'RETURN';

export interface InventoryMovement {
  id: string;
  variantId: string;
  type: MovementType;
  quantity: number;
  referenceId?: string;
  createdAt?: string;
}
