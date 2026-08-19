# Transacciones Manuales visibles en el Estado de Resultados — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the gap where `MANUAL` financial transactions (recorded in `/finances`) never fed into `GetFinancialAnalytics`, making real income/expense movements invisible to the Dashboard's P&L-style metrics.

**Architecture:** Add an `affects_pnl` boolean column to `financial_transactions` (default `true`). `GetFinancialAnalytics` gains a third repository dependency (`IFinancialRepository`) and queries only `MANUAL` transactions flagged `affects_pnl=true` within the date range, converts foreign-currency amounts to BOB using the existing manual-exchange-rate convention, and folds Manual Income directly into Sales figures and Manual Expense directly into `totalOpex`. A checkbox on the Manual transaction create/edit UI lets the user opt individual transactions out (e.g. capital contributions, loans).

**Tech Stack:** Next.js 16 App Router, TypeScript 5, Supabase (PostgreSQL + supabase-js), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-08-18-manual-transactions-pnl-design.md`

## Global Constraints

- Clean Architecture: use-cases never import from `src/app` or `src/infrastructure`; components/routes never query Supabase directly (`admin-rb/CLAUDE.md`).
- DB triggers handle stock/balance logic already in place — do not replicate trigger logic in JS.
- New migrations need `GRANT` statements at the end **only when creating new tables/functions**; a plain `ALTER TABLE ADD COLUMN` inherits existing grants and needs none.
- Always use `formatCurrency` (`src/lib/utils/currency.ts`) for money display — not touched by this plan since no new money display is added, but any new UI must respect it if added later.
- pnpm only (never npm). Prettier: double quotes, semicolons, 2-space indent, trailing commas.
- UI-facing copy in Spanish; code/identifiers in English.
- Currency conversion convention already established in `RegisterExpense.ts` / `RegisterInternalTransfer.ts`: `amountBob = amountForeign * exchangeRate`, manually entered rate, no live lookup.
- Business decisions locked by the spec (do not deviate): checkbox defaults to **checked** (`affects_pnl=true`) on create; only `MANUAL` transactions are ever read by the P&L query (`SALE`, `OPEX`, `TRANSFER`, `INITIAL_BALANCE`, `PURCHASE_ORDER` are untouched); Manual Income folds directly into `totalBilled`/`totalCollected`/`totalGrossRevenue`; Manual Expense folds directly into `totalOpex`; no new "Otros Ingresos/Gastos" buckets; no backfill of `affects_pnl` on historical rows beyond the migration's `DEFAULT true`.
- **Testing convention discovered during planning:** this codebase has zero unit tests for any `Supabase*Repository.ts` file (`find src/infrastructure -iname "*.test.ts"` → only `NotionTicketRepository.test.ts`, unrelated) and zero tests for any `actions.ts` server-action file anywhere in `src/app`. Both layers are validated exclusively through integration tests hitting a real Supabase DB (`pnpm test:integration`). This plan follows that existing convention rather than inventing new unit-test scaffolding for those two layers — see Task 1 and Task 4 notes.

---

### Task 1: Migration + domain types + repository interface & implementation

**Files:**

- Create: `supabase/migrations/20260820000001_manual_transaction_pnl_flag.sql`
- Modify: `src/core/domain/entities/Transaction.ts`
- Modify: `src/core/domain/repositories/IFinancialRepository.ts`
- Modify: `src/infrastructure/supabase/SupabaseFinancialRepository.ts:194-239` (`createTransaction`), `:317-355` (`updateTransaction`), `:419-445` (`mapToTransaction`)

**Interfaces:**

- Produces: `FinancialTransaction.affectsPnl: boolean`, `CreateTransactionInput.affectsPnl?: boolean`, `IFinancialRepository.getManualPnlTransactions(startDate: string, endDate: string): Promise<FinancialTransaction[]>` — Task 2 consumes all three.

This task has no dedicated automated test (see "Testing convention" note above — Supabase repositories in this codebase are validated only via integration tests). Its correctness is verified here via `pnpm typecheck` + a clean `supabase db reset`, and behaviorally via Task 6's integration test.

- [ ] **Step 1: Write the migration**

Create `supabase/migrations/20260820000001_manual_transaction_pnl_flag.sql`:

```sql
-- supabase/migrations/20260820000001_manual_transaction_pnl_flag.sql
--
-- Adds affects_pnl to financial_transactions so individual MANUAL movements
-- (Finances > Nueva Transacción > Manual) can be excluded from the income
-- statement (GetFinancialAnalytics) — e.g. capital contributions, loans,
-- partner withdrawals are real cash movements but not operating income/expense.
--
-- Defaults to true: existing MANUAL rows and any transaction type other than
-- MANUAL remain fully visible to whatever reads this column (only MANUAL rows
-- are actually queried for P&L purposes — see getManualPnlTransactions).
--
-- No GRANT needed: financial_transactions already has its grants from
-- 20260328000001_financial_module.sql; ALTER TABLE ADD COLUMN does not revoke them.

ALTER TABLE public.financial_transactions
  ADD COLUMN affects_pnl BOOLEAN NOT NULL DEFAULT true;
