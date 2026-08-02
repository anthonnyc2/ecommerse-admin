-- ==============================================================================
-- ATOMIC CREATE SALE (POS parity)
-- Single transaction that creates a sale + its items + its initial payments
-- + the matching financial_transactions INCOME rows. Stock is handled by the
-- existing `process_sale_inventory` trigger (FIFO SECURITY DEFINER). No
-- application code should insert into sales/sale_items/payments/financial
-- transactions directly once this lands.
--
-- Idempotency is enforced via the `app_idempotency_keys` table so that a
-- network retry from the POS or admin does not duplicate the sale.
--
-- Security:
--   - SECURITY DEFINER + SET search_path = public (matches the convention
--     used by `cancel_sale_full`, `recalculate_account_balances`, and the
--     lot triggers).
--   - Revokes EXECUTE from PUBLIC and grants it only to authenticated and
--     service_role.
--   - Requires a non-null `auth.uid()` so anonymous calls are rejected.
-- ==============================================================================

-- ---------------------------------------------------------------------------
-- 1. Idempotency key store.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_idempotency_keys (
    key TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('CREATE_SALE', 'REGISTER_SALE_PAYMENT')),
    sale_id UUID REFERENCES public.sales(id) ON DELETE CASCADE,
    payment_id UUID REFERENCES public.payments(id) ON DELETE CASCADE,
    response JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days')
);

CREATE INDEX IF NOT EXISTS idx_app_idempotency_keys_sale_id
    ON public.app_idempotency_keys (sale_id);
CREATE INDEX IF NOT EXISTS idx_app_idempotency_keys_expires_at
    ON public.app_idempotency_keys (expires_at);

ALTER TABLE public.app_idempotency_keys ENABLE ROW LEVEL SECURITY;

-- Reads stay with the caller; writes are reserved for the SECURITY DEFINER
-- functions. This is the same pattern used by other ledger tables.
DROP POLICY IF EXISTS "Authenticated users can read idempotency keys"
    ON public.app_idempotency_keys;
CREATE POLICY "Authenticated users can read idempotency keys"
    ON public.app_idempotency_keys
    FOR SELECT
    TO authenticated
    USING (true);

