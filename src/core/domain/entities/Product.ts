export interface Product {
  id: string; // UUID
  name: string;
  slug: string;
  description: string | null;
  category: string | null;
  brand: string | null;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductVariant {
  id: string; // UUID
  productId: string; // UUID
  sku: string;
  price: number;
  compareAtPrice: number | null; // If set and > price, the variant is on sale
  color: string | null;
  size: string | null;
  costEur: number;
  shippingEur: number;
  exchangeRate: number;
  costPriceBs: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductImage {
  id: string; // UUID
  productId: string; // UUID
  url: string;
  position: number;
  color: string | null;
  createdAt?: string;
}

// Representación combinada para respuestas de la API o listados en UI
export interface ProductWithDetails extends Product {
  variants: ProductVariant[];
  images: ProductImage[];
}

// Representación pública para el catálogo (sin datos sensibles de costos)
export type PublicProductVariant = Omit<ProductVariant, 'costEur' | 'shippingEur' | 'exchangeRate' | 'costPriceBs'>;

export interface PublicProductWithDetails extends Product {
  variants: PublicProductVariant[];
  images: ProductImage[];
}
