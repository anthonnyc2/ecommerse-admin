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
