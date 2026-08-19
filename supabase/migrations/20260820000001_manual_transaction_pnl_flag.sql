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