```

- [ ] **Step 2: Apply the migration and verify it runs cleanly**

Run: `supabase db reset`
Expected: completes without SQL errors, ending with the seed/migrations summary (no `ERROR:` lines).

- [ ] **Step 3: Add `affectsPnl` to the domain entity**

Modify `src/core/domain/entities/Transaction.ts` — add one field to each interface:

```ts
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
```

- [ ] **Step 4: Add the new repository method to the interface**

Modify `src/core/domain/repositories/IFinancialRepository.ts` — insert after `getTransactionsByReference` (line 54) and before `createTransaction` (line 55):

```ts
  getTransactionsByReference(
    referenceType: ReferenceType,
    referenceId: string,
  ): Promise<FinancialTransaction[]>;
  /** Transacciones MANUAL marcadas como relevantes para el Estado de Resultados, en un rango de fechas. */
  getManualPnlTransactions(startDate: string, endDate: string): Promise<FinancialTransaction[]>;
  createTransaction(input: CreateTransactionInput): Promise<FinancialTransaction>;
```

- [ ] **Step 5: Implement persistence + the new query in `SupabaseFinancialRepository.ts`**

Modify `mapToTransaction` (lines 419-445) — add `affects_pnl` to the raw param type and the returned object:

```ts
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
```

Modify `createTransaction`'s `.insert(...)` call (lines 211-224) — add `affects_pnl`:

```ts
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
```

Modify `updateTransaction`'s `.update(...)` call (lines 329-339) — add `affects_pnl`. This follows the same pattern already used in this method for `reference_id`/`description`: supabase-js serializes the payload to JSON before sending it, and `JSON.stringify` drops keys with an `undefined` value, so a caller that omits `affectsPnl` from the `Partial` input leaves the existing DB value untouched:

```ts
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
```

(Note: `exchange_rate` is added to the update payload too — it was never updatable before, and Task 4/5 need to be able to persist an edited exchange rate for MANUAL transactions. Same undefined-drops-the-key behavior applies.)

Add the new method — insert it directly after `getTransactionsByReference` (ends at line 284) and before `deleteTransactionByReference` (line 286). This follows the exact date-boundary convention already used by `SupabaseExpenseRepository.findByDateRange` (`src/infrastructure/supabase/SupabaseExpenseRepository.ts:78-93`): a 10-character `YYYY-MM-DD` string gets start-of-day/end-of-day appended in Bolivia's UTC-4 offset, because `GetFinancialAnalytics.execute()` is always called with plain date strings, not full timestamps:

```ts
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
```

- [ ] **Step 6: Typecheck**

Run: `pnpm typecheck`
Expected: passes with no errors (this will already fail loudly if `IFinancialRepository`'s new method isn't implemented, or if any existing caller of `createTransaction`/`updateTransaction`/`mapToTransaction` breaks).

- [ ] **Step 7: Commit**

```bash
git add supabase/migrations/20260820000001_manual_transaction_pnl_flag.sql \
  src/core/domain/entities/Transaction.ts \
  src/core/domain/repositories/IFinancialRepository.ts \
  src/infrastructure/supabase/SupabaseFinancialRepository.ts
git commit -m "feat(finances): add affects_pnl flag to financial_transactions"
```

---

### Task 2: `GetFinancialAnalytics` — fold Manual P&L transactions into totals

**Files:**

- Modify: `src/core/use-cases/GetFinancialAnalytics.ts`
- Create: `src/core/use-cases/GetFinancialAnalytics.test.ts`
- Modify: `src/app/(admin)/dashboard/DashboardContent.tsx:1-33` (only caller of `GetFinancialAnalytics` in production code)
- Modify: `src/test/integration/core/use-cases/GetFinancialAnalytics.integration.test.ts:1-15` (constructor wiring only — the new test case is Task 6)

**Interfaces:**

- Consumes: `IFinancialRepository.getManualPnlTransactions(startDate, endDate): Promise<FinancialTransaction[]>` (Task 1), `FinancialTransaction.{type, amount, currency, exchangeRate}` (Task 1).
- Produces: `new GetFinancialAnalytics(saleRepository, expenseRepository, financialRepository)` — Task 6 and any future caller must pass all three.

- [ ] **Step 1: Write the failing unit test**

Create `src/core/use-cases/GetFinancialAnalytics.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetFinancialAnalytics } from "./GetFinancialAnalytics";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { FinancialTransaction } from "../domain/entities/Transaction";

