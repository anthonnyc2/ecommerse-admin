-- ==============================================================================
-- ATOMIC EXPENSE OPERATIONS UPDATE
--
-- Problem: upsert_expense_transaction wasn't taking the date of the expense into 
-- account, meaning retroactive expenses got today's date in the ledger.
--
-- Solution: Drop old function and recreate it with p_created_at parameter.
-- ==============================================================================

DROP FUNCTION IF EXISTS public.upsert_expense_transaction(UUID, UUID, NUMERIC, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.upsert_expense_transaction(
  p_expense_id   UUID,
  p_account_id   UUID,
  p_amount       NUMERIC,
  p_currency     TEXT,
  p_description  TEXT,
  p_created_at   TIMESTAMP WITH TIME ZONE DEFAULT now()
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

  -- Step 2: Calculate the new running balance for the target account up to the point of insertion.
  -- The backend will recalculate all running balances after this if it's inserted in the past.
  SELECT COALESCE(SUM(
    CASE WHEN type = 'INCOME' THEN amount ELSE -amount END
  ), 0) - p_amount
  INTO v_running_balance
  FROM public.financial_transactions
  WHERE account_id = p_account_id
    AND created_at <= p_created_at;

  -- Step 3: Insert the new transaction entry.
  INSERT INTO public.financial_transactions
    (account_id, type, amount, running_balance, currency, reference_type, reference_id, description, created_at)
  VALUES
    (p_account_id, 'EXPENSE', p_amount, v_running_balance, p_currency, 'OPEX', p_expense_id, p_description, p_created_at);
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_expense_transaction(UUID, UUID, NUMERIC, TEXT, TEXT, TIMESTAMP WITH TIME ZONE) TO authenticated;
