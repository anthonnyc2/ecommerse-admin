import { SupabaseClient } from "@supabase/supabase-js";
import {
  IFinancialRepository,
  AccountBalance,
  TransactionFilterParams,
  PaginatedTransactions,
} from "@/core/domain/repositories/IFinancialRepository";
import {
  Account,
  CreateAccountInput,
  CurrencyType,
  AccountType,
} from "@/core/domain/entities/Account";
import {
  FinancialTransaction,
  CreateTransactionInput,
  TransactionType,
  ReferenceType,
} from "@/core/domain/entities/Transaction";

export class SupabaseFinancialRepository implements IFinancialRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async getAccounts(): Promise<Account[]> {
    const { data, error } = await this.supabase
      .from("financial_accounts")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw new Error(error.message);

    return data.map(this.mapToAccount);
  }

  async getAccountById(id: string): Promise<Account | null> {
    const { data, error } = await this.supabase
      .from("financial_accounts")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null; // No existe
      throw new Error(error.message);
    }
    return this.mapToAccount(data);
  }

  async getDefaultAccount(currency?: CurrencyType): Promise<Account | null> {
    let query = this.supabase.from("financial_accounts").select("*").eq("is_default", true);

    if (currency) {
      query = query.eq("currency", currency);
    }

    const { data, error } = await query.maybeSingle();

    if (error) throw new Error(error.message);

    // Si no hay default marcado, devolvemos el primero que exista como fallback
    if (!data) {
      const { data: first } = await this.supabase
        .from("financial_accounts")
        .select("*")
        .limit(1)
        .maybeSingle();

      return first ? this.mapToAccount(first) : null;
    }

    return this.mapToAccount(data);
  }

  async createAccount(input: CreateAccountInput): Promise<Account> {
    const { data: accountData, error: accountError } = await this.supabase
      .from("financial_accounts")
      .insert({
        name: input.name,
        type: input.type,
        currency: input.currency,
        is_default: input.isDefault || false,
        color: input.color || null,
      })
      .select()
      .single();

    if (accountError) throw new Error(accountError.message);

    // Si tiene balance inicial, creamos la primera transacción automáticamente
    if (input.initialBalance !== undefined && input.initialBalance > 0) {
      await this.createTransaction({
        accountId: accountData.id,
        type: "INCOME",
        amount: input.initialBalance,
        currency: input.currency,
        referenceType: "INITIAL_BALANCE",
        description: "Saldo inicial de apertura",
      });
    }

    return this.mapToAccount(accountData);
  }

  async getAccountBalances(): Promise<AccountBalance[]> {
    // Usamos el RPC que creamos en la migración SQL para totalizar de forma segura
    const { data, error } = await this.supabase.rpc("get_account_balances");

    if (error) throw new Error(error.message);

    return data.map(
      (b: { account_id: string; account_name: string; currency: string; balance: number }) => ({
        accountId: b.account_id,
        accountName: b.account_name,
        currency: b.currency as CurrencyType,
        balance: Number(b.balance),
      }),
    );
  }

  async getLatestRunningBalance(accountId: string): Promise<number> {
    const { data, error } = await this.supabase
      .from("financial_transactions")
      .select("running_balance")
      .eq("account_id", accountId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (error) throw new Error(error.message);

    if (!data || data.length === 0) return 0;

    return Number(data[0].running_balance);
  }

  async getTransactions(accountId?: string, limit: number = 50): Promise<FinancialTransaction[]> {
    let query = this.supabase
      .from("financial_transactions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (accountId) {
      query = query.eq("account_id", accountId);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return data.map(this.mapToTransaction);
  }

  async getPaginatedTransactions(params: TransactionFilterParams): Promise<PaginatedTransactions> {
    const { accountId, type, startDate, endDate, search, page, limit } = params;
    const from = (page - 1) * limit;
    const to = page * limit - 1;

    let query = this.supabase
      .from("financial_transactions")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (accountId && accountId !== "all") {
      query = query.eq("account_id", accountId);
    }

    if (type) {
      query = query.eq("type", type);
    }

    if (startDate) {
      const start = startDate.length === 10 ? `${startDate}T00:00:00-04:00` : startDate;
      query = query.gte("created_at", start);
    }

    if (endDate) {
      // Append time to include the entire end day, in the business timezone (-04:00)
      const end = endDate.length === 10 ? `${endDate}T23:59:59.999-04:00` : endDate;
      query = query.lte("created_at", end);
    }

    if (search) {
      query = query.ilike("description", `%${search}%`);
    }

    const { data, error, count } = await query;

    if (error) throw new Error(error.message);

    return {
      data: (data || []).map(this.mapToTransaction),
      total: count || 0,
    };
  }

  async createTransaction(input: CreateTransactionInput): Promise<FinancialTransaction> {
    if (input.amount < 0) throw new Error("Transactions amount must be positive");

    // 1. Obtener balance más reciente para calcular el running balance
    const currentBalance = await this.getLatestRunningBalance(input.accountId);

    // * VALIDACIÓN ESTRICTA: Evita cuentas en negativo.
    if (input.type === "EXPENSE" && currentBalance < input.amount) {
      throw new Error(
        `Fondos insuficientes: Estás intentando registrar una salida de ${input.amount} pero el saldo disponible es de solo ${currentBalance}.`,
      );
    }

    const newRunningBalance =
      input.type === "INCOME" ? currentBalance + input.amount : currentBalance - input.amount;

    // 2. Insertar nueva transacción
    const { data, error } = await this.supabase
      .from("financial_transactions")
      .insert({
        account_id: input.accountId,
        type: input.type,
        amount: input.amount,
        running_balance: newRunningBalance,
        currency: input.currency,
        reference_type: input.referenceType,
        reference_id: input.referenceId || null,
        exchange_rate: input.exchangeRate || null,
        description: input.description || null,
        affects_pnl: input.affectsPnl ?? true,
        ...(input.createdAt ? { created_at: input.createdAt } : {}),
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    // Si se especificó una fecha personalizada, es probable que se haya alterado el orden cronológico.
    // Recalculamos balances para asegurar integridad.
    if (input.createdAt) {
      await this.recalculateRunningBalances(input.accountId, input.createdAt);
      const updatedTx = await this.getTransactionById(data.id);
      return updatedTx || this.mapToTransaction(data);
    }

    return this.mapToTransaction(data);
  }

  async getTransactionById(id: string): Promise<FinancialTransaction | null> {
    const { data, error } = await this.supabase
      .from("financial_transactions")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null; // Not found
      throw new Error(error.message);
    }

    return this.mapToTransaction(data);
  }

  async getTransactionByReference(
    referenceType: ReferenceType,
    referenceId: string,
  ): Promise<FinancialTransaction | null> {
    const { data, error } = await this.supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_type", referenceType)
      .eq("reference_id", referenceId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? this.mapToTransaction(data) : null;
  }

  async getTransactionsByReference(
    referenceType: ReferenceType,
    referenceId: string,
  ): Promise<FinancialTransaction[]> {
    const { data, error } = await this.supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_type", referenceType)
      .eq("reference_id", referenceId)
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => this.mapToTransaction(row));
  }

  async getManualPnlTransactions(
    startDate: string,
    endDate: string,
  ): Promise<FinancialTransaction[]> {
    const start = startDate.length === 10 ? `${startDate}T00:00:00-04:00` : startDate;
    const end = endDate.length === 10 ? `${endDate}T23:59:59.999-04:00` : endDate;

    const { data, error } = await this.supabase
      .from("financial_transactions")
      .select("*")
      .eq("reference_type", "MANUAL")
      .eq("affects_pnl", true)
      .gte("created_at", start)
      .lte("created_at", end);

    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => this.mapToTransaction(row));
  }

  async deleteTransactionByReference(referenceType: string, referenceId: string): Promise<void> {
    const { data: affected, error: fetchError } = await this.supabase
      .from("financial_transactions")
      .select("account_id, created_at")
      .eq("reference_type", referenceType)
      .eq("reference_id", referenceId);

    if (fetchError) throw new Error(fetchError.message);

    const earliestDateByAccount = new Map<string, string>();
    for (const row of affected as { account_id: string; created_at: string }[]) {
      const current = earliestDateByAccount.get(row.account_id);
      if (!current || row.created_at < current) {
        earliestDateByAccount.set(row.account_id, row.created_at);
      }
    }

    const { error: deleteError } = await this.supabase
      .from("financial_transactions")
      .delete()
      .eq("reference_type", referenceType)
      .eq("reference_id", referenceId);

    if (deleteError) throw new Error(deleteError.message);

    // Recalcular saldos para todas las cuentas afectadas, solo desde la fecha eliminada
    for (const [accountId, fromDate] of earliestDateByAccount) {
      await this.recalculateRunningBalances(accountId, fromDate);
    }
  }

  async updateTransaction(
    id: string,
    input: Partial<CreateTransactionInput>,
  ): Promise<FinancialTransaction> {
    const { data: oldTx, error: fetchError } = await this.supabase
      .from("financial_transactions")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError) throw new Error(fetchError.message);

    const { data: updated, error: updateError } = await this.supabase
      .from("financial_transactions")
      .update({
        account_id: input.accountId,
        type: input.type,
        amount: input.amount,
        currency: input.currency,
        reference_type: input.referenceType as ReferenceType,
        reference_id: input.referenceId,
        description: input.description,
        affects_pnl: input.affectsPnl,
        exchange_rate: input.exchangeRate,
      })
      .eq("id", id)
      .select()
      .single();

    if (updateError) throw new Error(updateError.message);

    // Recalcular balance de la cuenta original, solo desde la fecha de la transacción editada
    await this.recalculateRunningBalances(oldTx.account_id, oldTx.created_at);

    // Si se movió de cuenta, recalcular también la nueva
    if (input.accountId && input.accountId !== oldTx.account_id) {
      await this.recalculateRunningBalances(input.accountId, oldTx.created_at);
    }

    return this.mapToTransaction(updated);
  }

  async deleteTransaction(id: string): Promise<void> {
    const { data: oldTx, error: fetchError } = await this.supabase
      .from("financial_transactions")
      .select("account_id, created_at")
      .eq("id", id)
      .single();

    if (fetchError) throw new Error(fetchError.message);

    const { error: deleteError } = await this.supabase
      .from("financial_transactions")
      .delete()
      .eq("id", id);

    if (deleteError) throw new Error(deleteError.message);

    await this.recalculateRunningBalances(oldTx.account_id, oldTx.created_at);
  }

  async recalculateRunningBalances(accountId: string, fromDate?: string): Promise<void> {
    const { error } = await this.supabase.rpc("recalculate_account_balances", {
      p_account_id: accountId,
      p_from_date: fromDate || null,
    });

    if (error) throw new Error(error.message);
  }

  async deleteAccount(id: string): Promise<void> {
    const { error } = await this.supabase.from("financial_accounts").delete().eq("id", id);

    if (error) {
      if (error.code === "23503") {
        throw new Error("No se puede eliminar la cuenta porque tiene transacciones registradas.");
      }
      throw new Error(error.message);
    }
  }

  // --- Mappers privados ---
  private mapToAccount(raw: {
    id: string;
    name: string;
    type: AccountType;
    currency: CurrencyType;
    is_default: boolean;
    color: string | null;
    created_at: string;
    updated_at: string;
  }): Account {
    return {
      id: raw.id,
      name: raw.name,
      type: raw.type,
      currency: raw.currency,
      isDefault: raw.is_default,
      color: raw.color || undefined,
      createdAt: raw.created_at,
      updatedAt: raw.updated_at,
    };
  }

  private mapToTransaction(raw: {
    id: string;
    account_id: string;
    type: TransactionType;
    amount: number;
    running_balance: number;
    currency: CurrencyType;
    reference_type: ReferenceType;
    reference_id: string | null;
    exchange_rate: number | null;
    description: string | null;
    created_at: string;
    affects_pnl: boolean;
  }): FinancialTransaction {
    return {
      id: raw.id,
      accountId: raw.account_id,
      type: raw.type,
      amount: Number(raw.amount),
      runningBalance: Number(raw.running_balance),
      currency: raw.currency,
      referenceType: raw.reference_type,
      referenceId: raw.reference_id || undefined,
      exchangeRate: raw.exchange_rate ? Number(raw.exchange_rate) : undefined,
      description: raw.description,
      createdAt: raw.created_at,
      affectsPnl: raw.affects_pnl,
    };
  }

  async upsertExpenseTransaction(params: {
    expenseId: string;
    accountId: string;
    amount: number;
    currency: string;
    exchangeRate?: number;
    description: string;
    date?: string;
  }): Promise<void> {
    const existing = await this.getTransactionByReference("OPEX", params.expenseId);
    const newDate = params.date || new Date().toISOString();

    const { error } = await this.supabase.rpc("upsert_expense_transaction", {
      p_expense_id: params.expenseId,
      p_account_id: params.accountId,
      p_amount: params.amount,
      p_currency: params.currency,
      p_description: params.description,
      p_created_at: newDate,
      p_exchange_rate: params.exchangeRate ?? null,
    });

    if (error) throw new Error(`upsert_expense_transaction failed: ${error.message}`);

    // Recalculamos saldos solo desde la fecha más antigua afectada (evita reescribir el historial completo)
    if (existing && existing.accountId !== params.accountId) {
      await this.recalculateRunningBalances(existing.accountId, existing.createdAt);
      await this.recalculateRunningBalances(params.accountId, newDate);
      return;
    }

    const fromDate = existing && existing.createdAt < newDate ? existing.createdAt : newDate;
    await this.recalculateRunningBalances(params.accountId, fromDate);
  }

  async deleteExpenseFull(expenseId: string): Promise<void> {
    const { error } = await this.supabase.rpc("delete_expense_full", {
      p_expense_id: expenseId,
    });

    if (error) throw new Error(`delete_expense_full failed: ${error.message}`);
  }
}
