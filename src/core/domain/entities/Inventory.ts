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

export interface VariantDetail extends Inventory {
  variantData: {
    id: string;
    sku: string;
    size: string | null;
    color: string | null;
    price: number;
    compareAtPrice: number | null;
  };
  productData: {
    id: string;
    name: string;
    category: string | null;
    slug: string;
    imageUrl?: string | null;
  };
  movements: InventoryMovement[];
}
