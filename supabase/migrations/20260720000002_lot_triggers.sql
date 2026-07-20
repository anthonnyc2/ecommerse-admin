-- supabase/migrations/20260720000002_lot_triggers.sql
-- Replaces existing process_purchase_order_restock, process_sale_inventory,
-- cancel_sale_and_return_inventory, and atomic positive adjustment path with
-- FIFO lot-aware equivalents. Atomicity is preserved by replacing the
-- trigger body rather than adding new triggers.

-- =========================================================================
-- 1. Restock: insert movement → insert lot → update aggregate inventory
-- =========================================================================
CREATE OR REPLACE FUNCTION public.process_purchase_order_restock()
RETURNS TRIGGER AS $$
DECLARE
    item RECORD;
    v_movement_id uuid;
    v_shipping_per_unit numeric;
BEGIN
    IF NEW.status IN ('RECEIVED', 'PARTIAL')
       AND (OLD.status IS DISTINCT FROM NEW.status)
       AND OLD.status NOT IN ('RECEIVED', 'PARTIAL') THEN

        FOR item IN
            SELECT
                poi.id           AS purchase_order_item_id,
                poi.variant_id,
                poi.quantity_received,
                poi.cost_eur,
                COALESCE(po.shipping_eur, 0) / NULLIF(
                    (SELECT SUM(quantity_ordered) FROM public.purchase_order_items WHERE purchase_order_id = poi.purchase_order_id),
                    0
                ) AS shipping_per_unit_eur,
                po.exchange_rate,
                po.id AS purchase_order_id
            FROM public.purchase_order_items poi
            JOIN public.purchase_orders po ON po.id = poi.purchase_order_id
            WHERE poi.purchase_order_id = NEW.id
              AND poi.quantity_received > 0
        LOOP
            INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id)
            VALUES (item.variant_id, 'RESTOCK', item.quantity_received, NEW.id)
            RETURNING id INTO v_movement_id;

            v_shipping_per_unit := COALESCE(item.shipping_per_unit_eur, 0);
            UPDATE public.purchase_order_items
            SET cost_price_bs = (item.cost_eur + v_shipping_per_unit) * item.exchange_rate
            WHERE id = item.purchase_order_item_id;

            INSERT INTO public.inventory_lots (
                variant_id, source_movement_id, purchase_order_item_id,
                origin_type, initial_quantity, remaining_quantity,
                unit_cost_bs, received_at
            )
            VALUES (
                item.variant_id,
                v_movement_id,
                item.purchase_order_item_id,
                'ORDER',
                item.quantity_received,
                item.quantity_received,
                (item.cost_eur + v_shipping_per_unit) * item.exchange_rate,
                COALESCE(NEW.received_date::timestamptz, now())
            );

            INSERT INTO public.inventory (variant_id, stock, updated_at)
            VALUES (item.variant_id, item.quantity_received, now())
            ON CONFLICT (variant_id)
            DO UPDATE SET stock = inventory.stock + EXCLUDED.stock, updated_at = now();
        END LOOP;

        IF NEW.received_date IS NULL THEN
            NEW.received_date := CURRENT_DATE;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Re-attach trigger if it was dropped in an earlier migration.
DROP TRIGGER IF EXISTS after_purchase_order_status_update ON public.purchase_orders;
CREATE TRIGGER after_purchase_order_status_update
    BEFORE UPDATE ON public.purchase_orders
    FOR EACH ROW EXECUTE PROCEDURE public.process_purchase_order_restock();

-- =========================================================================
-- 2. Sale: FIFO consumption of lots for each sale_item row.
-- =========================================================================
CREATE OR REPLACE FUNCTION public.process_sale_inventory()
RETURNS TRIGGER AS $$
DECLARE
    v_remaining integer := NEW.quantity;
    v_lot RECORD;
    v_take integer;
    v_movement_id uuid;
