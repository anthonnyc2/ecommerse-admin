import { Account, CreateAccountInput, CurrencyType } from "../entities/Account";
import {
  FinancialTransaction,
  CreateTransactionInput,
  ReferenceType,
  TransactionType,
} from "../entities/Transaction";

export interface TransactionFilterParams {
  accountId?: string;
  type?: TransactionType;
  startDate?: string;
  endDate?: string;
  search?: string;
  page: number;
  limit: number;
}

export interface PaginatedTransactions {
  data: FinancialTransaction[];
  total: number;
}

export interface AccountBalance {
  accountId: string;
  accountName: string;
  currency: CurrencyType;
  balance: number;
}

export interface IFinancialRepository {
  /** ACCOUNTS */
  getAccounts(): Promise<Account[]>;
  getAccountById(id: string): Promise<Account | null>;
  getDefaultAccount(currency?: CurrencyType): Promise<Account | null>;
  createAccount(input: CreateAccountInput): Promise<Account>;
  deleteAccount(id: string): Promise<void>;

  /** BALANCES */
  getAccountBalances(): Promise<AccountBalance[]>;
  getLatestRunningBalance(accountId: string): Promise<number>;

  /** TRANSACTIONS */
  getTransactions(accountId?: string, limit?: number): Promise<FinancialTransaction[]>;
  getPaginatedTransactions(params: TransactionFilterParams): Promise<PaginatedTransactions>;
  getTransactionById(id: string): Promise<FinancialTransaction | null>;
  getTransactionByReference(
    referenceType: ReferenceType,
    referenceId: string,
  ): Promise<FinancialTransaction | null>;
  getTransactionsByReference(
    referenceType: ReferenceType,
    referenceId: string,
  ): Promise<FinancialTransaction[]>;
  /** Transacciones MANUAL marcadas como relevantes para el Estado de Resultados, en un rango de fechas. */
  getManualPnlTransactions(startDate: string, endDate: string): Promise<FinancialTransaction[]>;
  createTransaction(input: CreateTransactionInput): Promise<FinancialTransaction>;
  updateTransaction(
    id: string,
    input: Partial<CreateTransactionInput>,
  ): Promise<FinancialTransaction>;
  deleteTransaction(id: string): Promise<void>;
  deleteTransactionByReference(referenceType: string, referenceId: string): Promise<void>;

  /** ATOMIC RPC OPERATIONS */
  /** Atomically replaces the OPEX ledger entry for an expense (delete old + insert new). */
  upsertExpenseTransaction(params: {
    expenseId: string;
    accountId: string;
    amount: number;
    currency: string;
    exchangeRate?: number;
    description: string;
    date?: string;
  }): Promise<void>;
  /** Atomically deletes an expense AND its financial ledger entry. */
  deleteExpenseFull(expenseId: string): Promise<void>;
}
