-- supabase/migrations/20260720000006_fix_cancel_lot_capacity_check.sql
--
-- The original cancel_sale_and_return_inventory computes the lot's
-- "headroom" as `initial_quantity - SUM(other active allocations excluding
-- the current one)`. That expression is a measure of how much the lot
-- COULD hold if no allocations were active — it doesn't include the
-- current allocation's already-consumed capacity. Combined with the
-- comparison `headroom + v_alloc.quantity > initial_quantity`, the
-- function aborts on virtually every legitimate reversal because
-- `headroom + current_allocation` exceeds `initial_quantity` for any lot
-- that has more than one allocation row.
--
-- Correct check: restoring the allocation brings `remaining_quantity` from
-- its current value up by `v_alloc.quantity`. The constraint is simply
-- that the new `remaining_quantity` does not exceed `initial_quantity`.

CREATE OR REPLACE FUNCTION public.cancel_sale_and_return_inventory(sale_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_status text;
    v_total_units integer;
    v_movement_id uuid;
    v_alloc RECORD;
    v_initial integer;
    v_current_remaining integer;
    v_lot RECORD;
BEGIN
    SELECT status INTO v_status FROM public.sales WHERE id = sale_uuid;
    IF v_status IS NULL THEN
        RAISE EXCEPTION 'Sale % does not exist.', sale_uuid;
    END IF;
    IF v_status = 'CANCELLED' THEN
        RAISE EXCEPTION 'Sale % is already cancelled.', sale_uuid;
    END IF;

    SELECT COALESCE(SUM(quantity), 0) INTO v_total_units
    FROM sale_items WHERE sale_id = sale_uuid;
    IF v_total_units <> (SELECT COALESCE(SUM(quantity), 0) FROM public.inventory_lot_allocations
                          WHERE sale_item_id IN (SELECT id FROM sale_items WHERE sale_id = sale_uuid)
                            AND reversed_at IS NULL) THEN
        RAISE EXCEPTION 'Cannot cancel sale %: allocation ledger diverges from sale items.', sale_uuid
            USING ERRCODE = 'check_violation';
    END IF;

    FOR v_alloc IN
        SELECT id, inventory_lot_id, quantity
        FROM public.inventory_lot_allocations
        WHERE sale_item_id IN (SELECT id FROM sale_items WHERE sale_id = sale_uuid)
          AND reversed_at IS NULL
        ORDER BY id
        FOR UPDATE
    LOOP
        SELECT initial_quantity, remaining_quantity
        INTO v_initial, v_current_remaining
        FROM public.inventory_lots
        WHERE id = v_alloc.inventory_lot_id;

        IF v_current_remaining + v_alloc.quantity > v_initial THEN
            RAISE EXCEPTION 'Lot % cannot absorb reversal of % units (would exceed initial quantity).',
                v_alloc.inventory_lot_id, v_alloc.quantity
                USING ERRCODE = 'check_violation';
        END IF;

        UPDATE public.inventory_lots
        SET remaining_quantity = remaining_quantity + v_alloc.quantity
        WHERE id = v_alloc.inventory_lot_id;

        UPDATE public.inventory_lot_allocations
        SET reversed_at = now()
        WHERE id = v_alloc.id;
    END LOOP;

    UPDATE public.inventory i
    SET stock = stock + si.qty, updated_at = now()
    FROM (SELECT variant_id, SUM(quantity) AS qty
          FROM sale_items WHERE sale_id = sale_uuid GROUP BY variant_id) si
    WHERE i.variant_id = si.variant_id;

    FOR v_lot IN
        SELECT variant_id, SUM(quantity) AS qty
        FROM sale_items WHERE sale_id = sale_uuid GROUP BY variant_id
    LOOP
        INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id)
        VALUES (v_lot.variant_id, 'RETURN', v_lot.qty, sale_uuid);
    END LOOP;

    UPDATE sales SET status = 'CANCELLED' WHERE id = sale_uuid;
END;
$$;

GRANT EXECUTE ON FUNCTION public.cancel_sale_and_return_inventory(uuid) TO authenticated, service_role, postgres;

-- =========================================================================
-- Schema-wide grants matching the project convention so any new ledger
-- tables inherit default access from the roles that need them.
-- =========================================================================
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON TABLES TO postgres, service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON SEQUENCES TO postgres, service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT ON TABLES TO anon;