BEGIN
    -- Guard: aggregate stock must be sufficient.
    IF (SELECT stock FROM public.inventory WHERE variant_id = NEW.variant_id) < NEW.quantity THEN
        RAISE EXCEPTION 'Insufficient stock for variant %', NEW.variant_id
            USING ERRCODE = 'check_violation';
    END IF;

    -- Lock oldest available lots FIFO. SKIP LOCKED is intentionally avoided.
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

DROP TRIGGER IF EXISTS after_sale_item_insert ON public.sale_items;
CREATE TRIGGER after_sale_item_insert
    AFTER INSERT ON public.sale_items
    FOR EACH ROW EXECUTE PROCEDURE public.process_sale_inventory();

-- =========================================================================
-- 3. Cancel sale: restore quantity to original lots, mark allocations reversed.
-- =========================================================================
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
    v_remaining integer;
    v_lot RECORD;
BEGIN
    SELECT status INTO v_status FROM sales WHERE id = sale_uuid;
    IF v_status IS NULL THEN RAISE EXCEPTION 'Sale % does not exist.', sale_uuid; END IF;
    IF v_status = 'CANCELLED' THEN RAISE EXCEPTION 'Sale % is already cancelled.', sale_uuid; END IF;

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
        SELECT initial_quantity - (SELECT COALESCE(SUM(quantity), 0)
                                    FROM public.inventory_lot_allocations a2
                                    WHERE a2.inventory_lot_id = public.inventory_lots.id
                                      AND a2.id <> v_alloc.id
                                      AND a2.reversed_at IS NULL)
        INTO v_remaining
        FROM public.inventory_lots
        WHERE id = v_alloc.inventory_lot_id;

        IF v_remaining + v_alloc.quantity > (SELECT initial_quantity FROM public.inventory_lots WHERE id = v_alloc.inventory_lot_id) THEN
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

-- =========================================================================
-- 4. Positive / negative adjustment helpers (RPCs called by SupabaseInventoryRepository).
-- =========================================================================
CREATE OR REPLACE FUNCTION public.adjust_inventory_lot_aware(
    p_variant_id uuid,
    p_quantity integer,
    p_unit_cost_bs numeric DEFAULT 0,
    p_note text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_movement_id uuid;
    v_lot_id uuid;
BEGIN
    IF p_quantity = 0 THEN
        RAISE EXCEPTION 'Adjustment quantity cannot be zero';
    END IF;

    INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id)
    VALUES (p_variant_id, 'ADJUSTMENT', abs(p_quantity),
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

GRANT EXECUTE ON FUNCTION public.adjust_inventory_lot_aware(uuid, integer, numeric, text) TO authenticated, service_role, postgres;
GRANT EXECUTE ON FUNCTION public.adjust_inventory_negative(uuid, integer, uuid) TO authenticated, service_role, postgres;

-- =========================================================================
-- 5. Constraint trigger: enforce sale_item quantity == active allocations.
-- =========================================================================
CREATE OR REPLACE FUNCTION public.check_sale_item_allocation_sum()
RETURNS TRIGGER AS $$
DECLARE
    v_sale_item_id uuid;
    v_allocated integer;
    v_expected integer;
BEGIN
    v_sale_item_id := COALESCE(NEW.sale_item_id, OLD.sale_item_id);

    SELECT quantity INTO v_expected
    FROM public.sale_items
    WHERE id = v_sale_item_id;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    SELECT COALESCE(SUM(quantity), 0) INTO v_allocated
    FROM public.inventory_lot_allocations
    WHERE sale_item_id = v_sale_item_id
      AND reversed_at IS NULL;

    IF v_allocated <> v_expected THEN
        RAISE EXCEPTION 'Allocation ledger diverges from sale_item.quantity for sale_item %', v_sale_item_id
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_check_sale_item_allocation_sum
    AFTER INSERT OR UPDATE OR DELETE ON public.inventory_lot_allocations
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE PROCEDURE public.check_sale_item_allocation_sum();
