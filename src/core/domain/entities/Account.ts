export type AccountType = "CASH" | "BANK" | "DIGITAL_WALLET" | "GIFT_CARD";
export type CurrencyType = "BOB" | "USD" | "EUR";

export interface Account {
  id: string; // UUID
  name: string; // Ej. BCP, Efectivo, Meru USD
  type: AccountType;
  currency: CurrencyType;
  isDefault: boolean;
  color?: string; // Hexadecimal o clase CSS
  createdAt: string;
  updatedAt: string;
}

export interface CreateAccountInput {
  name: string;
  type: AccountType;
  currency: CurrencyType;
  isDefault?: boolean;
  initialBalance?: number; // Usado solo para el seed inicial
  color?: string;
}
export interface AccountWithBalance extends Account {
  balance: number;
}
