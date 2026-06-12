-- RPC function to recalculate running balances for a financial account
-- This replaces the N+1 query pattern with a single efficient SQL function

CREATE OR REPLACE FUNCTION recalculate_account_balances(
  p_account_id UUID,
  p_from_date TIMESTAMPTZ DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_starting_balance DECIMAL(15,2) := 0;
  v_day_before TIMESTAMPTZ;
  v_prior_balance DECIMAL(15,2);
BEGIN
  -- If from_date is provided, calculate the starting balance from the day before
  IF p_from_date IS NOT NULL THEN
    v_day_before := p_from_date - INTERVAL '1 day';
    v_day_before := DATE_TRUNC('day', v_day_before) + INTERVAL '23 hours 59 minutes 59 seconds 999 milliseconds';
    
    SELECT running_balance
    INTO v_prior_balance
    FROM financial_transactions
    WHERE account_id = p_account_id
      AND created_at <= v_day_before
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Use COALESCE to ensure we have 0 if no prior transactions exist
    v_starting_balance := COALESCE(v_prior_balance, 0);
  END IF;
  
  -- Update all transactions with their running balances using a window function
  WITH ordered_transactions AS (
    SELECT 
      id,
      amount,
      type,
      created_at,
      COALESCE(
        SUM(
          CASE 
            WHEN type = 'INCOME' THEN amount
            WHEN type = 'EXPENSE' THEN -amount
            ELSE 0
          END
        ) OVER (ORDER BY created_at ASC, id ASC),
        0
      ) as calculated_balance
    FROM financial_transactions
    WHERE account_id = p_account_id
      AND (p_from_date IS NULL OR created_at >= p_from_date)
  )
  UPDATE financial_transactions ft
  SET running_balance = v_starting_balance + ot.calculated_balance
  FROM ordered_transactions ot
  WHERE ft.id = ot.id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION recalculate_account_balances(UUID, TIMESTAMPTZ) TO authenticated;
