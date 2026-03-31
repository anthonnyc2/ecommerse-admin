export interface Customer {
  id: string; // UUID
  name: string;
  email?: string | null;
  phone: string;
  note?: string | null; // Internal personal note (e.g., referrals, preferences)
  createdAt?: string;
}

import { PaymentMethod } from "@/lib/sales-constants";
import { CurrencyType } from "./Account";

export interface Payment {
  id: string;
  saleId: string;
  amount: number;
  currency?: CurrencyType;
  method: PaymentMethod;
  date: string;
  note?: string;
}

export interface SaleItem {
  id: string; // UUID
  saleId: string; // UUID
  variantId: string; // UUID
  quantity: number;
  price: number;
  costPrice: number;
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
  paymentStatus: "PAID" | "PARTIAL" | "PENDING";
  amountPaid: number;
  currency?: CurrencyType;
  note?: string | null;
  createdAt?: string;
  items: SaleItem[];
  payments?: Payment[];
}

export interface SaleWithDetails extends Sale {
  customer?: Customer | null;
}