-- ---------------------------------------------------------------------------
-- 2. create_sale_full
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_sale_full(
    p_idempotency_key TEXT,
    p_customer_id UUID,
    p_discount NUMERIC,
    p_shipping NUMERIC,
    p_tags TEXT[],
    p_note TEXT,
    p_created_at TIMESTAMPTZ,
    p_items JSONB,
    p_payments JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_existing public.app_idempotency_keys%ROWTYPE;
    v_sale_id UUID;
    v_item JSONB;
    v_payment JSONB;
    v_items_count INT;
    v_payments_count INT;
    v_subtotal NUMERIC(15, 2) := 0;
    v_line_subtotal NUMERIC(15, 2);
    v_total NUMERIC(15, 2);
    v_amount_paid NUMERIC(15, 2) := 0;
    v_payment_status TEXT;
    v_sale_items JSONB := '[]'::JSONB;
    v_sale_payments JSONB := '[]'::JSONB;
    v_sale_item_id UUID;
    v_payment_id UUID;
    v_variant_id UUID;
    v_quantity INT;
    v_price NUMERIC(15, 2);
    v_account_id UUID;
    v_currency TEXT;
    v_amount NUMERIC(15, 2);
    v_method TEXT;
    v_payment_note TEXT;
    v_min_date TIMESTAMPTZ := NULL;
    v_default_currency TEXT;
BEGIN
    IF v_uid IS NULL AND COALESCE(auth.jwt() ->> 'role', '') <> 'service_role' THEN
        RAISE EXCEPTION 'create_sale_full requires an authenticated user.'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    IF p_idempotency_key IS NULL OR length(p_idempotency_key) < 8 THEN
        RAISE EXCEPTION 'p_idempotency_key must be at least 8 characters.'
            USING ERRCODE = 'check_violation';
    END IF;

    -- Idempotency: if the key already maps to a sale, return the cached
    -- response so a network retry does not duplicate the operation.
    SELECT * INTO v_existing
    FROM public.app_idempotency_keys
    WHERE key = p_idempotency_key
      AND kind = 'CREATE_SALE';

    IF FOUND THEN
        RETURN v_existing.response;
    END IF;

    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
        RAISE EXCEPTION 'p_items must be a JSON array.'
            USING ERRCODE = 'check_violation';
    END IF;
    v_items_count := jsonb_array_length(p_items);
    IF v_items_count = 0 THEN
        RAISE EXCEPTION 'A sale must contain at least one item.'
            USING ERRCODE = 'check_violation';
    END IF;

    IF p_payments IS NULL OR jsonb_typeof(p_payments) <> 'array' THEN
        RAISE EXCEPTION 'p_payments must be a JSON array.'
            USING ERRCODE = 'check_violation';
    END IF;
    v_payments_count := jsonb_array_length(p_payments);

    IF p_tags IS NULL OR array_length(p_tags, 1) IS NULL OR array_length(p_tags, 1) = 0 THEN
        RAISE EXCEPTION 'At least one sale tag is required.'
            USING ERRCODE = 'check_violation';
    END IF;

    IF p_discount IS NULL OR p_discount < 0 THEN
        RAISE EXCEPTION 'Discount cannot be negative.'
            USING ERRCODE = 'check_violation';
    END IF;

    IF p_shipping IS NULL OR p_shipping < 0 THEN
        RAISE EXCEPTION 'Shipping cannot be negative.'
            USING ERRCODE = 'check_violation';
    END IF;

    -- First pass: validate items + accumulate subtotal
    FOR v_item IN
        SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_variant_id := (v_item ->> 'variant_id')::UUID;
        v_quantity := (v_item ->> 'quantity')::INT;
        v_price := (v_item ->> 'price')::NUMERIC;

        IF v_variant_id IS NULL THEN
            RAISE EXCEPTION 'Item variant_id is required.'
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_quantity IS NULL OR v_quantity <= 0 THEN
            RAISE EXCEPTION 'Item quantity must be > 0 (variant %).', v_variant_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_price IS NULL OR v_price < 0 THEN
            RAISE EXCEPTION 'Item price must be >= 0 (variant %).', v_variant_id
                USING ERRCODE = 'check_violation';
        END IF;

        v_line_subtotal := ROUND((v_price * v_quantity)::NUMERIC, 2);
        v_subtotal := v_subtotal + v_line_subtotal;
    END LOOP;

    IF p_discount > v_subtotal THEN
        RAISE EXCEPTION 'Discount (%) cannot exceed the items subtotal (%).',
            p_discount, v_subtotal
            USING ERRCODE = 'check_violation';
    END IF;

    v_total := ROUND((v_subtotal - p_discount + p_shipping)::NUMERIC, 2);
    IF v_total < 0 THEN
        RAISE EXCEPTION 'Total cannot be negative.'
            USING ERRCODE = 'check_violation';
    END IF;

    -- Second pass: validate payments and accumulate amount_paid.
    -- Each payment must reference a BOB account so the ledger stays
    -- consistent with the documented contract.
    FOR v_payment IN
        SELECT * FROM jsonb_array_elements(p_payments)
    LOOP
        v_account_id := (v_payment ->> 'account_id')::UUID;
        v_amount := (v_payment ->> 'amount')::NUMERIC;
        v_method := COALESCE(v_payment ->> 'method', 'Otro');
        v_payment_note := v_payment ->> 'note';
        v_currency := COALESCE(v_payment ->> 'currency', 'BOB');

        IF v_account_id IS NULL THEN
            RAISE EXCEPTION 'Payment account_id is required.'
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_amount IS NULL OR v_amount <= 0 THEN
            RAISE EXCEPTION 'Payment amount must be > 0.'
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_currency <> 'BOB' THEN
            RAISE EXCEPTION 'Only BOB payments are supported (got %).', v_currency
                USING ERRCODE = 'check_violation';
        END IF;

        v_amount_paid := v_amount_paid + v_amount;
    END LOOP;

    IF v_amount_paid > v_total THEN
        RAISE EXCEPTION 'Payments total (%) exceeds sale total (%).',
            v_amount_paid, v_total
            USING ERRCODE = 'check_violation';
    END IF;

    -- Compute payment_status in SQL so neither client can drift.
    IF v_amount_paid <= 0 THEN
        v_payment_status := 'PENDING';
    ELSIF v_amount_paid + 0.01 < v_total THEN
        v_payment_status := 'PARTIAL';
    ELSE
        v_payment_status := 'PAID';
    END IF;

    -- Pick the default currency from the first BOB account; we already
    -- asserted that every payment is BOB, so this is a single value.
    v_default_currency := 'BOB';

    -- Create the sale header.
    INSERT INTO public.sales (
        customer_id,
        total,
        discount,
        shipping,
        tags,
        note,
        payment_method,
        payment_status,
        amount_paid,
        status,
        created_at
    )
    VALUES (
        p_customer_id,
        v_total,
        p_discount,
        p_shipping,
        p_tags,
        p_note,
        CASE WHEN v_payments_count > 0 THEN 'Otro' ELSE 'Crédito' END,
        v_payment_status,
        v_amount_paid,
        'COMPLETED',
        COALESCE(p_created_at, NOW())
    )
    RETURNING id INTO v_sale_id;

    -- Items. The AFTER INSERT trigger `process_sale_inventory` will lock
    -- FIFO lots, decrement stock, and write `inventory_movements`. We do
    -- not re-implement that here.
    FOR v_item IN
        SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_variant_id := (v_item ->> 'variant_id')::UUID;
        v_quantity := (v_item ->> 'quantity')::INT;
        v_price := (v_item ->> 'price')::NUMERIC;

        INSERT INTO public.sale_items (
            sale_id,
            variant_id,
            quantity,
            price,
            cost_price,
            created_at
        )
        VALUES (
            v_sale_id,
            v_variant_id,
            v_quantity,
            v_price,
            COALESCE(
                (SELECT pv.cost_price_bs FROM public.product_variants pv WHERE pv.id = v_variant_id),
                0
            ),
            COALESCE(p_created_at, NOW())
        )
        RETURNING id INTO v_sale_item_id;

        v_sale_items := v_sale_items || jsonb_build_array(
            jsonb_build_object('id', v_sale_item_id, 'variant_id', v_variant_id)
        );
    END LOOP;

    -- Payments + ledger.
    FOR v_payment IN
        SELECT * FROM jsonb_array_elements(p_payments)
    LOOP
        v_account_id := (v_payment ->> 'account_id')::UUID;
        v_amount := (v_payment ->> 'amount')::NUMERIC;
        v_method := COALESCE(v_payment ->> 'method', 'Otro');
        v_payment_note := v_payment ->> 'note';

        INSERT INTO public.payments (
            sale_id,
            amount,
            method,
            date,
            note,
            created_at
        )
        VALUES (
            v_sale_id,
            v_amount,
            v_method,
            COALESCE(p_created_at, NOW()),
            v_payment_note,
            COALESCE(p_created_at, NOW())
        )
        RETURNING id INTO v_payment_id;

        v_sale_payments := v_sale_payments || jsonb_build_array(
            jsonb_build_object('id', v_payment_id, 'account_id', v_account_id, 'amount', v_amount)
        );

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
            v_account_id,
            'INCOME',
            v_amount,
            -- running_balance will be recomputed below
            0,
            v_default_currency,
            'SALE',
            v_sale_id,
            'Cobro inicial de Venta (Método: ' || v_method || ')',
            COALESCE(p_created_at, NOW())
        );

        -- Track the minimum date that needs balance recalc.
        IF v_min_date IS NULL OR COALESCE(p_created_at, NOW()) < v_min_date THEN
            v_min_date := COALESCE(p_created_at, NOW());
        END IF;
    END LOOP;

    -- Optional shipping expense if a shipping account is provided via the
    -- first payment's metadata, but the documented contract keeps shipping
    -- outside the payments array. Shipping expense creation is left to the
    -- RegisterSale use case on the client when needed; we still validate
    -- shipping >= 0 above.

    -- Recalculate running balances for every account touched.
    PERFORM public.recalculate_account_balances(
        (v_pay_elem ->> 'account_id')::UUID,
        v_min_date
    )
    FROM jsonb_array_elements(p_payments) AS v_pay_elem;

    -- Persist the response under the idempotency key.
    INSERT INTO public.app_idempotency_keys (key, kind, sale_id, response)
    VALUES (
        p_idempotency_key,
        'CREATE_SALE',
        v_sale_id,
        jsonb_build_object(
            'sale_id', v_sale_id,
            'total', v_total,
            'discount', p_discount,
            'shipping', p_shipping,
            'amount_paid', v_amount_paid,
            'payment_status', v_payment_status,
            'items', v_sale_items,
            'payments', v_sale_payments
        )
    );

    RETURN jsonb_build_object(
        'sale_id', v_sale_id,
        'total', v_total,
        'discount', p_discount,
        'shipping', p_shipping,
        'amount_paid', v_amount_paid,
        'payment_status', v_payment_status,
        'items', v_sale_items,
        'payments', v_sale_payments
    );
END;
$$;

REVOKE ALL ON FUNCTION public.create_sale_full(
    TEXT, UUID, NUMERIC, NUMERIC, TEXT[], TEXT, TIMESTAMPTZ, JSONB, JSONB
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_sale_full(
    TEXT, UUID, NUMERIC, NUMERIC, TEXT[], TEXT, TIMESTAMPTZ, JSONB, JSONB
) TO authenticated, service_role;