function buildManualTransaction(overrides: Partial<FinancialTransaction>): FinancialTransaction {
  return {
    id: "tx-1",
    accountId: "acc-1",
    type: "INCOME",
    amount: 0,
    runningBalance: 0,
    currency: "BOB",
    referenceType: "MANUAL",
    affectsPnl: true,
    createdAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("GetFinancialAnalytics Use Case — Manual Transactions", () => {
  let mockSaleRepo: ISaleRepository;
  let mockExpenseRepo: IExpenseRepository;
  let mockFinancialRepo: IFinancialRepository;
  let useCase: GetFinancialAnalytics;

  beforeEach(() => {
    mockSaleRepo = { getAllSales: vi.fn().mockResolvedValue([]) } as unknown as ISaleRepository;
    mockExpenseRepo = {
      findByDateRange: vi.fn().mockResolvedValue([]),
    } as unknown as IExpenseRepository;
    mockFinancialRepo = {
      getManualPnlTransactions: vi.fn().mockResolvedValue([]),
    } as unknown as IFinancialRepository;

    useCase = new GetFinancialAnalytics(mockSaleRepo, mockExpenseRepo, mockFinancialRepo);
  });

  it("suma un ingreso manual en BOB a totalBilled, totalCollected y totalGrossRevenue", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockResolvedValue([
      buildManualTransaction({ type: "INCOME", amount: 200, currency: "BOB" }),
    ]);

    const result = await useCase.execute("2026-01-01", "2026-01-31", []);

    expect(result.totalBilled).toBe(200);
    expect(result.totalCollected).toBe(200);
    expect(result.totalGrossRevenue).toBe(200);
    expect(result.totalOpex).toBe(0);
  });

  it("suma un egreso manual en BOB a totalOpex y reduce netUtility", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockResolvedValue([
      buildManualTransaction({ type: "EXPENSE", amount: 80, currency: "BOB" }),
    ]);

    const result = await useCase.execute("2026-01-01", "2026-01-31", []);

    expect(result.totalOpex).toBe(80);
    expect(result.totalFinancialDrains).toBe(80);
    expect(result.netUtility).toBe(-80);
  });

  it("convierte a BOB un ingreso y un egreso manual en USD usando la tasa de cambio", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockResolvedValue([
      buildManualTransaction({
        id: "tx-income",
        type: "INCOME",
        amount: 10,
        currency: "USD",
        exchangeRate: 7,
      }),
      buildManualTransaction({
        id: "tx-expense",
        type: "EXPENSE",
        amount: 5,
        currency: "USD",
        exchangeRate: 7,
      }),
    ]);

    const result = await useCase.execute("2026-01-01", "2026-01-31", []);

    expect(result.totalGrossRevenue).toBe(70); // 10 USD * 7
    expect(result.totalOpex).toBe(35); // 5 USD * 7
  });

  it("no altera los totales si el repositorio no devuelve transacciones (affects_pnl=false ya filtrado en el repo)", async () => {
    vi.mocked(mockFinancialRepo.getManualPnlTransactions).mockResolvedValue([]);

    const result = await useCase.execute("2026-01-01", "2026-01-31", []);

    expect(result.totalBilled).toBe(0);
    expect(result.totalOpex).toBe(0);
    expect(result.netUtility).toBe(0);
  });

  it("delega el rango de fechas exacto a getManualPnlTransactions", async () => {
    await useCase.execute("2026-02-01", "2026-02-28", []);

    expect(mockFinancialRepo.getManualPnlTransactions).toHaveBeenCalledWith(
      "2026-02-01",
      "2026-02-28",
    );
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm test src/core/use-cases/GetFinancialAnalytics.test.ts`
Expected: FAIL — `GetFinancialAnalytics` constructor only accepts 2 arguments (TypeScript error) and/or `getManualPnlTransactions` is never called.

- [ ] **Step 3: Implement the use-case changes**

Replace `src/core/use-cases/GetFinancialAnalytics.ts` in full:

```ts
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IExpenseRepository } from "../domain/repositories/IExpenseRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { SaleWithDetails } from "../domain/entities/Sale";
import { CurrencyType } from "../domain/entities/Account";
import { FinancialTransaction } from "../domain/entities/Transaction";

export interface FinancialAnalytics {
  totalBilled: number;
  totalCollected: number;
  totalReceivable: number;
  totalShipping: number;
  totalCollectedNet: number;
  totalCost: number;
  totalGrossRevenue: number;
  totalDiscounts: number;
  totalOpex: number;
  totalGrossProfit: number;
  grossMarginPercentage: number;
  totalFinancialDrains: number;
  netUtility: number;
  netMarginPercentage: number;
  salesCount: number;
}

/**
 * Consolidates business analytics and profit calculations for a specific date range.
 * Logic extracted and centralized from DashboardContent for better testability and reuse.
 */
export class GetFinancialAnalytics {
  constructor(
    private saleRepository: ISaleRepository,
    private expenseRepository: IExpenseRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  private convertToBob(
    amount: number,
    currency: CurrencyType,
    exchangeRate?: number | null,
  ): number {
    if (currency === "BOB") return amount;
    return amount * (exchangeRate ?? 0);
  }

  // Manual transactions marked affects_pnl=true fold directly into Sales
  // (income) or OPEX (expense) — no separate "Otros Ingresos/Gastos" bucket,
  // per the approved design (docs/superpowers/specs/2026-08-18-manual-transactions-pnl-design.md).
  private computeManualPnlTotals(manualTransactions: FinancialTransaction[]): {
    manualIncomeBob: number;
    manualExpenseBob: number;
  } {
    const manualIncomeBob = manualTransactions
      .filter((tx) => tx.type === "INCOME")
      .reduce((acc, tx) => acc + this.convertToBob(tx.amount, tx.currency, tx.exchangeRate), 0);
    const manualExpenseBob = manualTransactions
      .filter((tx) => tx.type === "EXPENSE")
      .reduce((acc, tx) => acc + this.convertToBob(tx.amount, tx.currency, tx.exchangeRate), 0);
    return { manualIncomeBob, manualExpenseBob };
  }

  async execute(
    startDate: string,
    endDate: string,
    existingSales?: SaleWithDetails[],
  ): Promise<FinancialAnalytics> {
    const [sales, expenses, manualTransactions] = await Promise.all([
      existingSales
        ? Promise.resolve(existingSales)
        : this.saleRepository.getAllSales({ startDate, endDate }),
      this.expenseRepository.findByDateRange(startDate, endDate),
      this.financialRepository.getManualPnlTransactions(startDate, endDate),
    ]);

    // 2. Filter out non-contributing operations
    const activeSales = sales.filter((sale) => sale.status !== "CANCELLED");

    // 3. Billing & Collection Metrics
    let totalBilled = activeSales.reduce((acc, sale) => acc + Number(sale.total), 0);
    let totalCollected = activeSales.reduce((acc, sale) => acc + Number(sale.amountPaid || 0), 0);
    const totalReceivable = activeSales.reduce(
      (acc, sale) => acc + (Number(sale.total) - Number(sale.amountPaid || 0)),
      0,
    );

    // 4. Shipping (non-marginable operational pass-through)
    const totalShipping = activeSales.reduce((acc, sale) => acc + Number(sale.shipping || 0), 0);

    // 5. Cost of Goods Sold (COGS)
    // Calculated from historical cost_price stored at the moment of sale
    const totalCost = activeSales.reduce((acc, sale) => {
      const saleCost = sale.items.reduce(
        (itemAcc, item) => itemAcc + Number(item.costPrice || 0) * item.quantity,
        0,
      );
      return acc + saleCost;
    }, 0);

    // 6. Gross Revenue calculation (Original item prices before sale-level discounts)
    let totalGrossRevenue = activeSales.reduce((acc, sale) => {
      const subtotal = sale.items.reduce(
        (itemAcc, item) => itemAcc + item.price * item.quantity,
        0,
      );
      return acc + subtotal;
    }, 0);

    const totalDiscounts = activeSales.reduce((acc, sale) => acc + (Number(sale.discount) || 0), 0);

    // 7. Operating Expenses (OPEX)
    let totalOpex = expenses.reduce((acc, exp) => acc + exp.amount, 0);

    // 7b. Manual transactions flagged as P&L-relevant
    const { manualIncomeBob, manualExpenseBob } = this.computeManualPnlTotals(manualTransactions);
    totalBilled += manualIncomeBob;
    totalCollected += manualIncomeBob;
    totalGrossRevenue += manualIncomeBob;
    totalOpex += manualExpenseBob;

    // Net Revenue (after manual income is folded in above)
    const totalCollectedNet = totalCollected - totalShipping;

    // 8. Profitability Metrics
    // Gross Profit: (Item Revenue - Item Costs)
    const totalGrossProfit = totalGrossRevenue - totalCost;
    const grossMarginPercentage =
      totalGrossRevenue > 0 ? (totalGrossProfit / totalGrossRevenue) * 100 : 0;

    // Financial Drains: OPEX + Discounts
    const totalFinancialDrains = totalOpex + totalDiscounts;

    // Net Utility: (Gross Profit - Drains)
    const netUtility = totalGrossProfit - totalFinancialDrains;
    const netMarginPercentage = totalGrossRevenue > 0 ? (netUtility / totalGrossRevenue) * 100 : 0;

    return {
      totalBilled,
      totalCollected,
      totalReceivable,
      totalShipping,
      totalCollectedNet,
      totalCost,
      totalGrossRevenue,
      totalDiscounts,
      totalOpex,
      totalGrossProfit,
      grossMarginPercentage,
      totalFinancialDrains,
      netUtility,
      netMarginPercentage,
      salesCount: activeSales.length,
    };
  }
}
```

- [ ] **Step 4: Wire up the production caller**

Modify `src/app/(admin)/dashboard/DashboardContent.tsx`:

Add the import (after line 2's `SupabaseProductRepository` import):

```tsx
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
```

Add the repo instantiation (after line 25's `expenseRepo`):

```tsx
const expenseRepo = new SupabaseExpenseRepository(supabase);
const financialRepo = new SupabaseFinancialRepository(supabase);
```

Update the constructor call (line 30):

```tsx
    new GetFinancialAnalytics(saleRepo, expenseRepo, financialRepo).execute(start, end, allSales),
```

- [ ] **Step 5: Keep the integration test file compiling**

Modify `src/test/integration/core/use-cases/GetFinancialAnalytics.integration.test.ts` — add the import and instantiate the repo (lines 3-15):

```ts
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { GetFinancialAnalytics } from "@/core/use-cases/GetFinancialAnalytics";

// Setup Supabase Client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("GetFinancialAnalytics Integration Test", () => {
  const saleRepo = new SupabaseSaleRepository(supabase);
  const expenseRepo = new SupabaseExpenseRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const getAnalytics = new GetFinancialAnalytics(saleRepo, expenseRepo, financialRepo);
```

(Keep the `import { createClient } from "@supabase/supabase-js";` and `import { describe, it, expect } from "vitest";` lines as-is — only the block above changes.)

- [ ] **Step 6: Run the unit test to verify it passes**

Run: `pnpm test src/core/use-cases/GetFinancialAnalytics.test.ts`
Expected: PASS, all 5 cases green.

- [ ] **Step 7: Typecheck**

Run: `pnpm typecheck`
Expected: passes (confirms `DashboardContent.tsx` and the integration test file compile with the new 3-arg constructor).

- [ ] **Step 8: Commit**

```bash
git add src/core/use-cases/GetFinancialAnalytics.ts \
  src/core/use-cases/GetFinancialAnalytics.test.ts \
  "src/app/(admin)/dashboard/DashboardContent.tsx" \
  src/test/integration/core/use-cases/GetFinancialAnalytics.integration.test.ts
git commit -m "feat(finances): fold P&L-relevant manual transactions into GetFinancialAnalytics"
```

---

### Task 3: `NewTransactionModal` (ManualForm) — exchange rate + affects-P&L checkbox

**Files:**

- Modify: `src/app/(admin)/finances/components/NewTransactionModal.tsx:36-170` (`ManualForm`)
- Modify: `src/app/(admin)/finances/components/NewTransactionModal.test.tsx`

**Interfaces:**

- Produces: `ManualForm`'s submitted `FormData` now may include `exchangeRate` (string, present only when the selected account's currency ≠ `"BOB"`) and `affectsPnl` (`"on"` when checked, key absent when unchecked) — Task 4's `createManualTransactionAction` consumes both.

- [ ] **Step 1: Write the failing component tests**

Modify `src/app/(admin)/finances/components/NewTransactionModal.test.tsx` — extend the assertions of the existing "debe enviar una transacción manual correctamente" test (around line 107-112) to also check the checkbox default, and add three new `it` blocks after it (after the closing `});` of that test, before "TEST 3: Traspaso con Conversión"):

```tsx
    const formData = vi.mocked(actions.createManualTransactionAction).mock.calls[0][0] as FormData;
    expect(formData.get("accountId")).toBe("1");
    expect(formData.get("type")).toBe("INCOME");
    expect(formData.get("amount")).toBe("100");
    expect(formData.get("description")).toBe("Venta de prueba");
    expect(formData.get("currency")).toBe("BOB"); // Auto-inyectado por el componente
    expect(formData.get("affectsPnl")).toBe("on"); // Marcado por defecto
  });

  /**
   * TEST 2b: Checkbox "¿Afecta el Estado de Resultados?"
   */
  it("debe permitir desmarcar '¿Afecta el Estado de Resultados?' y omitirlo del FormData", async () => {
    vi.mocked(actions.createManualTransactionAction).mockResolvedValue({ success: true });

    render(
      <NewTransactionModal
        isOpen={true}
        onClose={mockOnClose}
        accounts={mockAccounts}
        onSuccess={mockOnSuccess}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Abonar a \/ Retirar de/i), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText(/Monto/i), { target: { value: "100" } });
    fireEvent.click(screen.getByLabelText(/¿Afecta el Estado de Resultados\?/i));

    fireEvent.click(screen.getByRole("button", { name: /Confirmar Movimiento/i }));

    await waitFor(() => {
      expect(actions.createManualTransactionAction).toHaveBeenCalled();
    });

    const formData = vi.mocked(actions.createManualTransactionAction).mock.calls[0][0] as FormData;
    expect(formData.get("affectsPnl")).toBeNull();
  });

  /**
   * TEST 2c: Tasa de cambio para cuentas Manual en moneda extranjera
   */
  it("debe mostrar el campo de tasa de cambio solo para cuentas Manual en moneda extranjera", () => {
    render(<NewTransactionModal isOpen={true} onClose={mockOnClose} accounts={mockAccounts} />);

    expect(screen.queryByLabelText(/Tasa de Cambio/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Abonar a \/ Retirar de/i), { target: { value: "2" } });

    expect(screen.getByLabelText(/Tasa de Cambio/i)).toBeInTheDocument();
  });

  it("debe enviar la tasa de cambio para una transacción manual en cuenta USD", async () => {
    vi.mocked(actions.createManualTransactionAction).mockResolvedValue({ success: true });

    render(
      <NewTransactionModal
        isOpen={true}
        onClose={mockOnClose}
        accounts={mockAccounts}
        onSuccess={mockOnSuccess}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Abonar a \/ Retirar de/i), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText(/Monto/i), { target: { value: "50" } });
    fireEvent.change(screen.getByLabelText(/Tasa de Cambio/i), { target: { value: "6.96" } });

    fireEvent.click(screen.getByRole("button", { name: /Confirmar Movimiento/i }));

    await waitFor(() => {
      expect(actions.createManualTransactionAction).toHaveBeenCalled();
    });

    const formData = vi.mocked(actions.createManualTransactionAction).mock.calls[0][0] as FormData;
    expect(formData.get("exchangeRate")).toBe("6.96");
    expect(formData.get("currency")).toBe("USD");
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test src/app/\(admin\)/finances/components/NewTransactionModal.test.tsx`
Expected: FAIL — the 4 new/extended assertions fail because the checkbox and exchange-rate field don't exist yet in `ManualForm`.

- [ ] **Step 3: Implement the UI changes**

Modify `ManualForm` in `src/app/(admin)/finances/components/NewTransactionModal.tsx`.

Insert the exchange-rate field right after the amount/type grid (after the closing `</div>` of the `grid grid-cols-2 gap-4` block that ends at line 129) and before the "Concepto" `<div className="grid grid-cols-1 gap-4">` block (line 131):

```tsx
{
  selectedManualAccount && selectedManualAccount.currency !== "BOB" && (
    <Input
      id="manual-exchange-rate"
      label={`Tasa de Cambio (${selectedManualAccount.currency} → Bs.)`}
      type="number"
      name="exchangeRate"
      step="0.0001"
      min="0.0001"
      required
      placeholder="Ej: 6.96"
      description="1 unidad de moneda extranjera equivale a cuántos Bs."
    />
  );
}
```

Insert the checkbox right after the "Fecha y Hora" `<Input>` (ends at line 165) and before `<SubmitButton isPending={isPending} />` (line 167):

```tsx
<label className="flex items-start gap-3 rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 px-4 py-3 cursor-pointer">
  <input
    type="checkbox"
    name="affectsPnl"
    defaultChecked
    className="mt-1 h-4 w-4 rounded border-card-border text-foreground focus:ring-foreground"
  />
  <span>
    <span className="block font-semibold text-sm text-foreground">
      ¿Afecta el Estado de Resultados?
    </span>
    <span className="block text-xs text-muted mt-0.5">
      Desmárcalo para movimientos que no son ingreso/gasto real del negocio (ej. aporte de capital,
      préstamo, retiro de socio).
    </span>
  </span>
</label>
```

No extra JS validation is needed for the exchange-rate field: it's conditionally rendered with `required`, so native HTML5 form validation blocks submission when it's empty — this is the same pattern already used by `ExpensesClient.tsx`'s exchange-rate input (`src/app/(admin)/expenses/ExpensesClient.tsx:326-339`), not a custom `handleSubmit` check.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test src/app/\(admin\)/finances/components/NewTransactionModal.test.tsx`
Expected: PASS, all tests green (existing + new).

- [ ] **Step 5: Commit**

```bash
git add src/app/\(admin\)/finances/components/NewTransactionModal.tsx \
  src/app/\(admin\)/finances/components/NewTransactionModal.test.tsx
git commit -m "feat(finances): add exchange rate and affects-P&L checkbox to Manual transaction form"
```

---

### Task 4: `finances/actions.ts` — parse & validate `affectsPnl` / `exchangeRate`

**Files:**

- Modify: `src/app/(admin)/finances/actions.ts:111-151` (`createManualTransactionAction`), `:198-227` (`updateTransactionAction`)

**Interfaces:**

- Consumes: `FormData` fields `affectsPnl`, `exchangeRate` from Task 3's `ManualForm` and Task 5's edit modal.
- Produces: `CreateTransactionInput.{affectsPnl, exchangeRate}` passed to `repo.createTransaction` / `repo.updateTransaction` (Task 1).

No new test file is added in this task. As documented in Global Constraints, this codebase has no precedent for unit-testing `actions.ts` files (they all use `"use server"` + `createClient()` from `@/infrastructure/supabase/server`, which itself calls `next/headers`'s `cookies()` — there is no existing mock harness for this anywhere in `src/app`). The FormData contract this task relies on is already covered by Task 3's component tests (which assert exactly which fields get sent); the persisted result is covered by Task 6's integration test. Manual QA in Task 7 covers the validation error message end-to-end.

- [ ] **Step 1: Update `createManualTransactionAction`**

Modify `src/app/(admin)/finances/actions.ts` lines 111-151, replacing the whole function:

```ts
export async function createManualTransactionAction(formData: FormData) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  const accountId = formData.get("accountId") as string;
  const type = formData.get("type") as FinanceTransactionType;
  const amount = parseFloat(formData.get("amount") as string);
  const currency = formData.get("currency") as FinanceCurrencyType;
  const referenceType = formData.get("referenceType") as FinanceReferenceType;
  const exchangeRateStr = formData.get("exchangeRate") as string | null;
  const affectsPnl = formData.get("affectsPnl") === "on";
  const description = formData.get("description") as string;
  const dateStr = formData.get("date") as string | null;

  let createdAt: string | undefined = undefined;
  if (dateStr) {
    createdAt = new Date(dateStr).toISOString();
  }

  try {
    // Basic validation
    if (amount <= 0) return { error: "El monto debe ser numérico y mayor a 0." };
    if (!accountId) return { error: "Debes seleccionar una cuenta." };
    if (currency !== "BOB" && !(exchangeRateStr && parseFloat(exchangeRateStr) > 0)) {
      return { error: "La tasa de cambio es obligatoria para cuentas en moneda extranjera." };
    }

    await repo.createTransaction({
      accountId,
      type,
      amount,
      currency,
      referenceType,
      exchangeRate: exchangeRateStr ? parseFloat(exchangeRateStr) : null,
      affectsPnl,
      description: description || "Transacción manual",
      createdAt,
    });
  } catch (error) {
    Sentry.captureException(error);
    return { error: getErrorMessage(error, "Error creando transacción") };
  }

  revalidatePath(FINANCES_PATH);
  return { success: true };
}
```

- [ ] **Step 2: Update `updateTransactionAction`**

Modify `src/app/(admin)/finances/actions.ts` lines 198-227, replacing the whole function. `affectsPnl`/`exchangeRate` are only ever parsed and sent when `referenceType === "MANUAL"` — this function is shared by every transaction type's edit modal, and `AccountDetailClient.tsx` (Task 5) only renders the checkbox/exchange-rate inputs for `MANUAL`, so for any other type these keys must be entirely absent from the update payload (never `false`/`null`), otherwise a SALE/OPEX/TRANSFER/INITIAL_BALANCE edit would silently flip `affects_pnl` to `false` on rows that should never be touched by it:

```ts
export async function updateTransactionAction(id: string, formData: FormData) {
  const supabase = await createClient();
  const repo = new SupabaseFinancialRepository(supabase);

  const accountId = formData.get("accountId") as string;
  const type = formData.get("type") as FinanceTransactionType;
  const amount = parseFloat(formData.get("amount") as string);
  const currency = formData.get("currency") as FinanceCurrencyType;
  const referenceType = formData.get("referenceType") as ReferenceType;
  const description = formData.get("description") as string;
  const exchangeRateStr = formData.get("exchangeRate") as string | null;
  const isManual = referenceType === "MANUAL";

  try {
    if (amount <= 0) return { error: "El monto debe ser mayor a 0." };
    if (isManual && currency !== "BOB" && !(exchangeRateStr && parseFloat(exchangeRateStr) > 0)) {
      return { error: "La tasa de cambio es obligatoria para cuentas en moneda extranjera." };
    }

    await repo.updateTransaction(id, {
      accountId,
      type,
      amount,
      currency,
      referenceType,
      description,
      ...(isManual
        ? {
            affectsPnl: formData.get("affectsPnl") === "on",
            exchangeRate: exchangeRateStr ? parseFloat(exchangeRateStr) : null,
          }
        : {}),
    });
  } catch (error) {
    Sentry.captureException(error);
    return { error: getErrorMessage(error, "Error editando transacción") };
  }

  revalidatePath(FINANCES_PATH);
  return { success: true };
}
```

- [ ] **Step 3: Typecheck**

Run: `pnpm typecheck`
Expected: passes.

- [ ] **Step 4: Commit**

```bash
git add src/app/\(admin\)/finances/actions.ts
git commit -m "feat(finances): validate and persist affects_pnl/exchangeRate for Manual transactions"
```

---

### Task 5: `AccountDetailClient` — conditional checkbox + exchange rate in "Editar Movimiento"

**Files:**

- Modify: `src/app/(admin)/finances/[accountId]/AccountDetailClient.tsx:609-621` (edit modal form, between the hidden `referenceType` input and the submit button)

**Interfaces:**

- Consumes: `FinancialTransaction.{referenceType, currency, affectsPnl, exchangeRate}` (Task 1) via `editingTransaction`.
- Produces: same `FormData` contract as Task 3's `ManualForm` (`affectsPnl`, `exchangeRate`), consumed by Task 4's `updateTransactionAction`.

No new automated test is added for this task — `AccountDetailClient.tsx` has zero existing test coverage in this codebase (confirmed: only `AccountModal.test.tsx` and `NewTransactionModal.test.tsx` exist under `finances/components`; nothing under `finances/[accountId]`). Introducing a first-ever test harness for this ~700-line page component is out of scope for this change; behavior is verified manually in Task 7.

- [ ] **Step 1: Add the conditional fields to the edit modal**

Modify `src/app/(admin)/finances/[accountId]/AccountDetailClient.tsx` — insert this block right after the "Descripción" `<div>` (ends at line 621) and before the submit `<div className="pt-4">` (line 623):

```tsx
{
  editingTransaction.referenceType === "MANUAL" && (
    <>
      {editingTransaction.currency !== "BOB" && (
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
            {`Tasa de Cambio (${editingTransaction.currency} → Bs.)`}
          </label>
          <input
            type="number"
            step="0.0001"
            min="0.0001"
            name="exchangeRate"
            required
            defaultValue={editingTransaction.exchangeRate ?? ""}
            className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
          />
        </div>
      )}
      <label className="flex items-start gap-3 rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          name="affectsPnl"
          defaultChecked={editingTransaction.affectsPnl}
          className="mt-1 h-4 w-4 rounded border-card-border text-foreground focus:ring-foreground"
        />
        <span>
          <span className="block font-semibold text-sm text-foreground">
            ¿Afecta el Estado de Resultados?
          </span>
          <span className="block text-xs text-muted mt-0.5">
            Desmárcalo para movimientos que no son ingreso/gasto real del negocio (ej. aporte de
            capital, préstamo, retiro de socio).
          </span>
        </span>
      </label>
    </>
  );
}
```

For every other `referenceType`, the modal renders exactly as it did before this change.

- [ ] **Step 2: Typecheck**

Run: `pnpm typecheck`
Expected: passes.

- [ ] **Step 3: Manual smoke check**

Run: `pnpm dev`, open `/finances/<any-account-id>`, click the edit (pencil) icon on a `MANUAL` row — confirm the checkbox and (for a foreign-currency account) the exchange-rate field appear; click edit on a `SALE` or `OPEX` row — confirm neither appears and the modal looks unchanged.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(admin)/finances/[accountId]/AccountDetailClient.tsx"
git commit -m "feat(finances): show affects-P&L checkbox and exchange rate when editing Manual transactions"
```

---

### Task 6: Integration test — `GetFinancialAnalytics` picks up real Manual transactions

**Files:**

- Modify: `src/test/integration/core/use-cases/GetFinancialAnalytics.integration.test.ts` (new `it` block; reuses `financialRepo` wired in Task 2 Step 5)

**Interfaces:**

- Consumes: `financialRepo.createTransaction(input: CreateTransactionInput)` (Task 1), `getAnalytics.execute(startDate, endDate)` (Task 2).

- [ ] **Step 1: Write the integration test case**

Modify `src/test/integration/core/use-cases/GetFinancialAnalytics.integration.test.ts` — add this `it` block right after the existing "debería retornar 0 si no hay operaciones en el rango de fechas" test (after its closing `});`, before the `});` that closes the `describe` block):

```ts
it("debería incluir transacciones MANUAL con affects_pnl=true convertidas a BOB, e ignorar las marcadas como false", async () => {
  const ctx = await setupTestData();
  const day = Math.floor(Math.random() * 28) + 1;
  const testDate = `2098-11-${day.toString().padStart(2, "0")}`;

  const { data: usdAccount, error: usdAccError } = await supabase
    .from("financial_accounts")
    .insert({ name: `Analyt USD ${Date.now()}`, type: "BANK", currency: "USD" })
    .select()
    .single();
  if (usdAccError) throw new Error(`USD account setup failed: ${usdAccError.message}`);

  try {
    // Fondeo inicial de la cuenta USD (INITIAL_BALANCE queda fuera del filtro
    // reference_type='MANUAL' de getManualPnlTransactions, así que no afecta los totales).
    await financialRepo.createTransaction({
      accountId: usdAccount.id,
      type: "INCOME",
      amount: 100,
      currency: "USD",
      referenceType: "INITIAL_BALANCE",
      description: "Fondeo de prueba",
      createdAt: `${testDate}T08:00:00Z`,
    });

    // Manual income en BOB, affects_pnl=true (default) -> debe sumar a Ventas
    await financialRepo.createTransaction({
      accountId: ctx.accountId,
      type: "INCOME",
      amount: 30,
      currency: "BOB",
      referenceType: "MANUAL",
      description: "Reembolso proveedor",
      createdAt: `${testDate}T09:00:00Z`,
    });

    // Manual expense en USD con tasa de cambio -> debe sumar a OPEX convertido a BOB
    await financialRepo.createTransaction({
      accountId: usdAccount.id,
      type: "EXPENSE",
      amount: 10,
      currency: "USD",
      referenceType: "MANUAL",
      exchangeRate: 7,
      description: "Comisión en efectivo",
      createdAt: `${testDate}T09:30:00Z`,
    });

    // Manual income marcado affects_pnl=false -> NO debe sumar (ej. aporte de capital)
    await financialRepo.createTransaction({
      accountId: ctx.accountId,
      type: "INCOME",
      amount: 500,
      currency: "BOB",
      referenceType: "MANUAL",
      affectsPnl: false,
      description: "Aporte de capital",
      createdAt: `${testDate}T10:00:00Z`,
    });

    const result = await getAnalytics.execute(testDate, testDate);

    expect(result.totalBilled).toBe(30);
    expect(result.totalCollected).toBe(30);
    expect(result.totalGrossRevenue).toBe(30);
    expect(result.totalOpex).toBe(70); // 10 USD * 7
    expect(result.netUtility).toBe(30 - 70);
  } finally {
    await supabase.from("financial_transactions").delete().eq("account_id", usdAccount.id);
    await supabase.from("financial_accounts").delete().eq("id", usdAccount.id);
    await cleanupTestData(ctx);
  }
});
```

- [ ] **Step 2: Run the integration suite**

Run: `pnpm test:integration`
Expected: all `GetFinancialAnalytics.integration.test.ts` cases pass, including the new one. (This also re-runs `supabase db reset`, re-validating Task 1's migration end-to-end.)

- [ ] **Step 3: Commit**

```bash
git add src/test/integration/core/use-cases/GetFinancialAnalytics.integration.test.ts
git commit -m "test(finances): cover Manual transactions in GetFinancialAnalytics integration suite"
```

---

### Task 7: Full verification + manual QA

**Files:** none (verification only)

- [ ] **Step 1: Full automated suite**

Run in order:

```bash
pnpm typecheck
pnpm test
pnpm test:integration
pnpm lint
```

Expected: all four green.

- [ ] **Step 2: Manual QA — BOB Manual Income**

Run `pnpm dev`. In `/finances`, open a BOB account, "Nueva Transacción" → Manual → Ingreso, confirm the checkbox is checked by default and no exchange-rate field appears, submit. Go to `/dashboard` for a date range covering today — confirm `Total Facturado` / "Ingresos (Recaudados)" reflect the new amount.

- [ ] **Step 3: Manual QA — USD Manual Expense**

Same flow on a USD account, Egreso, fill the exchange rate. Confirm the Dashboard's "Gastos (OPEX)" card increases by `amount * exchangeRate` in BOB.

- [ ] **Step 4: Manual QA — opt-out checkbox**

Create a new Manual transaction (either type) with the checkbox unchecked. Confirm the account's ledger/balance updates as usual (`/finances/<accountId>`) but the Dashboard totals do **not** change.

- [ ] **Step 5: Manual QA — edit modal scoping**

Edit an existing `MANUAL` transaction from the account ledger — confirm the checkbox/exchange-rate fields appear and persist correctly on save. Edit a `SALE` or `OPEX` transaction — confirm those fields are absent and editing still works as before (audit-preserving adjustment flow unaffected).

- [ ] **Step 6: Manual QA — validation**

Attempt to submit a Manual transaction on a foreign-currency account with the exchange-rate field left empty — confirm the browser blocks submission (native `required`), not a server round-trip error.
