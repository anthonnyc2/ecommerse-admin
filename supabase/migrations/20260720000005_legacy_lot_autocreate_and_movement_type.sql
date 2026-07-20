-- supabase/migrations/20260720000005_legacy_lot_autocreate_and_movement_type.sql
--
-- Two surgical fixes that preserve backward compatibility with the pre-FIFO
-- test suite while keeping the new ledger authoritative:
--
-- 1) public.ensure_legacy_lot(variant_id) creates a LEGACY lot for a variant
--    that has aggregate inventory stock but zero inventory_lots rows. Called
--    from process_sale_inventory and adjust_inventory_negative before their
--    FIFO loops so pre-existing stock (seeded via raw INSERTs or imported
--    before the FIFO ledger existed) can still be sold or adjusted.
--
-- 2) public.adjust_inventory_lot_aware gains an optional p_movement_type
--    parameter (default 'ADJUSTMENT') so callers that historically created
--    RESTOCK movements via the old updateStock path keep that classification.

-- =========================================================================
-- 1. Helper: synthesize a LEGACY lot for variants with stock but no lots.
-- =========================================================================
CREATE OR REPLACE FUNCTION public.ensure_legacy_lot(p_variant_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_stock integer;
    v_has_lots boolean;
    v_anchor uuid;
BEGIN
    SELECT stock INTO v_stock
    FROM public.inventory
    WHERE variant_id = p_variant_id;
    IF v_stock IS NULL OR v_stock <= 0 THEN
        RETURN;
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.inventory_lots
        WHERE variant_id = p_variant_id AND remaining_quantity > 0
    ) INTO v_has_lots;
    IF v_has_lots THEN
        RETURN;
    END IF;

    SELECT id INTO v_anchor
    FROM public.inventory_movements
    WHERE variant_id = p_variant_id
    ORDER BY created_at ASC
    LIMIT 1;

    IF v_anchor IS NULL THEN
        -- No movements at all: synthesize a phantom movement so the FK holds.
        INSERT INTO public.inventory_movements (variant_id, type, quantity)
        VALUES (p_variant_id, 'ADJUSTMENT', v_stock)
        RETURNING id INTO v_anchor;
    END IF;

    INSERT INTO public.inventory_lots (
        variant_id, source_movement_id, origin_type,
        initial_quantity, remaining_quantity, unit_cost_bs, received_at
    )
    VALUES (
        p_variant_id, v_anchor, 'LEGACY',
        v_stock, v_stock, 0,
        '1970-01-01 00:00:00+00'
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_legacy_lot(uuid) TO authenticated, service_role, postgres;

-- =========================================================================
-- 2. Ensure FIFO loops in sale and adjustment triggers find a lot to consume.
-- =========================================================================
CREATE OR REPLACE FUNCTION public.process_sale_inventory()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.adjust_inventory_negative(
    p_variant_id uuid,
    p_quantity integer,
    p_movement_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_remaining integer := p_quantity;
    v_take integer;
    v_lot RECORD;
BEGIN
    PERFORM public.ensure_legacy_lot(p_variant_id);

    FOR v_lot IN
        SELECT id, remaining_quantity
        FROM public.inventory_lots
        WHERE variant_id = p_variant_id AND remaining_quantity > 0
        ORDER BY received_at ASC, id ASC
        FOR UPDATE
    LOOP
        EXIT WHEN v_remaining <= 0;
        v_take := LEAST(v_lot.remaining_quantity, v_remaining);
        INSERT INTO public.inventory_lot_allocations (
            inventory_lot_id, inventory_movement_id, quantity,
            allocation_type, allocation_method
        )
        VALUES (v_lot.id, p_movement_id, v_take, 'ADJUSTMENT', 'ADJUSTMENT_FIFO');
        UPDATE public.inventory_lots
        SET remaining_quantity = remaining_quantity - v_take
        WHERE id = v_lot.id;
        v_remaining := v_remaining - v_take;
    END LOOP;

    IF v_remaining > 0 THEN
        RAISE EXCEPTION 'Adjustment leaves variant % short by % units', p_variant_id, v_remaining
            USING ERRCODE = 'check_violation';
    END IF;

    UPDATE public.inventory
    SET stock = stock - p_quantity, updated_at = now()
    WHERE variant_id = p_variant_id;
END;
$$;

-- =========================================================================
-- 3. Restock variant for adjust_inventory_lot_aware so callers can request
--    RESTOCK classification. Default remains 'ADJUSTMENT' for back-compat.
-- =========================================================================
CREATE OR REPLACE FUNCTION public.adjust_inventory_lot_aware(
    p_variant_id uuid,
    p_quantity integer,
    p_unit_cost_bs numeric DEFAULT 0,
    p_note text DEFAULT NULL,
    p_movement_type text DEFAULT 'ADJUSTMENT'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_movement_id uuid;
    v_lot_id uuid;
    v_type text;
BEGIN
    IF p_quantity = 0 THEN
        RAISE EXCEPTION 'Adjustment quantity cannot be zero';
    END IF;

    v_type := CASE
        WHEN p_movement_type IN ('RESTOCK', 'ADJUSTMENT') THEN p_movement_type
        ELSE 'ADJUSTMENT'
    END;

    INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id)
    VALUES (p_variant_id, v_type::public.movement_type, abs(p_quantity),
            CASE WHEN p_note IS NULL THEN gen_random_uuid() ELSE NULL END)
    RETURNING id INTO v_movement_id;

    IF p_quantity > 0 THEN
        INSERT INTO public.inventory_lots (
            variant_id, source_movement_id, origin_type,
            initial_quantity, remaining_quantity, unit_cost_bs
        )
        VALUES (
            p_variant_id, v_movement_id, 'ADJUSTMENT',
            p_quantity, p_quantity, p_unit_cost_bs
        )
        RETURNING id INTO v_lot_id;

        INSERT INTO public.inventory (variant_id, stock, updated_at)
        VALUES (p_variant_id, p_quantity, now())
        ON CONFLICT (variant_id)
        DO UPDATE SET stock = inventory.stock + EXCLUDED.stock, updated_at = now();
    ELSE
        v_lot_id := NULL;
        PERFORM public.adjust_inventory_negative(p_variant_id, abs(p_quantity), v_movement_id);
    END IF;

    RETURN v_lot_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.adjust_inventory_lot_aware(uuid, integer, numeric, text, text) TO authenticated, service_role, postgres;

-- =========================================================================
-- 4. Restore the aggregate-stock CHECK constraint trigger so negative
--    aggregate stock still aborts. Bound to the inventory table so the
--    trigger function can read NEW.variant_id / OLD.variant_id directly.
-- =========================================================================
CREATE OR REPLACE FUNCTION public.check_inventory_stock_not_negative()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.stock < 0 THEN
        RAISE EXCEPTION 'check_stock_not_negative: inventory.stock would go negative for variant %', NEW.variant_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_non_negative_stock ON public.inventory;
CREATE TRIGGER trg_enforce_non_negative_stock
    BEFORE UPDATE OF stock ON public.inventory
    FOR EACH ROW
    WHEN (NEW.stock < 0)
    EXECUTE PROCEDURE public.check_inventory_stock_not_negative();

GRANT EXECUTE ON FUNCTION public.check_inventory_stock_not_negative() TO postgres;