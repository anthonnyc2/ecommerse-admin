# Multi-Currency Expense Accounts Design

**Date:** 2026-08-18
**Status:** Approved design, not implemented

## Context

`/expenses` currently only allows registering an expense against a BOB account: `ExpensesClient.tsx:47` filters the account picker to `accounts.filter(a => a.currency === "BOB")`, and `actions.ts` hardcodes `currency: DEFAULT_CURRENCY` ("BOB") on both create and update, regardless of which account is actually selected.

This is a real limitation for a store that already holds EUR/USD accounts (used today for purchase orders and internal transfers) but can't log an expense paid from them without first transferring the money into a BOB account.

This work is also a prerequisite for an accurate Estado de Resultados: `GetFinancialAnalytics.totalOpex` and the expense stats page sum `Expense.amount` directly, assuming it's always BOB. Lifting the BOB-only restriction without addressing that assumption would make the P&L silently mix currencies — worse, not better. This design keeps that assumption true by construction.

## Goals

1. Allow registering and editing an expense against an account of any currency (BOB, USD, EUR).
2. Keep `Expense.amount` always in BOB, so `GetFinancialAnalytics`, `GetExpenseStats`, and `StatsClient` require zero changes.
3. Deduct the real, native-currency amount from the actual account (the cash ledger stays currency-correct per account).
4. Match the existing manual-exchange-rate convention used by `RegisterInternalTransfer` and purchase orders — no new rate infrastructure.
5. Full parity between create and edit: editing a foreign-currency expense can adjust amount and exchange rate the same way creating one can.

## Non-goals

- No live/auto exchange rate lookup. Manual entry only, consistent with the rest of the system.
- No changes to `GetFinancialAnalytics`, `GetExpenseStats`, or `StatsClient` — the BOB-normalization at entry time makes this unnecessary.
- No changes to insufficient-funds validation — it already operates per-account/per-currency and needs no new logic.
- No retroactive conversion of existing BOB expenses.

## Approved decisions

| Decision                     | Choice                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------- |
| Where amounts are normalized | At entry time (create/edit), not at report time                              |
| `Expense.amount` currency    | Always BOB                                                                   |
| Conversion formula           | Same as `RegisterInternalTransfer`: foreign → BOB is `amount * exchangeRate` |
| Exchange rate source         | Manual entry, required only when account currency ≠ BOB                      |
| Edit flow                    | Full parity with create (amount + exchange rate both editable)               |

## Existing capabilities to reuse

- `RegisterInternalTransfer.ts` already implements the exact BOB conversion formula and manual-rate validation this design follows.
- `financial_transactions.exchange_rate` column already exists (`20260328000001_financial_module.sql`) and is already populated by transfers and purchase orders.
- `NewTransactionModal.tsx` already has the dynamic `Monto (${currency})` label pattern and per-currency account display — reuse, don't reinvent.
- `upsert_expense_transaction` / `delete_expense_full` RPCs already give atomic ledger sync for edits and deletes.
- `20260427183300_update_expense_rpc_date.sql` already demonstrates the required `DROP FUNCTION IF EXISTS` + `CREATE OR REPLACE` pattern for adding a parameter to this exact RPC — Postgres does not silently replace a function when its parameter list changes, it creates a second overload, which breaks named-argument calls from supabase-js with an "is not unique" error. (Confirmed by hand while extending `adjust_inventory_lot_aware` in the previous change on this branch.)

## Data flow

**Create (`RegisterExpense.ts`):**

1. Input carries the amount in the _account's_ currency, plus `currency` and an optional `exchangeRate`.
2. If `currency !== "BOB"`, `exchangeRate` is required (validation error otherwise).
3. Compute `amountBob = currency === "BOB" ? amount : amount * exchangeRate`.
4. `expenseRepository.create(...)` stores `amountBob` as `Expense.amount` — unchanged shape, no currency field added to the entity.
5. `financialRepository.createTransaction(...)` posts the _native_ `amount`, `currency`, and `exchangeRate` to the ledger — this is the only place the native amount is persisted.
6. Rollback behavior (delete the expense if the transaction fails) is unchanged.

**Edit (`UpdateExpense.ts`):**
Same computation, but the ledger sync goes through the atomic `upsert_expense_transaction` RPC instead of a direct insert. The RPC gains a new `p_exchange_rate` parameter and stores it on the replaced `financial_transactions` row.

**UI (`ExpensesClient.tsx`):**

- Account picker shows all accounts (drop the `bobAccounts` filter), each labeled with its currency.
- Amount label becomes dynamic: `Monto (${selectedAccount.currency})`, matching `NewTransactionModal.tsx`.
- An "Tasa de Cambio" input appears only when the selected account's currency isn't BOB, and is `required` in that case.
- Same fields apply in edit mode, pre-filled from the expense's existing ledger entry (account, currency, exchange rate) the same way the account is already looked up today via `getTransactionByReference("OPEX", id)`.

## Error handling

- Missing exchange rate for a non-BOB account: validation error at the use-case boundary, before any DB write — same tier as the existing "El monto del gasto debe ser mayor a cero" check.
- Financial transaction failure on create: unchanged manual rollback (delete the created expense row).
- Financial transaction failure on edit: unchanged RPC atomicity (single transaction, automatic rollback).

## Testing

- Unit tests (`RegisterExpense.test.ts`, `UpdateExpense.test.ts`): BOB passthrough (no rate needed), foreign-currency conversion math, missing-rate rejection for foreign accounts.
- Integration test for the updated `upsert_expense_transaction` RPC: foreign-currency edit persists `exchange_rate` and the correct native `amount` on the ledger row.
- Manual verification in the browser: create and edit an expense against a real USD/EUR account, confirm the account balance is debited in its native currency and the expense list/stats still show BOB amounts.
