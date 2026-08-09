-- ==============================================================================
-- REVERSE PURCHASE ORDER RECEIPT
-- Undoes a RECEIVED/PARTIAL purchase order's inventory + financial impact in a
-- single DB transaction (same SECURITY DEFINER pattern as cancel_sale_full /
-- process_purchase_order_restock). Never touches products/product_variants —
-- unlike cancelling a still-PENDING order, a RECEIVED order's catalog is
-- treated as "live" and out of scope for automatic deletion.
--
-- Scope, by design (confirmed with the business):
--   - If ANY unit from this order's lots has already been consumed (sold, or
--     drawn by a manual adjustment via FIFO), the reversal is BLOCKED
--     entirely. No partial reversal. The operator must resolve the conflict
--     (e.g. cancel the sale) and retry.
--   - On success, the order moves to a new terminal status: REVERSED.
-- ==============================================================================

ALTER TABLE public.purchase_orders ADD COLUMN reversed_at timestamptz;

-- ------------------------------------------------------------------------------
-- 1. Read-only helper: which lots of this order have been at least partially
--    consumed. Used both as the UI pre-flight check (friendlier error message)
--    and, re-run under lock, as the actual safety guard inside the RPC below.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_purchase_order_consumed_lots(p_order_id uuid)
RETURNS TABLE (
    purchase_order_item_id  uuid,
    variant_id              uuid,
    variant_sku             text,
    lot_id                  uuid,
    initial_quantity        integer,
    remaining_quantity      integer,
    consumed_quantity       integer
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT
        poi.id,
        poi.variant_id,
        pv.sku,
        il.id,
        il.initial_quantity,
        il.remaining_quantity,
        il.initial_quantity - il.remaining_quantity
    FROM public.purchase_order_items poi
    JOIN public.inventory_lots il ON il.purchase_order_item_id = poi.id
    JOIN public.product_variants pv ON pv.id = poi.variant_id
    WHERE poi.purchase_order_id = p_order_id
      AND il.remaining_quantity < il.initial_quantity;
$$;

REVOKE ALL ON FUNCTION public.get_purchase_order_consumed_lots(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_purchase_order_consumed_lots(uuid)
    TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 2. reverse_purchase_order_full
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reverse_purchase_order_full(
    p_order_id uuid,
    p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_status public.purchase_order_status;
    v_conflict_detail text;
    v_lot RECORD;
    v_reversed_count int := 0;
BEGIN
    SELECT status INTO v_status FROM public.purchase_orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'El pedido % no existe.', p_order_id USING ERRCODE = 'no_data_found';
    END IF;
    IF v_status NOT IN ('RECEIVED', 'PARTIAL') THEN
        RAISE EXCEPTION 'El pedido % no se puede revertir desde el estado %.', p_order_id, v_status
            USING ERRCODE = 'check_violation';
    END IF;

    -- Safety guard, re-checked here under the row lock above — the real
    -- protection boundary, not just the TS-layer pre-flight check.
    SELECT string_agg(
        pv.sku || ': ' || (il.initial_quantity - il.remaining_quantity) || ' unidad(es) consumida(s)',
        '; '
    )
    INTO v_conflict_detail
    FROM public.purchase_order_items poi
    JOIN public.inventory_lots il ON il.purchase_order_item_id = poi.id
    JOIN public.product_variants pv ON pv.id = poi.variant_id
    WHERE poi.purchase_order_id = p_order_id
      AND il.remaining_quantity < il.initial_quantity;

    IF v_conflict_detail IS NOT NULL THEN
        RAISE EXCEPTION 'No se puede revertir el pedido %: hay unidades ya consumidas — %',
            p_order_id, v_conflict_detail
            USING ERRCODE = 'check_violation';
    END IF;

    -- Lock every lot this order created before mutating anything.
    FOR v_lot IN
        SELECT il.id, il.variant_id, il.initial_quantity, poi.id AS purchase_order_item_id
        FROM public.inventory_lots il
        JOIN public.purchase_order_items poi ON poi.id = il.purchase_order_item_id
        WHERE poi.purchase_order_id = p_order_id
        FOR UPDATE OF il
    LOOP
        UPDATE public.inventory
        SET stock = stock - v_lot.initial_quantity, updated_at = now()
        WHERE variant_id = v_lot.variant_id;

        INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id)
        VALUES (v_lot.variant_id, 'REVERSAL', -v_lot.initial_quantity, v_lot.purchase_order_item_id);

        -- Safe to delete outright: the guard above already proved
        -- remaining_quantity = initial_quantity, so any allocation rows
        -- still pointing at this lot must already be reversed (inert) —
        -- an active, unreversed allocation would have reduced
        -- remaining_quantity, which would have tripped the guard.
        DELETE FROM public.inventory_lot_allocations WHERE inventory_lot_id = v_lot.id;
        DELETE FROM public.inventory_lots WHERE id = v_lot.id;

        v_reversed_count := v_reversed_count + 1;
    END LOOP;

    UPDATE public.purchase_order_items
    SET quantity_received = 0
    WHERE purchase_order_id = p_order_id;

    UPDATE public.purchase_orders
    SET status = 'REVERSED',
        reversed_at = now(),
        notes = COALESCE(notes || E'\n', '') || 'Reversado: ' || COALESCE(p_reason, 'Sin motivo especificado')
    WHERE id = p_order_id;

    RETURN jsonb_build_object('order_id', p_order_id, 'status', 'REVERSED', 'reversed_lots', v_reversed_count);
END;
$$;

REVOKE ALL ON FUNCTION public.reverse_purchase_order_full(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reverse_purchase_order_full(uuid, text)
    TO authenticated, service_role;
