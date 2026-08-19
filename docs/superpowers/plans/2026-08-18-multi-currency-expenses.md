# Multi-Currency Expense Accounts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow registering and editing an expense against an account of any currency (BOB, USD, EUR), while `Expense.amount` always stays in BOB so the existing P&L/stats code needs no changes.

**Architecture:** Normalize to BOB at entry time, mirroring `RegisterInternalTransfer`'s manual-exchange-rate convention. `Expense.amount` (BOB) and `financial_transactions.amount` (native account currency) diverge for foreign-currency accounts; a manually-entered exchange rate connects them and is persisted on the transaction row (column already exists).

**Tech Stack:** Next.js 16 Server Actions, Supabase/Postgres (RPC), Vitest.

## Global Constraints

- `Expense.amount` must always be BOB — no currency field is added to the `Expense` entity (spec: "Keep `Expense.amount` always in BOB").
- Exchange rate is manual entry only, required exactly when the account's currency isn't BOB (spec: "Exchange rate source: Manual entry, required only when account currency ≠ BOB").
- Conversion formula: `amountBob = amountNative * exchangeRate` (spec: "Conversion formula: Same as `RegisterInternalTransfer`").
- Editing a foreign-currency expense must support changing amount and exchange rate, same as creating (spec: "Edit flow: Full parity with create").
- When adding a parameter to an existing Postgres function, always `DROP FUNCTION IF EXISTS` the old signature first — `CREATE OR REPLACE` with a changed parameter list creates a second overload instead of replacing, which breaks named-argument RPC calls from supabase-js with "is not unique" (spec: "Existing capabilities to reuse", confirmed by hand on `adjust_inventory_lot_aware` and demonstrated by the project's own `20260427183300_update_expense_rpc_date.sql`).
- Run `pnpm typecheck`, `pnpm lint`, and the relevant `pnpm vitest run` after every task before committing.

---

## File Structure

| File                                                           | Responsibility                                                                                                                    |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `supabase/migrations/20260819000001_expense_exchange_rate.sql` | Adds `p_exchange_rate` to `upsert_expense_transaction` RPC                                                                        |
| `src/core/domain/repositories/IFinancialRepository.ts`         | `upsertExpenseTransaction` params gain `exchangeRate?: number`                                                                    |
| `src/infrastructure/supabase/SupabaseFinancialRepository.ts`   | Passes `p_exchange_rate` through to the RPC                                                                                       |
| `src/core/use-cases/RegisterExpense.ts`                        | Computes BOB equivalent, validates exchange rate, posts native amount to the ledger                                               |
| `src/core/use-cases/UpdateExpense.ts`                          | Same computation for the edit path, requires `amount` whenever `accountId` is present                                             |
| `src/app/(admin)/expenses/actions.ts`                          | Reads `currency`/`exchangeRate` from the form instead of hardcoding BOB; new `getExpenseTransactionAction` for edit-mode pre-fill |
| `src/app/(admin)/expenses/ExpensesClient.tsx`                  | Shows all accounts (not just BOB), dynamic amount label, conditional exchange-rate field, async edit pre-fill                     |

No new files beyond the migration — this extends five existing modules along one data path.

---

## Task 1: Add `exchangeRate` to the expense transaction RPC layer

**Files:**

- Modify: `supabase/migrations/20260819000001_expense_exchange_rate.sql` (create)
- Modify: `src/core/domain/repositories/IFinancialRepository.ts:65-72`
- Modify: `src/infrastructure/supabase/SupabaseFinancialRepository.ts:447-478`

**Interfaces:**

- Produces: `IFinancialRepository.upsertExpenseTransaction(params: { expenseId, accountId, amount, currency, exchangeRate?, description, date? })` — `exchangeRate` is the new optional field every later task relies on.

- [ ] **Step 1: Write the migration**

Create `supabase/migrations/20260819000001_expense_exchange_rate.sql`:

```sql
-- supabase/migrations/20260819000001_expense_exchange_rate.sql
--
-- Adds exchange_rate support to upsert_expense_transaction so foreign-currency
-- expenses (USD/EUR accounts) can persist the manually-entered rate used to
-- compute the BOB-equivalent stored on the expense row.
--
-- CREATE OR REPLACE does not reuse an existing function when the parameter
-- list changes — it creates a second overload, which makes named-argument
-- calls from supabase-js ambiguous ("is not unique"). Drop the old signature
-- first, matching the pattern already used in
-- 20260427183300_update_expense_rpc_date.sql.

DROP FUNCTION IF EXISTS public.upsert_expense_transaction(UUID, UUID, NUMERIC, TEXT, TEXT, TIMESTAMP WITH TIME ZONE);

CREATE OR REPLACE FUNCTION public.upsert_expense_transaction(
  p_expense_id    UUID,
  p_account_id    UUID,
  p_amount        NUMERIC,
  p_currency      TEXT,
  p_description   TEXT,
  p_created_at    TIMESTAMP WITH TIME ZONE DEFAULT now(),
  p_exchange_rate NUMERIC DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_running_balance NUMERIC;
BEGIN
  DELETE FROM public.financial_transactions
  WHERE reference_type = 'OPEX'
    AND reference_id = p_expense_id;

  SELECT COALESCE(SUM(
    CASE WHEN type = 'INCOME' THEN amount ELSE -amount END
  ), 0) - p_amount
  INTO v_running_balance
  FROM public.financial_transactions
  WHERE account_id = p_account_id
    AND created_at <= p_created_at;

  INSERT INTO public.financial_transactions
    (account_id, type, amount, running_balance, currency, reference_type, reference_id, description, created_at, exchange_rate)
  VALUES
    (p_account_id, 'EXPENSE', p_amount, v_running_balance, p_currency, 'OPEX', p_expense_id, p_description, p_created_at, p_exchange_rate);
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_expense_transaction(UUID, UUID, NUMERIC, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, NUMERIC) TO authenticated;
```

- [ ] **Step 2: Apply the migration and verify the old overload is gone**

Run: `supabase db reset`

Then verify only one signature exists:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -c "\df upsert_expense_transaction"
```

Expected: exactly one row, with `p_exchange_rate numeric DEFAULT NULL::numeric` as the last argument.

- [ ] **Step 3: Update `IFinancialRepository`**

In `src/core/domain/repositories/IFinancialRepository.ts`, replace the `upsertExpenseTransaction` signature (lines 65-72):

```ts
  upsertExpenseTransaction(params: {
    expenseId: string;
    accountId: string;
    amount: number;
    currency: string;
    exchangeRate?: number;
    description: string;
    date?: string;
  }): Promise<void>;
```

- [ ] **Step 4: Update `SupabaseFinancialRepository`**

In `src/infrastructure/supabase/SupabaseFinancialRepository.ts`, replace the `upsertExpenseTransaction` method (lines 447-465):

```ts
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
```

Leave the rest of the method (the `recalculateRunningBalances` calls below `if (error) throw ...`) unchanged.

- [ ] **Step 5: Typecheck**

Run: `pnpm typecheck`
Expected: no errors (nothing calls `upsertExpenseTransaction` with `exchangeRate` yet, but the field is optional so existing callers still compile).

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/20260819000001_expense_exchange_rate.sql src/core/domain/repositories/IFinancialRepository.ts src/infrastructure/supabase/SupabaseFinancialRepository.ts
git commit -m "feat(finances): add exchange_rate to upsert_expense_transaction RPC"
```

---

## Task 2: BOB conversion in `RegisterExpense`

**Files:**

- Modify: `src/core/use-cases/RegisterExpense.ts`
- Modify: `src/core/use-cases/RegisterExpense.test.ts`

**Interfaces:**

- Consumes: `IFinancialRepository.createTransaction(input: CreateTransactionInput)` where `CreateTransactionInput` already has `exchangeRate?: number | null` (`src/core/domain/entities/Transaction.ts:26-35`) — no change needed there.
- Produces: `RegisterExpenseInput` gains `exchangeRate?: number`. `amount` on this input now means "amount in `currency`", not "amount in BOB".

- [ ] **Step 1: Write the failing tests**

Add these three tests to `src/core/use-cases/RegisterExpense.test.ts`, inside the existing `describe` block, after the last test:

```ts
it("debería convertir a BOB usando la tasa de cambio cuando la cuenta es extranjera", async () => {
  const expenseData: RegisterExpenseInput = {
    description: "Suscripción Figma",
    amount: 15, // USD
    category: "Software & Suscripciones",
    date: new Date(),
    note: null,
    accountId: "acc_usd",
    currency: "USD",
    exchangeRate: 6.96,
  };

  const mockSavedExpense: Expense = {
    id: "2",
    description: expenseData.description,
    amount: 15 * 6.96,
    category: expenseData.category,
    date: expenseData.date,
    note: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  vi.mocked(mockExpenseRepository.create).mockResolvedValue(mockSavedExpense);

  const result = await registerExpense.execute(expenseData);

  expect(result.amount).toBe(15 * 6.96);
  expect(mockExpenseRepository.create).toHaveBeenCalledWith(
    expect.objectContaining({ amount: 15 * 6.96 }),
  );
  expect(mockFinancialRepository.createTransaction).toHaveBeenCalledWith(
    expect.objectContaining({ amount: 15, currency: "USD", exchangeRate: 6.96 }),
  );
});

it("debería lanzar un error si la cuenta es extranjera y no se envía tasa de cambio", async () => {
  const expenseData: RegisterExpenseInput = {
    description: "Sin tasa",
    amount: 15,
    category: "Otros",
    date: new Date(),
    note: null,
    accountId: "acc_usd",
    currency: "USD",
  };

  await expect(registerExpense.execute(expenseData)).rejects.toThrow(
    "La tasa de cambio es obligatoria para gastos en moneda extranjera.",
  );
  expect(mockExpenseRepository.create).not.toHaveBeenCalled();
});

it("no debería requerir tasa de cambio cuando la cuenta es BOB", async () => {
  const expenseData: RegisterExpenseInput = {
    description: "Gasto BOB normal",
    amount: 100,
    category: "Otros",
    date: new Date(),
    note: null,
    accountId: "acc_bob",
    currency: "BOB",
  };

  const mockSavedExpense: Expense = {
    id: "3",
    description: expenseData.description,
    amount: 100,
    category: expenseData.category,
    date: expenseData.date,
    note: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  vi.mocked(mockExpenseRepository.create).mockResolvedValue(mockSavedExpense);

  const result = await registerExpense.execute(expenseData);

  expect(result.amount).toBe(100);
  expect(mockFinancialRepository.createTransaction).toHaveBeenCalledWith(
    expect.objectContaining({ amount: 100, currency: "BOB", exchangeRate: undefined }),
  );
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run src/core/use-cases/RegisterExpense.test.ts`
Expected: the three new tests FAIL (no conversion logic exists yet; the "sin tasa" test fails because no validation throws).

- [ ] **Step 3: Implement the conversion in `RegisterExpense.ts`**

Replace the full contents of `src/core/use-cases/RegisterExpense.ts`:

```ts
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { Expense } from "../domain/entities/Expense";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";

export interface RegisterExpenseInput extends Omit<Expense, "id" | "createdAt" | "updatedAt"> {
  accountId: string;
  currency: CurrencyType;
  exchangeRate?: number;
}

export class RegisterExpense {
  constructor(
    private expenseRepository: IExpenseRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(expenseInput: RegisterExpenseInput): Promise<Expense> {
    if (expenseInput.amount <= 0) {
      throw new Error("El monto del gasto debe ser mayor a cero.");
    }

    if (!expenseInput.description.trim()) {
      throw new Error("La descripción del gasto es obligatoria.");
    }

    const isForeignCurrency = expenseInput.currency !== "BOB";
    if (isForeignCurrency && (!expenseInput.exchangeRate || expenseInput.exchangeRate <= 0)) {
      throw new Error("La tasa de cambio es obligatoria para gastos en moneda extranjera.");
    }

    const amountBob = isForeignCurrency
      ? expenseInput.amount * expenseInput.exchangeRate!
      : expenseInput.amount;

    // 1. Crear el gasto en la BD (siempre en BOB).
    const createdExpense = await this.expenseRepository.create({
      description: expenseInput.description,
      amount: amountBob,
      category: expenseInput.category,
      date: expenseInput.date,
      note: expenseInput.note,
    });

    try {
      // 2. Registrar la salida de dinero en el módulo financiero (moneda nativa de la cuenta).
      await this.financialRepository.createTransaction({
        accountId: expenseInput.accountId,
        type: "EXPENSE",
        amount: expenseInput.amount,
        currency: expenseInput.currency,
        exchangeRate: isForeignCurrency ? expenseInput.exchangeRate : undefined,
        referenceType: "OPEX",
        referenceId: createdExpense.id,
        description: `Gasto Operativo: ${expenseInput.description}`,
        createdAt: expenseInput.date.toISOString(),
      });
    } catch (error) {
      // ROLLBACK: Si falla la transacción financiera (ej: Fondos insuficientes),
      // borramos el gasto creado para mantener la integridad.
      await this.expenseRepository.delete(createdExpense.id);
      throw error;
    }

    return createdExpense;
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm vitest run src/core/use-cases/RegisterExpense.test.ts`
Expected: all tests PASS (the original 4 plus the 3 new ones = 7 total).

- [ ] **Step 5: Commit**

```bash
git add src/core/use-cases/RegisterExpense.ts src/core/use-cases/RegisterExpense.test.ts
git commit -m "feat(expenses): convert foreign-currency amounts to BOB on register"
```

---

## Task 3: BOB conversion in `UpdateExpense`

**Files:**

- Modify: `src/core/use-cases/UpdateExpense.ts`
- Modify: `src/core/use-cases/UpdateExpense.test.ts`

**Interfaces:**

- Consumes: `IFinancialRepository.upsertExpenseTransaction` from Task 1 (now accepts `exchangeRate?: number`).
- Produces: `UpdateExpenseInput` gains `exchangeRate?: number`. Same "amount is native currency" convention as `RegisterExpenseInput`.

- [ ] **Step 1: Write the failing tests**

Add these tests to `src/core/use-cases/UpdateExpense.test.ts`, inside the existing `describe` block, after the last test:

```ts
it("debería convertir a BOB y enviar el monto nativo + tasa al libro mayor", async () => {
  const id = "expense_1";
  const updateInput: UpdateExpenseInput = {
    amount: 20, // USD
    description: "Suscripción editada",
    accountId: "acc_usd",
    currency: "USD",
    exchangeRate: 6.96,
  };

  const mockConvertedExpense: Expense = { ...mockUpdatedExpense, amount: 20 * 6.96 };
  vi.mocked(mockExpenseRepository.getById).mockResolvedValue(mockUpdatedExpense);
  vi.mocked(mockExpenseRepository.update).mockResolvedValue(mockConvertedExpense);

  const result = await updateExpense.execute(id, updateInput);

  expect(result.amount).toBe(20 * 6.96);
  expect(mockExpenseRepository.update).toHaveBeenCalledWith(
    id,
    expect.objectContaining({ amount: 20 * 6.96 }),
  );
  expect(mockFinancialRepository.upsertExpenseTransaction).toHaveBeenCalledWith({
    expenseId: "expense_1",
    accountId: "acc_usd",
    amount: 20,
    currency: "USD",
    exchangeRate: 6.96,
    description: "Gasto Operativo (Editado): Suscripción editada",
    date: mockConvertedExpense.date.toISOString(),
  });
});

it("debería lanzar un error si la cuenta es extranjera y no se envía tasa de cambio", async () => {
  const id = "expense_1";
  const updateInput: UpdateExpenseInput = {
    amount: 20,
    accountId: "acc_usd",
    currency: "USD",
  };

  vi.mocked(mockExpenseRepository.getById).mockResolvedValue(mockUpdatedExpense);

  await expect(updateExpense.execute(id, updateInput)).rejects.toThrow(
    "La tasa de cambio es obligatoria para gastos en moneda extranjera.",
  );
  expect(mockExpenseRepository.update).not.toHaveBeenCalled();
});

it("debería lanzar un error si se envía accountId sin amount", async () => {
  const id = "expense_1";
  const updateInput: UpdateExpenseInput = {
    accountId: "acc_bob",
    currency: "BOB",
  };

  await expect(updateExpense.execute(id, updateInput)).rejects.toThrow(
    "El monto es obligatorio al sincronizar la cuenta de un gasto.",
  );
  expect(mockExpenseRepository.update).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run src/core/use-cases/UpdateExpense.test.ts`
Expected: the three new tests FAIL.

- [ ] **Step 3: Implement the conversion in `UpdateExpense.ts`**

Replace the full contents of `src/core/use-cases/UpdateExpense.ts`:

```ts
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { Expense } from "../domain/entities/Expense";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";

export interface UpdateExpenseInput extends Partial<
  Omit<Expense, "id" | "createdAt" | "updatedAt">
> {
  accountId?: string;
  currency?: CurrencyType;
  exchangeRate?: number;
}

/**
 * UpdateExpense Use Case
 *
 * Al editar un gasto, es necesario sincronizar la entrada del libro mayor financiero.
 * Implementa un rollback manual restaurando el estado anterior si la parte financiera falla.
 */
export class UpdateExpense {
  constructor(
    private expenseRepository: IExpenseRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(id: string, expense: UpdateExpenseInput): Promise<Expense> {
    if (expense.amount !== undefined && expense.amount <= 0) {
      throw new Error("El monto del gasto debe ser mayor a cero.");
    }

    if (expense.description !== undefined && !expense.description.trim()) {
      throw new Error("La descripción del gasto es obligatoria.");
    }

    if (expense.accountId && expense.amount === undefined) {
      throw new Error("El monto es obligatorio al sincronizar la cuenta de un gasto.");
    }

    const isForeignCurrency = !!expense.currency && expense.currency !== "BOB";
    if (isForeignCurrency && (!expense.exchangeRate || expense.exchangeRate <= 0)) {
      throw new Error("La tasa de cambio es obligatoria para gastos en moneda extranjera.");
    }

    // 1. Guardamos el estado anterior por si necesitamos hacer rollback
    const oldExpense = await this.expenseRepository.getById(id);
    if (!oldExpense) throw new Error("Gasto no encontrado");

    const amountBob =
      expense.amount === undefined
        ? undefined
        : isForeignCurrency
          ? expense.amount * expense.exchangeRate!
          : expense.amount;

    // 2. Actualizar el registro del gasto en la tabla expenses (siempre en BOB).
    const updatedExpense = await this.expenseRepository.update(id, {
      ...expense,
      amount: amountBob,
    });

    // 3. Sincronizar el libro mayor de forma atómica (si aplica).
    if (expense.accountId) {
      try {
        await this.financialRepository.upsertExpenseTransaction({
          expenseId: updatedExpense.id,
          accountId: expense.accountId,
          amount: expense.amount!,
          currency: expense.currency || "BOB",
          exchangeRate: isForeignCurrency ? expense.exchangeRate : undefined,
          description: `Gasto Operativo (Editado): ${updatedExpense.description}`,
          date: updatedExpense.date.toISOString(),
        });
      } catch (error) {
        // ROLLBACK: Restauramos el gasto a su estado original si falla la parte financiera
        await this.expenseRepository.update(id, {
          description: oldExpense.description,
          amount: oldExpense.amount,
          category: oldExpense.category,
          date: oldExpense.date,
          note: oldExpense.note,
        });
        throw error;
      }
    }

    return updatedExpense;
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm vitest run src/core/use-cases/UpdateExpense.test.ts`
Expected: all tests PASS (the original 5 plus the 3 new ones = 8 total). Note the existing test "debería actualizar el gasto y sincronizar el libro mayor atómicamente" already sends `amount` alongside `accountId`, so the new "amount required with accountId" guard doesn't break it.

- [ ] **Step 5: Typecheck**

Run: `pnpm typecheck`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/core/use-cases/UpdateExpense.ts src/core/use-cases/UpdateExpense.test.ts
git commit -m "feat(expenses): convert foreign-currency amounts to BOB on update"
```

---

## Task 4: Server actions — real currency instead of hardcoded BOB, plus edit-mode lookup

**Files:**

- Modify: `src/app/(admin)/expenses/actions.ts`

**Interfaces:**

- Consumes: `RegisterExpense.execute` / `UpdateExpense.execute` from Tasks 2-3 (both now accept `exchangeRate?: number` and interpret `currency`/`amount` per the new convention).
- Produces: `getExpenseTransactionAction(expenseId: string): Promise<{ accountId: string; currency: CurrencyType; exchangeRate: number | null } | null>` — Task 5's `ExpensesClient.tsx` calls this to pre-fill the edit modal.

- [ ] **Step 1: Replace `createExpenseAction` and `updateExpenseAction`, add `getExpenseTransactionAction`**

Replace the full contents of `src/app/(admin)/expenses/actions.ts`:

```ts
"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";

import { RegisterExpense } from "@/core/use-cases/RegisterExpense";
import { UpdateExpense } from "@/core/use-cases/UpdateExpense";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { CurrencyType } from "@/core/domain/entities/Account";

const EXPENSES_PATH = "/expenses";
const DASHBOARD_PATH = "/dashboard";
const HOME_PATH = "/";
const DEFAULT_CURRENCY: CurrencyType = "BOB";
const ERR_UNKNOWN = "Error desconocido";

function parseExchangeRate(formData: FormData): number | undefined {
  const raw = formData.get("exchangeRate") as string | null;
  if (!raw) return undefined;
  const parsed = parseFloat(raw);
  return isNaN(parsed) ? undefined : parsed;
}

export async function createExpenseAction(formData: FormData) {
  const supabase = await createClient();
  const repository = new SupabaseExpenseRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const useCase = new RegisterExpense(repository, financialRepo);

  let accountId = formData.get("accountId") as string;

  // Si no viene en el form (por si acaso), buscar cuenta por defecto
  if (!accountId) {
    const defaultAccount = await financialRepo.getDefaultAccount(DEFAULT_CURRENCY);
    accountId = defaultAccount?.id || "";
  }

  if (!accountId) return { error: "No se encontró una cuenta válida para registrar el gasto." };

  const description = formData.get("description") as string;
  const amount = parseFloat(formData.get("amount") as string);
  const category = formData.get("category") as string;
  const date = formData.get("date") as string;
  const note = formData.get("note") as string;
  const currency = ((formData.get("currency") as string) || DEFAULT_CURRENCY) as CurrencyType;
  const exchangeRate = parseExchangeRate(formData);

  try {
    await useCase.execute({
      description,
      amount,
      category,
      date: new Date(`${date}T12:00:00`),
      note: note || null,
      accountId,
      currency,
      exchangeRate,
    });
  } catch (error) {
    Sentry.captureException(error);
    const message = error instanceof Error ? error.message : ERR_UNKNOWN;
    return { error: message };
  }

  revalidatePath(EXPENSES_PATH);
  revalidatePath(DASHBOARD_PATH);
  revalidatePath(HOME_PATH);

  return { success: true };
}

export async function updateExpenseAction(id: string, formData: FormData) {
  const supabase = await createClient();
  const repository = new SupabaseExpenseRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const useCase = new UpdateExpense(repository, financialRepo);

  // Intentar recuperar la cuenta y moneda actuales desde la transacción existente en el libro mayor
  const existingTx = await financialRepo.getTransactionByReference("OPEX", id);
  let accountId = existingTx?.accountId;
  let currency: CurrencyType = existingTx?.currency || DEFAULT_CURRENCY;

  // Si no existe (raro), buscar la cuenta predeterminada
  if (!accountId) {
    const defaultAccount = await financialRepo.getDefaultAccount(DEFAULT_CURRENCY);
    accountId = defaultAccount?.id || "";
    currency = DEFAULT_CURRENCY;
  }

  if (!accountId) return { error: "No se encontró una cuenta para registrar el gasto." };

  const description = formData.get("description") as string;
  const amount = parseFloat(formData.get("amount") as string);
  const category = formData.get("category") as string;
  const date = formData.get("date") as string;
  const note = formData.get("note") as string;
  const exchangeRate = parseExchangeRate(formData);

  try {
    await useCase.execute(id, {
      description,
      amount,
      category,
      date: new Date(`${date}T12:00:00`),
      note: note || null,
      accountId,
      currency,
      exchangeRate,
    });
  } catch (error) {
    Sentry.captureException(error);
    const message = error instanceof Error ? error.message : ERR_UNKNOWN;
    return { error: message };
  }

  revalidatePath(EXPENSES_PATH);
  revalidatePath(DASHBOARD_PATH);
  revalidatePath(HOME_PATH);

  return { success: true };
}

/** Used by ExpensesClient to pre-fill the edit modal with the expense's account, currency, and exchange rate. */
export async function getExpenseTransactionAction(expenseId: string) {
  const supabase = await createClient();
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const tx = await financialRepo.getTransactionByReference("OPEX", expenseId);

  if (!tx) return null;

  return {
    accountId: tx.accountId,
    currency: tx.currency,
    exchangeRate: tx.exchangeRate ?? null,
  };
}

export async function deleteExpenseAction(id: string) {
  const supabase = await createClient();
  const financialRepo = new SupabaseFinancialRepository(supabase);

  try {
    // Atomically deletes the expense AND its financial transaction via a single DB RPC.
    await financialRepo.deleteExpenseFull(id);
  } catch (error) {
    Sentry.captureException(error);
    const message = error instanceof Error ? error.message : ERR_UNKNOWN;
    return { error: message };
  }

  revalidatePath(EXPENSES_PATH);
  revalidatePath(DASHBOARD_PATH);
  revalidatePath(HOME_PATH);

  return { success: true };
}
```

Note: `updateExpenseAction` no longer reads `accountId` from the form (it never did — the account has always been fixed at creation and looked up server-side; this is unchanged). What's new is that `currency` now comes from the existing transaction instead of being hardcoded, and `exchangeRate` is read from the form.

- [ ] **Step 2: Typecheck**

Run: `pnpm typecheck`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/\(admin\)/expenses/actions.ts
git commit -m "feat(expenses): read real currency and exchange rate instead of hardcoding BOB"
```

---

## Task 5: `ExpensesClient` UI — show all accounts, dynamic amount label, exchange rate field

**Files:**

- Modify: `src/app/(admin)/expenses/ExpensesClient.tsx`

**Interfaces:**

- Consumes: `getExpenseTransactionAction` from Task 4.

- [ ] **Step 1: Import the new action and add edit-mode state**

In `src/app/(admin)/expenses/ExpensesClient.tsx`, update the import block (around line 12) to also import `getExpenseTransactionAction`:

```ts
import {
  createExpenseAction,
  deleteExpenseAction,
  updateExpenseAction,
  getExpenseTransactionAction,
} from "./actions";
```

Then replace lines 46-50 (the `bobAccounts` filter and `selectedAccountId` state):

```ts
const defaultAccount = accounts.find((a) => a.currency === "BOB" && a.isDefault) || accounts[0];

const [selectedAccountId, setSelectedAccountId] = useState(defaultAccount?.id || "");
const [existingExchangeRate, setExistingExchangeRate] = useState<number | null>(null);

const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
const isForeignCurrency = !!selectedAccount && selectedAccount.currency !== "BOB";
```

- [ ] **Step 2: Make `handleEdit` async and fetch the existing transaction**

Replace the `handleEdit` function (around line 52-55):

```ts
const handleEdit = async (expense: Expense) => {
  setEditingExpense(expense);
  const tx = await getExpenseTransactionAction(expense.id);
  setSelectedAccountId(tx?.accountId || "");
  setExistingExchangeRate(tx?.exchangeRate ?? null);
  setIsModalOpen(true);
};
```

- [ ] **Step 3: Reset the new state in `handleAddNew`**

Replace the `handleAddNew` function (around line 57-60):

```ts
const handleAddNew = () => {
  setEditingExpense(null);
  setSelectedAccountId(defaultAccount?.id || "");
  setExistingExchangeRate(null);
  setIsModalOpen(true);
};
```

- [ ] **Step 4: Show all accounts in the picker, remove the "Sólo BOB" label**

Replace the account selection block — it starts with the comment `{/* Account Selection (Only for new expenses) */}` and ends right after the `bobAccounts.length === 0` warning `</div>` (originally lines 241-272, before this task's earlier steps shifted line numbers):

```tsx
{
  /* Account Selection (Only for new expenses) */
}
{
  !editingExpense && (
    <div>
      <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
        Cuenta de Origen
      </label>
      <div className="relative">
        <select
          value={selectedAccountId}
          onChange={(e) => setSelectedAccountId(e.target.value)}
          required
          aria-label="Cuenta de Origen"
          className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3.5 px-4 text-foreground font-black focus:ring-2 focus:ring-foreground transition-all appearance-none cursor-pointer"
        >
          <option value="">Selecciona una cuenta...</option>
          {accounts.map((acc) => (
            <option key={acc.id} value={acc.id}>
              {acc.name} ({acc.currency}) — {formatCurrency(acc.balance, acc.currency)}
            </option>
          ))}
        </select>
        <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-muted">
          <BuildingLibraryIcon className="w-5 h-5" />
        </div>
      </div>
      {accounts.length === 0 && (
        <p className="mt-2 text-[10px] text-red-500 font-bold ml-1 uppercase tracking-tighter">
          ⚠️ No tienes cuentas configuradas
        </p>
      )}
    </div>
  );
}

<input type="hidden" name="currency" value={selectedAccount?.currency || "BOB"} />;
```

- [ ] **Step 5: Dynamic amount label and conditional exchange rate field**

Replace the "Monto" `Input` (originally lines 283-292, now shifted by the edits above — locate by its current content: `label="Monto (Bs.)"`):

```tsx
<Input
  label={`Monto ${selectedAccount ? `(${selectedAccount.currency})` : "(Bs.)"}`}
  type="number"
  name="amount"
  step="0.01"
  required
  defaultValue={editingExpense?.amount || ""}
  placeholder="0.00"
/>
```

Immediately after the `grid grid-cols-2` block that contains "Monto" and "Fecha" (which closes right before the "Categoría" `<div>`), add the conditional exchange rate field:

```tsx
{
  isForeignCurrency && (
    <Input
      label={`Tasa de Cambio (${selectedAccount!.currency} → Bs.)`}
      type="number"
      name="exchangeRate"
      step="0.0001"
      min="0.0001"
      required
      defaultValue={existingExchangeRate ?? ""}
      placeholder="Ej: 6.96"
      description="1 unidad de moneda extranjera equivale a cuántos Bs."
    />
  );
}
```

- [ ] **Step 6: Typecheck**

Run: `pnpm typecheck`
Expected: no errors.

- [ ] **Step 7: Lint**

Run: `pnpm eslint "src/app/(admin)/expenses/ExpensesClient.tsx" "src/app/(admin)/expenses/actions.ts"`
Expected: no errors.

- [ ] **Step 8: Commit**

```bash
git add "src/app/(admin)/expenses/ExpensesClient.tsx"
git commit -m "feat(expenses): show all currency accounts with a conditional exchange rate field"
```

---

## Task 6: Integration tests for foreign-currency expenses

**Files:**

- Modify: `src/test/integration/core/use-cases/RegisterExpense.integration.test.ts`
- Modify: `src/test/integration/core/use-cases/UpdateExpense.integration.test.ts`

**Interfaces:**

- Consumes: `RegisterExpense`/`UpdateExpense` from Tasks 2-3, `SupabaseFinancialRepository.createAccount` (already used in both files) with `currency: "USD"`.

- [ ] **Step 1: Add a USD-account test to `RegisterExpense.integration.test.ts`**

Add this test inside the existing `describe` block, after the last test:

```ts
it("debería convertir un gasto en USD a BOB y guardar la tasa en el libro mayor", async () => {
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const usdAccount = await financialRepo.createAccount({
    name: `Caja Test USD ${Date.now()}`,
    type: "DIGITAL_WALLET",
    currency: "USD",
    initialBalance: 100,
  });

  const exchangeRate = 6.96;
  const result = await useCase.execute({
    description: "Suscripción en dólares",
    amount: 10,
    category: "Software & Suscripciones",
    date: new Date(),
    accountId: usdAccount.id,
    currency: "USD",
    exchangeRate,
  });

  expect(result.amount).toBe(10 * exchangeRate);

  const { data: transaction } = await supabase
    .from("financial_transactions")
    .select("*")
    .eq("reference_id", result.id)
    .eq("reference_type", "OPEX")
    .single();

  const typedTx = transaction as unknown as {
    amount: number;
    currency: string;
    exchange_rate: number;
  };
  expect(typedTx.amount).toBe(10);
  expect(typedTx.currency).toBe("USD");
  expect(Number(typedTx.exchange_rate)).toBe(exchangeRate);
});
```

- [ ] **Step 2: Add a USD-account edit test to `UpdateExpense.integration.test.ts`**

Add this test inside the existing `describe` block, after the last test:

```ts
it("debería actualizar un gasto en USD recalculando el BOB equivalente", async () => {
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const usdAccount = await financialRepo.createAccount({
    name: `Caja Test Update USD ${Date.now()}`,
    type: "DIGITAL_WALLET",
    currency: "USD",
    initialBalance: 100,
  });

  const expense = await registerUseCase.execute({
    description: "Gasto USD para editar",
    amount: 10,
    category: "Software & Suscripciones",
    date: new Date(),
    accountId: usdAccount.id,
    currency: "USD",
    exchangeRate: 6.96,
  });

  await updateUseCase.execute(expense.id, {
    amount: 20,
    accountId: usdAccount.id,
    currency: "USD",
    exchangeRate: 7.0,
  });

  const { data: dbExpense } = await supabase
    .from("expenses")
    .select("*")
    .eq("id", expense.id)
    .single();
  expect((dbExpense as unknown as { amount: number }).amount).toBe(20 * 7.0);

  const { data: tx } = await supabase
    .from("financial_transactions")
    .select("*")
    .eq("reference_id", expense.id)
    .eq("reference_type", "OPEX")
    .single();
  const typedTx = tx as unknown as { amount: number; exchange_rate: number };
  expect(typedTx.amount).toBe(20);
  expect(Number(typedTx.exchange_rate)).toBe(7.0);
});
```

- [ ] **Step 3: Run the integration suite**

Run: `supabase db reset && pnpm vitest run --config vitest.config.integration.ts --no-file-parallelism src/test/integration/core/use-cases/RegisterExpense.integration.test.ts src/test/integration/core/use-cases/UpdateExpense.integration.test.ts`
Expected: all tests PASS (2 pre-existing + 1 new in each file = 3 per file, 6 total).

- [ ] **Step 4: Commit**

```bash
git add src/test/integration/core/use-cases/RegisterExpense.integration.test.ts src/test/integration/core/use-cases/UpdateExpense.integration.test.ts
git commit -m "test(expenses): cover foreign-currency register and update flows"
```

---

## Task 7: Manual verification

**Files:** none (verification only)

- [ ] **Step 1: Run the full unit suite**

Run: `pnpm vitest run`
Expected: all tests pass, including the ones from Tasks 2-3.

- [ ] **Step 2: Run the full integration suite**

Run: `pnpm test:integration`
Expected: all tests pass, including Task 6's new tests. Watch for the known unrelated flake in `PurchaseManualFlow.integration.test.ts` (a pre-existing timeout, not caused by this work) — if only that test fails, it's not a regression from this plan.

- [ ] **Step 3: Production build**

Run: `pnpm build`
Expected: builds successfully.

- [ ] **Step 4: Browser walkthrough**

Using the `run` skill (or the project's dev server + browse tooling):

1. Start `pnpm dev`, log in.
2. Go to `/expenses`, click "Nuevo Gasto". Confirm the account dropdown lists BOB **and** foreign-currency accounts, each labeled with its currency.
3. Select a USD/EUR account. Confirm the amount label changes to `Monto (USD)` (or EUR) and a required "Tasa de Cambio" field appears.
4. Submit with an amount and rate. Confirm the expense list shows the BOB-equivalent amount, and `/finances` shows the account balance debited by the _native_ amount, not the BOB one.
5. Edit that same expense. Confirm the exchange rate field appears pre-filled with the original rate, and changing the amount/rate updates the BOB amount shown in the list after saving.
6. Create/edit a BOB-account expense. Confirm no exchange rate field appears and behavior is unchanged from before this plan.

- [ ] **Step 5: Update `docs/architecture/CONTEXT.md`**

In the "9. Gastos Operativos" section (see the bullet added in the previous change for the P&L bucket taxonomy), add one line:

```markdown
- **Multi-moneda**: Los gastos pueden registrarse contra cuentas de cualquier moneda (BOB, USD, EUR). El monto se convierte a BOB al momento de registrar usando una tasa de cambio manual (mismo criterio que los traspasos internos); `Expense.amount` siempre queda en BOB para que los reportes financieros no requieran cambios.
```

Then commit:

```bash
git add docs/architecture/CONTEXT.md
git commit -m "docs: document multi-currency expense support"
```
