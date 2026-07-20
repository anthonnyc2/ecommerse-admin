-- supabase/migrations/20260720000007_skip_allocation_check_for_cancelled_sales.sql
--
-- The CONSTRAINT TRIGGER trg_check_sale_item_allocation_sum fires at
-- COMMIT for every INSERT/UPDATE/DELETE on inventory_lot_allocations. It
-- asserts SUM(quantity WHERE reversed_at IS NULL) = sale_item.quantity.
--
-- For a normal sale, that's correct (1 sale_item → 1 LIVE_FIFO allocation,
-- both 1). For a CANCELLED sale, the cancel function marks every
-- allocation's reversed_at. At COMMIT, the SUM is 0 but sale_item.quantity
-- is still 1 — the check fails and the cancel RPC aborts.
--
-- Fix: skip the check when the parent sale is already CANCELLED, since
-- the deviation is the expected terminal state of a cancel.

CREATE OR REPLACE FUNCTION public.check_sale_item_allocation_sum()
RETURNS TRIGGER AS $$
DECLARE
    v_sale_id uuid;
    v_sale_status text;
    v_allocated integer;
    v_expected integer;
BEGIN
    SELECT si.sale_id INTO v_sale_id
    FROM public.sale_items si
    WHERE si.id = COALESCE(NEW.sale_item_id, OLD.sale_item_id);

    IF v_sale_id IS NULL THEN
        RETURN NULL;
    END IF;

    SELECT s.status INTO v_sale_status
    FROM public.sales s
    WHERE s.id = v_sale_id;

    IF v_sale_status = 'CANCELLED' THEN
        RETURN NULL;
    END IF;

    SELECT quantity INTO v_expected
    FROM public.sale_items
    WHERE id = COALESCE(NEW.sale_item_id, OLD.sale_item_id);

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    SELECT COALESCE(SUM(quantity), 0) INTO v_allocated
    FROM public.inventory_lot_allocations
    WHERE sale_item_id = COALESCE(NEW.sale_item_id, OLD.sale_item_id)
      AND reversed_at IS NULL;

    IF v_allocated <> v_expected THEN
        RAISE EXCEPTION 'Allocation ledger diverges from sale_item.quantity for sale_item %', COALESCE(NEW.sale_item_id, OLD.sale_item_id)
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger is unchanged (it already exists from migration 20260720000002).
-- Schema-wide grants matching the project convention.
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON TABLES TO postgres, service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON SEQUENCES TO postgres, service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT ON TABLES TO anon;