export interface Customer {
  id: string; // UUID
  name: string;
  email?: string | null;
  phone?: string | null;
  note?: string | null; // Internal personal note (e.g., referrals, preferences)
  createdAt?: string;
}

export interface SaleItem {
  id: string; // UUID
  saleId: string; // UUID
  variantId: string; // UUID
  quantity: number;
  price: number;
  createdAt?: string;
}

export interface Sale {
  id: string; // UUID
  customerId?: string | null;
  total: number;
  discount?: number;
  shipping?: number;
  status?: string; // 'COMPLETED' | 'CANCELLED'
  tags: string[];
  paymentMethod: string;
  note?: string | null;
  createdAt?: string;
}

export interface SaleWithDetails extends Sale {
  items: SaleItem[];
  customer?: Customer | null;
}
