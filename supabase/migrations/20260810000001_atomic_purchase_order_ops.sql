-- ==============================================================================
-- ATOMIC PURCHASE ORDER OPERATIONS
-- Collapses the multi-step application-level writes for creating, editing and
-- cancelling a purchase order ("pedido") into single-transaction RPCs, matching
-- the house pattern already used by create_sale_full / cancel_sale_full.
--
-- Fixes:
--   - Orphan products/variants left behind when a CSV-imported order's payment
--     fails (only the order itself was rolled back before).
--   - Financial transaction silently lost when editing a pedido if the
--     replacement payment fails (old transaction was deleted before the new
--     one was validated).
--   - General lack of atomicity: several sequential Supabase calls glued by
--     partial try/catch compensation in application code.
--
-- Also adds provenance tracking (`created_via_purchase_order_id`) so that
-- cancelling a still-PENDING order can safely offer to remove the
-- products/variants it created, without touching anything created or used
-- elsewhere.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Provenance columns
-- ------------------------------------------------------------------------------
ALTER TABLE public.products
    ADD COLUMN created_via_purchase_order_id uuid
        REFERENCES public.purchase_orders(id) ON DELETE SET NULL;

ALTER TABLE public.product_variants
    ADD COLUMN created_via_purchase_order_id uuid
        REFERENCES public.purchase_orders(id) ON DELETE SET NULL;

