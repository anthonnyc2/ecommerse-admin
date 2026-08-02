-- ==============================================================================
-- UPDATE SALE CUSTOMER (POS parity)
-- Replaces the direct `UPDATE sales SET customer_id = ...` path used by the
-- admin panel with a small SECURITY DEFINER function so we can reject
-- changes on cancelled sales and centralize the rule.
--
-- Security: SECURITY DEFINER + SET search_path = public. EXECUTE granted
-- to authenticated and service_role only.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.update_sale_customer(
    p_sale_id UUID,
    p_customer_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_status TEXT;
BEGIN
    IF v_uid IS NULL AND COALESCE(auth.jwt() ->> 'role', '') <> 'service_role' THEN
        RAISE EXCEPTION 'update_sale_customer requires an authenticated user.'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    IF p_sale_id IS NULL THEN
        RAISE EXCEPTION 'p_sale_id is required.'
            USING ERRCODE = 'check_violation';
    END IF;

    SELECT status
      INTO v_status
    FROM public.sales
    WHERE id = p_sale_id
    FOR UPDATE;

    IF v_status IS NULL THEN
        RAISE EXCEPTION 'Sale % does not exist.', p_sale_id
            USING ERRCODE = 'no_data_found';
    END IF;

    IF v_status = 'CANCELLED' THEN
        RAISE EXCEPTION 'Sale % is cancelled; customer cannot be changed.', p_sale_id
            USING ERRCODE = 'check_violation';
    END IF;

    UPDATE public.sales
       SET customer_id = p_customer_id,
           updated_at = NOW()
     WHERE id = p_sale_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_sale_customer(UUID, UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.update_sale_customer(UUID, UUID)
    TO authenticated, service_role;
