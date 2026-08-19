import { CurrencyType } from "./Account";

export type TransactionType = "INCOME" | "EXPENSE";
export type ReferenceType =
  "SALE" | "OPEX" | "PURCHASE_ORDER" | "MANUAL" | "TRANSFER" | "INITIAL_BALANCE";

export interface FinancialTransaction {
  id: string; // UUID
  accountId: string; // UUID
  type: TransactionType;
  amount: number;
  runningBalance: number;
  currency: CurrencyType;
  referenceType: ReferenceType;
  referenceId?: string | null; // UUID opcional
  exchangeRate?: number | null;
  description?: string | null;
  createdAt: string;
  affectsPnl: boolean;
}

export interface CreateTransactionInput {
  accountId: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyType;
  referenceType: ReferenceType;
  referenceId?: string | null;
  exchangeRate?: number | null;
  description?: string | null;
  createdAt?: string;
  affectsPnl?: boolean;
}
