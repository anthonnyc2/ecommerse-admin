-- supabase/migrations/20260721000003_process_sale_inventory_security_definer.sql
--
-- Fix: process_sale_inventory() runs as the calling role (authenticated) when
-- a Next.js Server Action inserts into sale_items. The trigger:
--   1. SELECTs FOR UPDATE on inventory_lots (to lock rows FIFO)
--   2. INSERTs into inventory_lot_allocations
--   3. UPDATEs inventory_lots.remaining_quantity
--   4. UPDATEs inventory.stock
--   5. INSERTs into inventory_movements
--
-- inventory_lots and inventory_lot_allocations have RLS enabled with ONLY
-- a SELECT policy for `authenticated` (see 20260720000001_inventory_lots.sql
-- :83-86 — explicit design comment: "authenticated SELECT only; mutations go
-- through triggers / RPCs"). For SELECT FOR UPDATE, PostgreSQL requires an
-- applicable UPDATE/FOR-ALL policy; without one, the query silently returns
-- zero rows (no error). The FIFO loop sees no lots, v_remaining stays at
-- NEW.quantity, and the trigger raises 'No lots available (short by N)' at
-- line 39.
--
-- The sibling lot functions in 20260720000002_lot_triggers.sql are already
-- SECURITY DEFINER for exactly this reason (cancel_sale_and_return_inventory,
-- adjust_inventory_lot_aware, adjust_inventory_negative). process_sale_inventory
-- was missed — commit 1011e4e refactored its reference_id without adding the
-- flag. process_purchase_order_restock had the same gap and was fixed in
-- 20260721000001; this migration closes the parallel gap on the sale path.
--
-- Fix: mark process_sale_inventory() SECURITY DEFINER and pin search_path so
-- it runs as the function owner (postgres) and bypasses the SELECT-only RLS,
-- while staying constrained to the public schema. Internal GRANTs remain
-- unchanged because SECURITY DEFINER runs as the function owner which already
-- has ALL on these tables.

CREATE OR REPLACE FUNCTION public.process_sale_inventory()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_remaining integer := NEW.quantity;
    v_lot RECORD;
    v_take integer;
    v_movement_id uuid;
BEGIN
    IF (SELECT stock FROM public.inventory WHERE variant_id = NEW.variant_id) < NEW.quantity THEN
        RAISE EXCEPTION 'Insufficient stock for variant %', NEW.variant_id
            USING ERRCODE = 'check_violation';
    END IF;

    PERFORM public.ensure_legacy_lot(NEW.variant_id);

    FOR v_lot IN
        SELECT id, remaining_quantity
        FROM public.inventory_lots
        WHERE variant_id = NEW.variant_id
          AND remaining_quantity > 0
        ORDER BY received_at ASC, id ASC
        FOR UPDATE
    LOOP
        EXIT WHEN v_remaining <= 0;
        v_take := LEAST(v_lot.remaining_quantity, v_remaining);
        INSERT INTO public.inventory_lot_allocations (
            inventory_lot_id, sale_item_id, quantity,
            allocation_type, allocation_method
        )
        VALUES (v_lot.id, NEW.id, v_take, 'SALE', 'LIVE_FIFO');

        UPDATE public.inventory_lots
        SET remaining_quantity = remaining_quantity - v_take
        WHERE id = v_lot.id;

        v_remaining := v_remaining - v_take;
    END LOOP;

    IF v_remaining > 0 THEN
        RAISE EXCEPTION 'No lots available for variant % (short by %)', NEW.variant_id, v_remaining
            USING ERRCODE = 'check_violation';
    END IF;

    UPDATE public.inventory
    SET stock = stock - NEW.quantity, updated_at = now()
    WHERE variant_id = NEW.variant_id;

    INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id)
    VALUES (NEW.variant_id, 'SALE', NEW.quantity, NEW.sale_id)
    RETURNING id INTO v_movement_id;

    UPDATE public.inventory_lot_allocations
    SET inventory_movement_id = v_movement_id
    WHERE sale_item_id = NEW.id
      AND allocation_method = 'LIVE_FIFO'
      AND inventory_movement_id IS NULL;

    RETURN NEW;
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_sale_inventory()
    TO authenticated, service_role, postgres;