-- ------------------------------------------------------------------------------
-- 2. Read-only helper: which products/variants would be removed if the caller
--    cancels this (still PENDING) order with catalog cleanup enabled. Used by
--    the UI to preview the effect before the user confirms.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_purchase_order_catalog_candidates(p_order_id uuid)
RETURNS TABLE (
    variant_id   uuid,
    variant_sku  text,
    product_id   uuid,
    product_name text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT pv.id, pv.sku, p.id, p.name
    FROM public.purchase_order_items poi
    JOIN public.product_variants pv ON pv.id = poi.variant_id
    JOIN public.products p ON p.id = pv.product_id
    WHERE poi.purchase_order_id = p_order_id
      AND pv.created_via_purchase_order_id = p_order_id
      AND NOT EXISTS (
          SELECT 1 FROM public.purchase_order_items other
          WHERE other.variant_id = pv.id AND other.purchase_order_id <> p_order_id
      );
$$;

REVOKE ALL ON FUNCTION public.get_purchase_order_catalog_candidates(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_purchase_order_catalog_candidates(uuid)
    TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 3. create_purchase_order_full
--    p_items:    [{ variant_id, quantity_ordered, cost_eur }]
--    p_payments: [{ account_id, amount, currency, exchange_rate, description }]
--
--    Note: the order id is always DB-generated here. A caller that needs to
--    tag products/variants it created upstream with
--    created_via_purchase_order_id (ImportPurchaseOrderCsv) must do so via a
--    follow-up UPDATE *after* this call returns the real order id — that
--    column has a FK to purchase_orders(id), so it can't be set before the
--    order row exists.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_purchase_order_full(
    p_collection_id uuid,
    p_supplier text,
    p_order_date date,
    p_exchange_rate numeric,
    p_shipping_eur numeric,
    p_notes text,
    p_items jsonb,
    p_payments jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order_id uuid;
    v_item jsonb;
    v_payment jsonb;
    v_variant_id uuid;
    v_quantity_ordered int;
    v_cost_eur numeric;
    v_account_id uuid;
    v_amount numeric;
    v_currency text;
    v_exchange_rate numeric;
    v_current_balance numeric;
    v_new_balance numeric;
BEGIN
    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Debes agregar al menos un producto al pedido.'
            USING ERRCODE = 'check_violation';
    END IF;

    IF p_payments IS NOT NULL AND jsonb_typeof(p_payments) <> 'array' THEN
        RAISE EXCEPTION 'p_payments must be a JSON array.' USING ERRCODE = 'check_violation';
    END IF;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
        v_variant_id := (v_item ->> 'variant_id')::uuid;
        v_quantity_ordered := (v_item ->> 'quantity_ordered')::int;
        v_cost_eur := (v_item ->> 'cost_eur')::numeric;

        IF v_variant_id IS NULL THEN
            RAISE EXCEPTION 'Item variant_id is required.' USING ERRCODE = 'check_violation';
        END IF;
        IF v_quantity_ordered IS NULL OR v_quantity_ordered <= 0 THEN
            RAISE EXCEPTION 'Item quantity_ordered must be > 0 (variant %).', v_variant_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_cost_eur IS NULL OR v_cost_eur < 0 THEN
            RAISE EXCEPTION 'Item cost_eur must be >= 0 (variant %).', v_variant_id
                USING ERRCODE = 'check_violation';
        END IF;
    END LOOP;

    INSERT INTO public.purchase_orders (
        collection_id, supplier, order_date, shipping_eur, exchange_rate, notes, status
    ) VALUES (
        p_collection_id, p_supplier, p_order_date, p_shipping_eur, p_exchange_rate, p_notes, 'PENDING'
    )
    RETURNING id INTO v_order_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
        INSERT INTO public.purchase_order_items (
            purchase_order_id, variant_id, quantity_ordered, quantity_received, cost_eur, cost_price_bs
        ) VALUES (
            v_order_id,
            (v_item ->> 'variant_id')::uuid,
            (v_item ->> 'quantity_ordered')::int,
            0,
            (v_item ->> 'cost_eur')::numeric,
            0
        );
    END LOOP;

    IF p_payments IS NOT NULL AND jsonb_array_length(p_payments) > 0 THEN
        FOR v_payment IN SELECT * FROM jsonb_array_elements(p_payments) LOOP
            v_account_id := (v_payment ->> 'account_id')::uuid;
            v_amount := (v_payment ->> 'amount')::numeric;
            v_currency := COALESCE(v_payment ->> 'currency', 'BOB');
            v_exchange_rate := NULLIF(v_payment ->> 'exchange_rate', '')::numeric;

            IF v_account_id IS NULL THEN
                RAISE EXCEPTION 'Payment account_id is required.' USING ERRCODE = 'check_violation';
            END IF;
            IF v_amount IS NULL OR v_amount <= 0 THEN
                RAISE EXCEPTION 'Payment amount must be > 0.' USING ERRCODE = 'check_violation';
            END IF;

            SELECT running_balance INTO v_current_balance
            FROM public.financial_transactions
            WHERE account_id = v_account_id
            ORDER BY created_at DESC, id DESC
            LIMIT 1;
            v_current_balance := COALESCE(v_current_balance, 0);

            IF v_current_balance < v_amount THEN
                RAISE EXCEPTION
                    'Fondos insuficientes: Estás intentando registrar una salida de % pero el saldo disponible es de solo %.',
                    v_amount, v_current_balance
                    USING ERRCODE = 'check_violation';
            END IF;

            v_new_balance := v_current_balance - v_amount;

            INSERT INTO public.financial_transactions (
                account_id, type, amount, running_balance, currency,
                reference_type, reference_id, exchange_rate, description
            ) VALUES (
                v_account_id, 'EXPENSE', v_amount, v_new_balance, v_currency,
                'PURCHASE_ORDER', v_order_id, v_exchange_rate,
                COALESCE(v_payment ->> 'description', 'Pago de productos - Pedido a ' || COALESCE(p_supplier, 'Proveedor'))
            );
        END LOOP;
    END IF;

    RETURN jsonb_build_object('order_id', v_order_id);
END;
$$;

REVOKE ALL ON FUNCTION public.create_purchase_order_full(
    uuid, text, date, numeric, numeric, text, jsonb, jsonb
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_purchase_order_full(
    uuid, text, date, numeric, numeric, text, jsonb, jsonb
) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 4. update_purchase_order_full — same shape, only touches PENDING orders.
--    Mirrors current UpdatePurchaseOrder semantics: payments are only
--    replaced when p_payments is a non-empty array; omitting it leaves the
--    existing financial transaction(s) untouched.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_purchase_order_full(
    p_order_id uuid,
    p_collection_id uuid,
    p_supplier text,
    p_order_date date,
    p_exchange_rate numeric,
    p_shipping_eur numeric,
    p_notes text,
    p_items jsonb,
    p_payments jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_updated_rows int;
    v_item jsonb;
    v_payment jsonb;
    v_variant_id uuid;
    v_quantity_ordered int;
    v_cost_eur numeric;
    v_account_id uuid;
    v_amount numeric;
    v_currency text;
    v_exchange_rate numeric;
    v_current_balance numeric;
    v_new_balance numeric;
BEGIN
    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Debes agregar al menos un producto al pedido.'
            USING ERRCODE = 'check_violation';
    END IF;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
        v_variant_id := (v_item ->> 'variant_id')::uuid;
        v_quantity_ordered := (v_item ->> 'quantity_ordered')::int;
        v_cost_eur := (v_item ->> 'cost_eur')::numeric;

        IF v_variant_id IS NULL THEN
            RAISE EXCEPTION 'Item variant_id is required.' USING ERRCODE = 'check_violation';
        END IF;
        IF v_quantity_ordered IS NULL OR v_quantity_ordered <= 0 THEN
            RAISE EXCEPTION 'Item quantity_ordered must be > 0 (variant %).', v_variant_id
                USING ERRCODE = 'check_violation';
        END IF;
        IF v_cost_eur IS NULL OR v_cost_eur < 0 THEN
            RAISE EXCEPTION 'Item cost_eur must be >= 0 (variant %).', v_variant_id
                USING ERRCODE = 'check_violation';
        END IF;
    END LOOP;

    UPDATE public.purchase_orders
    SET collection_id = p_collection_id,
        supplier = p_supplier,
        order_date = p_order_date,
        exchange_rate = p_exchange_rate,
        shipping_eur = p_shipping_eur,
        notes = p_notes
    WHERE id = p_order_id AND status = 'PENDING';

    GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
    IF v_updated_rows = 0 THEN
        RAISE EXCEPTION 'El pedido % no existe o ya no está en estado PENDING.', p_order_id
            USING ERRCODE = 'check_violation';
    END IF;

    DELETE FROM public.purchase_order_items WHERE purchase_order_id = p_order_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
        INSERT INTO public.purchase_order_items (
            purchase_order_id, variant_id, quantity_ordered, quantity_received, cost_eur, cost_price_bs
        ) VALUES (
            p_order_id,
            (v_item ->> 'variant_id')::uuid,
            (v_item ->> 'quantity_ordered')::int,
            0,
            (v_item ->> 'cost_eur')::numeric,
            0
        );
    END LOOP;

    IF p_payments IS NOT NULL AND jsonb_array_length(p_payments) > 0 THEN
        DELETE FROM public.financial_transactions
        WHERE reference_type = 'PURCHASE_ORDER' AND reference_id = p_order_id;

        FOR v_payment IN SELECT * FROM jsonb_array_elements(p_payments) LOOP
            v_account_id := (v_payment ->> 'account_id')::uuid;
            v_amount := (v_payment ->> 'amount')::numeric;
            v_currency := COALESCE(v_payment ->> 'currency', 'BOB');
            v_exchange_rate := NULLIF(v_payment ->> 'exchange_rate', '')::numeric;

            IF v_account_id IS NULL THEN
                RAISE EXCEPTION 'Payment account_id is required.' USING ERRCODE = 'check_violation';
            END IF;
            IF v_amount IS NULL OR v_amount <= 0 THEN
                RAISE EXCEPTION 'Payment amount must be > 0.' USING ERRCODE = 'check_violation';
            END IF;

            SELECT running_balance INTO v_current_balance
            FROM public.financial_transactions
            WHERE account_id = v_account_id
            ORDER BY created_at DESC, id DESC
            LIMIT 1;
            v_current_balance := COALESCE(v_current_balance, 0);

            IF v_current_balance < v_amount THEN
                RAISE EXCEPTION
                    'Fondos insuficientes: Estás intentando registrar una salida de % pero el saldo disponible es de solo %.',
                    v_amount, v_current_balance
                    USING ERRCODE = 'check_violation';
            END IF;

            v_new_balance := v_current_balance - v_amount;

            INSERT INTO public.financial_transactions (
                account_id, type, amount, running_balance, currency,
                reference_type, reference_id, exchange_rate, description
            ) VALUES (
                v_account_id, 'EXPENSE', v_amount, v_new_balance, v_currency,
                'PURCHASE_ORDER', p_order_id, v_exchange_rate,
                COALESCE(v_payment ->> 'description', 'Pago de productos (Editado) - Pedido a ' || COALESCE(p_supplier, 'Proveedor'))
            );
        END LOOP;
    END IF;

    RETURN jsonb_build_object('order_id', p_order_id);
END;
$$;

REVOKE ALL ON FUNCTION public.update_purchase_order_full(
    uuid, uuid, text, date, numeric, numeric, text, jsonb, jsonb
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_purchase_order_full(
    uuid, uuid, text, date, numeric, numeric, text, jsonb, jsonb
) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 5. cancel_purchase_order_full — only for PENDING orders.
--    p_delete_catalog = false: same behaviour as today (soft cancel, keeps
--      items as history, removes the linked financial transaction).
--    p_delete_catalog = true: hard-deletes the order (items included, since
--      purchase_order_items.variant_id is ON DELETE RESTRICT and a cancelled
--      order can't keep referencing a variant about to be removed), then
--      removes any product/variant created exclusively by this order and not
--      referenced by any other purchase order.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_purchase_order_full(
    p_order_id uuid,
    p_delete_catalog boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_status public.purchase_order_status;
    v_safe_variant_ids uuid[];
    v_candidate_product_ids uuid[];
BEGIN
    SELECT status INTO v_status FROM public.purchase_orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'El pedido % no existe.', p_order_id USING ERRCODE = 'no_data_found';
    END IF;
    IF v_status <> 'PENDING' THEN
        RAISE EXCEPTION 'El pedido % no está en estado PENDING (estado actual: %).', p_order_id, v_status
            USING ERRCODE = 'check_violation';
    END IF;

    DELETE FROM public.financial_transactions
    WHERE reference_type = 'PURCHASE_ORDER' AND reference_id = p_order_id;

    IF NOT p_delete_catalog THEN
        UPDATE public.purchase_orders SET status = 'CANCELLED' WHERE id = p_order_id;
        RETURN jsonb_build_object('order_id', p_order_id, 'status', 'CANCELLED', 'catalog_deleted', false);
    END IF;

    -- Capture candidates BEFORE deleting the order: the FK is ON DELETE SET
    -- NULL, so created_via_purchase_order_id would already be wiped by the
    -- time we'd otherwise query for it below.
    SELECT array_agg(DISTINCT pv.id) INTO v_safe_variant_ids
    FROM public.purchase_order_items poi
    JOIN public.product_variants pv ON pv.id = poi.variant_id
    WHERE poi.purchase_order_id = p_order_id
      AND pv.created_via_purchase_order_id = p_order_id
      AND NOT EXISTS (
          SELECT 1 FROM public.purchase_order_items other
          WHERE other.variant_id = pv.id AND other.purchase_order_id <> p_order_id
      );

    SELECT array_agg(DISTINCT p.id) INTO v_candidate_product_ids
    FROM public.products p
    WHERE p.created_via_purchase_order_id = p_order_id;

    DELETE FROM public.purchase_order_items WHERE purchase_order_id = p_order_id;
    DELETE FROM public.purchase_orders WHERE id = p_order_id;

    IF v_safe_variant_ids IS NOT NULL THEN
        DELETE FROM public.inventory WHERE variant_id = ANY(v_safe_variant_ids);
        DELETE FROM public.product_variants WHERE id = ANY(v_safe_variant_ids);
    END IF;

    IF v_candidate_product_ids IS NOT NULL THEN
        DELETE FROM public.products p
        WHERE p.id = ANY(v_candidate_product_ids)
          AND NOT EXISTS (SELECT 1 FROM public.product_variants pv WHERE pv.product_id = p.id);
    END IF;

    RETURN jsonb_build_object(
        'order_id', p_order_id,
        'status', 'DELETED',
        'catalog_deleted', true,
        'deleted_variant_count', COALESCE(array_length(v_safe_variant_ids, 1), 0)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_purchase_order_full(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_purchase_order_full(uuid, boolean)
    TO authenticated, service_role;
