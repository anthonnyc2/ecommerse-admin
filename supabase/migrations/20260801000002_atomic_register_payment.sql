-- ==============================================================================
-- ATOMIC REGISTER SALE PAYMENT (POS parity)
-- Single transaction that locks the target sale, validates the new payment
-- (sale not cancelled, amount > 0, no overpay, BOB currency), inserts the
-- payment, updates amount_paid/payment_status, and writes the matching
-- INCOME row in financial_transactions. Recalculates the affected
-- account's running balance from the payment date.
--
-- Idempotency is enforced via `app_idempotency_keys` (see
-- 20260801000001_atomic_create_sale.sql) so a network retry from the POS
-- does not duplicate the payment.
--
-- Security: SECURITY DEFINER + SET search_path = public. EXECUTE granted
-- to authenticated and service_role only.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.register_sale_payment_full(
    p_idempotency_key TEXT,
    p_sale_id UUID,
    p_amount NUMERIC,
    p_method TEXT,
    p_note TEXT,
    p_account_id UUID,
    p_currency TEXT,
    p_created_at TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_existing public.app_idempotency_keys%ROWTYPE;
    v_status TEXT;
    v_total NUMERIC(15, 2);
    v_amount_paid NUMERIC(15, 2);
    v_pending NUMERIC(15, 2);
    v_new_amount_paid NUMERIC(15, 2);
    v_new_payment_status TEXT;
    v_payment_id UUID;
    v_method TEXT;
    v_default_currency TEXT;
BEGIN
    IF v_uid IS NULL AND COALESCE(auth.jwt() ->> 'role', '') <> 'service_role' THEN
        RAISE EXCEPTION 'register_sale_payment_full requires an authenticated user.'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    IF p_idempotency_key IS NULL OR length(p_idempotency_key) < 8 THEN
        RAISE EXCEPTION 'p_idempotency_key must be at least 8 characters.'
            USING ERRCODE = 'check_violation';
    END IF;

    -- Idempotency: return the cached response when the same key is replayed.
    SELECT * INTO v_existing
    FROM public.app_idempotency_keys
    WHERE key = p_idempotency_key
      AND kind = 'REGISTER_SALE_PAYMENT';

    IF FOUND THEN
        RETURN v_existing.response;
    END IF;

    IF p_sale_id IS NULL THEN
        RAISE EXCEPTION 'p_sale_id is required.'
            USING ERRCODE = 'check_violation';
    END IF;

    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE EXCEPTION 'Payment amount must be > 0.'
            USING ERRCODE = 'check_violation';
    END IF;

    IF p_account_id IS NULL THEN
        RAISE EXCEPTION 'Payment account_id is required.'
            USING ERRCODE = 'check_violation';
    END IF;

    IF p_currency IS NULL OR p_currency <> 'BOB' THEN
        RAISE EXCEPTION 'Only BOB payments are supported (got %).', p_currency
            USING ERRCODE = 'check_violation';
    END IF;

    v_method := COALESCE(NULLIF(trim(p_method), ''), 'Otro');
    v_default_currency := 'BOB';

    -- Lock the sale row for the duration of the transaction so concurrent
    -- abonos cannot race past the balance.
    SELECT status, total, amount_paid
      INTO v_status, v_total, v_amount_paid
    FROM public.sales
    WHERE id = p_sale_id
    FOR UPDATE;

    IF v_status IS NULL THEN
        RAISE EXCEPTION 'Sale % does not exist.', p_sale_id
            USING ERRCODE = 'no_data_found';
    END IF;

    IF v_status = 'CANCELLED' THEN
        RAISE EXCEPTION 'Sale % is cancelled; new payments are not allowed.', p_sale_id
            USING ERRCODE = 'check_violation';
    END IF;

    v_pending := ROUND((v_total - v_amount_paid)::NUMERIC, 2);
    IF p_amount > v_pending + 0.01 THEN
        RAISE EXCEPTION 'Payment (%) exceeds pending balance (%).',
            p_amount, v_pending
            USING ERRCODE = 'check_violation';
    END IF;

    -- Insert the payment.
    INSERT INTO public.payments (
        sale_id,
        amount,
        method,
        date,
        note,
        created_at
    )
    VALUES (
        p_sale_id,
        p_amount,
        v_method,
        COALESCE(p_created_at, NOW()),
        p_note,
        COALESCE(p_created_at, NOW())
    )
    RETURNING id INTO v_payment_id;

    -- Recalculate totals and status from the database, not the client.
    SELECT COALESCE(SUM(amount), 0)
      INTO v_new_amount_paid
    FROM public.payments
    WHERE sale_id = p_sale_id;

    IF v_new_amount_paid <= 0 THEN
        v_new_payment_status := 'PENDING';
    ELSIF v_new_amount_paid + 0.01 < v_total THEN
        v_new_payment_status := 'PARTIAL';
    ELSE
        v_new_payment_status := 'PAID';
    END IF;

    UPDATE public.sales
       SET amount_paid = v_new_amount_paid,
           payment_status = v_new_payment_status,
           updated_at = NOW()
     WHERE id = p_sale_id;

    -- Ledger entry.
    INSERT INTO public.financial_transactions (
        account_id,
        type,
        amount,
        running_balance,
        currency,
        reference_type,
        reference_id,
        description,
        created_at
    )
    VALUES (
        p_account_id,
        'INCOME',
        p_amount,
        0,
        v_default_currency,
        'SALE',
        p_sale_id,
        'Abono de Venta (Método: ' || v_method || ')',
        COALESCE(p_created_at, NOW())
    );

    PERFORM public.recalculate_account_balances(
        p_account_id,
        COALESCE(p_created_at, NOW())
    );

    INSERT INTO public.app_idempotency_keys (key, kind, sale_id, payment_id, response)
    VALUES (
        p_idempotency_key,
        'REGISTER_SALE_PAYMENT',
        p_sale_id,
        v_payment_id,
        jsonb_build_object(
            'payment_id', v_payment_id,
            'sale_id', p_sale_id,
            'amount', p_amount,
            'amount_paid', v_new_amount_paid,
            'payment_status', v_new_payment_status
        )
    );

    RETURN jsonb_build_object(
        'payment_id', v_payment_id,
        'sale_id', p_sale_id,
        'amount', p_amount,
        'amount_paid', v_new_amount_paid,
        'payment_status', v_new_payment_status
    );
END;
$$;

REVOKE ALL ON FUNCTION public.register_sale_payment_full(
    TEXT, UUID, NUMERIC, TEXT, TEXT, UUID, TEXT, TIMESTAMPTZ
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.register_sale_payment_full(
    TEXT, UUID, NUMERIC, TEXT, TEXT, UUID, TEXT, TIMESTAMPTZ
) TO authenticated, service_role;
