-- ==============================================================================
-- ATOMIC EXPENSE OPERATIONS
--
-- Problem: UpdateExpense and DeleteExpense previously used two separate DB calls,
-- meaning a crash between them could leave the financial ledger inconsistent.
--
-- Solution: Two PostgreSQL functions that bundle the expense table operation AND
-- the financial_transactions cleanup in a single implicit transaction.
-- If any step fails, PostgreSQL rolls back everything automatically.
-- ==============================================================================


-- ------------------------------------------------------------------------------
-- FUNCTION 1: upsert_expense_transaction
--
-- Atomically replaces a financial_transactions ledger entry for an OPEX expense.
-- Steps (all in one transaction):
--   1. Delete the existing OPEX transaction linked to the expense (if any).
--   2. Calculate the new running balance for the account.
--   3. Insert the updated transaction entry.
--
-- Used by: UpdateExpense use case
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.upsert_expense_transaction(
  p_expense_id   UUID,
  p_account_id   UUID,
  p_amount       NUMERIC,
  p_currency     TEXT,
  p_description  TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_running_balance NUMERIC;
BEGIN
  -- Step 1: Remove the old transaction for this expense (idempotent — safe if none exists)
  DELETE FROM public.financial_transactions
  WHERE reference_type = 'OPEX'
    AND reference_id = p_expense_id;

  -- Step 2: Calculate the new running balance for the target account.
  -- Running balance = sum of all INCOME - sum of all EXPENSE for this account.
  SELECT COALESCE(SUM(
    CASE WHEN type = 'INCOME' THEN amount ELSE -amount END
  ), 0) - p_amount  -- subtract the new expense to get the balance after this entry
  INTO v_running_balance
  FROM public.financial_transactions
  WHERE account_id = p_account_id;

  -- Step 3: Insert the new transaction entry.
  INSERT INTO public.financial_transactions
    (account_id, type, amount, running_balance, currency, reference_type, reference_id, description)
  VALUES
    (p_account_id, 'EXPENSE', p_amount, v_running_balance, p_currency, 'OPEX', p_expense_id, p_description);
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_expense_transaction(UUID, UUID, NUMERIC, TEXT, TEXT) TO authenticated;


-- ------------------------------------------------------------------------------
-- FUNCTION 2: delete_expense_full
--
-- Atomically deletes an expense AND its financial transaction from the ledger.
-- Steps (all in one transaction):
--   1. Delete all financial_transactions with reference_type='OPEX' for this expense.
--   2. Delete the expense record itself.
--
-- Used by: deleteExpenseAction Server Action
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_expense_full(p_expense_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Step 1: Remove financial ledger entry
  DELETE FROM public.financial_transactions
  WHERE reference_type = 'OPEX'
    AND reference_id = p_expense_id;

  -- Step 2: Remove the expense record
  DELETE FROM public.expenses
  WHERE id = p_expense_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_expense_full(UUID) TO authenticated;
