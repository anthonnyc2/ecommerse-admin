-- ==============================================================================
-- ATOMIC SALE CANCELLATION
-- Combines sale cancellation + financial ledger cleanup in a single DB transaction.
-- If any step fails, PostgreSQL automatically rolls back all changes.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.cancel_sale_full(p_sale_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Step 1: Cancel the sale and restore inventory stock.
  -- This calls the existing function which:
  --   a) Validates the sale exists and is not already cancelled
  --   b) Sets sale.status = 'CANCELLED'
  --   c) Restores stock for each item in inventory
  --   d) Inserts RETURN movements in inventory_movements
  PERFORM public.cancel_sale_and_return_inventory(p_sale_id);

  -- Step 2: Remove all financial transactions linked to this sale.
  -- This covers the initial payment AND any subsequent installments (abonos).
  -- Because we're inside the same plpgsql function, this is part of
  -- the same implicit transaction — if it fails, Step 1 is rolled back too.
  DELETE FROM public.financial_transactions
  WHERE reference_type = 'SALE'
    AND reference_id = p_sale_id;

END;
$$;

-- Grant execution permission to authenticated users (matches existing RLS pattern)
GRANT EXECUTE ON FUNCTION public.cancel_sale_full(UUID) TO authenticated;
