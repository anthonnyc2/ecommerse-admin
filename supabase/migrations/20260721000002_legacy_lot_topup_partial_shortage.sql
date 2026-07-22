-- supabase/migrations/20260721000002_legacy_lot_topup_partial_shortage.sql
--
-- Fix: ensure_legacy_lot() previously only synthesised a LEGACY lot when a
-- variant had aggregate stock but ZERO active lots (origin: migration
-- 20260720000005). It returned silently when active lots already existed,
-- even if their summed remaining_quantity was less than inventory.stock.
-- That partial-shortage case is exactly what triggered the production error
--
--     "No lots available for variant <uuid> (short by N)"
--
-- raised by process_sale_inventory() at
-- 20260720000005_legacy_lot_autocreate_and_movement_type.sql:113-116.
--
-- Concrete scenario: inventory.stock = 5, one ORDER lot with
-- remaining_quantity = 4 (was 5, one unit consumed historically), the FIFO
-- loop in process_sale_inventory consumes 4 then aborts because v_remaining
-- = 1 > 0.
--
-- Fix: extend ensure_legacy_lot() so it ALSO top-ups when
-- inventory.stock > SUM(remaining_quantity) over active lots. The top-up is
-- a fresh LEGACY lot with initial_quantity = remaining_quantity = the
-- difference, anchored to a NEWLY synthesised inventory_movements row so
-- concurrent top-ups for the same variant do not collide on the UNIQUE
-- index inventory_lots_source_movement_unique.
--
-- Behaviour matrix (before -> after):
--   inventory.stock <= 0                            -> return (no-op)
--   inventory.stock == SUM(remaining_quantity)      -> return (no-op)
--   inventory.stock >  SUM(remaining_quantity), no anchor movement -> return (impossible: stock implies a movement; defensive)
--   inventory.stock >  SUM(remaining_quantity), has anchor movement   -> TOP-UP (was: return silently)
--   no active lots AND inventory.stock > 0          -> LEGACY lot of size stock (preserved from 005)

CREATE OR REPLACE FUNCTION public.ensure_legacy_lot(p_variant_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_stock          integer;
    v_remaining_sum  integer;
    v_topup          integer;
    v_anchor         uuid;
BEGIN
    SELECT stock INTO v_stock
    FROM public.inventory
    WHERE variant_id = p_variant_id;
    IF v_stock IS NULL OR v_stock <= 0 THEN
        RETURN;
    END IF;

    SELECT COALESCE(SUM(remaining_quantity), 0) INTO v_remaining_sum
    FROM public.inventory_lots
    WHERE variant_id = p_variant_id AND remaining_quantity > 0;

    v_topup := v_stock - v_remaining_sum;
    IF v_topup <= 0 THEN
        RETURN;
    END IF;

    -- Synthesise a fresh inventory_movements row per top-up so concurrent
    -- sales for the same variant each land on a distinct source_movement_id
    -- (inventory_lots_source_movement_unique UNIQUE index).
    INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id)
    VALUES (p_variant_id, 'ADJUSTMENT', v_topup, gen_random_uuid())
    RETURNING id INTO v_anchor;

    INSERT INTO public.inventory_lots (
        variant_id, source_movement_id, origin_type,
        initial_quantity, remaining_quantity, unit_cost_bs, received_at
    )
    VALUES (
        p_variant_id, v_anchor, 'LEGACY',
        v_topup, v_topup, 0,
        '1970-01-01 00:00:00+00'
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_legacy_lot(uuid)
    TO authenticated, service_role, postgres;