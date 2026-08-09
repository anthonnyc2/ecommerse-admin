-- Fix: reverse_purchase_order_full reverted inventory but never touched
-- financial_transactions, even though it was designed and documented
-- (docs/architecture/CONTEXT.md §10.D) to revert "cualquier transacción
-- financiera asociada". Payments registered at order creation and/or at
-- receipt (ConfirmPurchaseReceipt) both use reference_type='PURCHASE_ORDER',
-- reference_id=<order id> — delete them all, same DELETE-only pattern
-- already used by cancel_sale_full and cancel_purchase_order_full (no
-- running_balance recalculation there either; this matches that convention).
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

    -- Revert every financial transaction tied to this order (initial
    -- purchase payment and/or shipping payment registered at receipt).
    DELETE FROM public.financial_transactions
    WHERE reference_type = 'PURCHASE_ORDER' AND reference_id = p_order_id;

    UPDATE public.purchase_orders
    SET status = 'REVERSED',
        reversed_at = now(),
        notes = COALESCE(notes || E'\n', '') || 'Reversado: ' || COALESCE(p_reason, 'Sin motivo especificado')
    WHERE id = p_order_id;

    RETURN jsonb_build_object('order_id', p_order_id, 'status', 'REVERSED', 'reversed_lots', v_reversed_count);
END;
$$;
