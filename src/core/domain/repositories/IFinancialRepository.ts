import { Account, CreateAccountInput, CurrencyType } from '../entities/Account';
import { FinancialTransaction, CreateTransactionInput, ReferenceType } from '../entities/Transaction';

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
  getTransactionById(id: string): Promise<FinancialTransaction | null>;
  getTransactionByReference(referenceType: ReferenceType, referenceId: string): Promise<FinancialTransaction | null>;
  createTransaction(input: CreateTransactionInput): Promise<FinancialTransaction>;
  updateTransaction(id: string, input: Partial<CreateTransactionInput>): Promise<FinancialTransaction>;
  deleteTransaction(id: string): Promise<void>;
  deleteTransactionByReference(referenceType: string, referenceId: string): Promise<void>;
}
