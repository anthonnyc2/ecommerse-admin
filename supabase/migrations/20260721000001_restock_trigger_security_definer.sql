-- supabase/migrations/20260721000001_restock_trigger_security_definer.sql
--
-- Fix: process_purchase_order_restock() runs as the calling role (authenticated)
-- when a Next.js Server Action updates purchase_orders.status. The trigger
-- inserts into public.inventory_lots, but inventory_lots has RLS enabled with
-- only a SELECT policy for `authenticated` and INSERT granted to
-- `postgres, service_role`. So the inner INSERT was rejected with
-- "new row violates row-level security policy for table 'inventory_lots'".
--
-- Root cause: the trigger function is `LANGUAGE plpgsql` WITHOUT
-- `SECURITY DEFINER`, unlike the sibling lot functions in 20260720000002
-- (cancel_sale_and_return_inventory, adjust_inventory_lot_aware,
-- adjust_inventory_negative) which are SECURITY DEFINER for exactly this
-- reason — they also write to inventory_lots / inventory_lot_allocations.
--
-- Fix: mark process_purchase_order_restock() SECURITY DEFINER and pin the
-- search_path so it runs as the function owner (postgres) and bypasses
-- the RLS block, while still constrained to the public schema.

CREATE OR REPLACE FUNCTION public.process_purchase_order_restock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
            VALUES (item.variant_id, 'RESTOCK', item.quantity_received, item.purchase_order_item_id)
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
$$;

GRANT EXECUTE ON FUNCTION public.process_purchase_order_restock()
    TO authenticated, service_role, postgres;

-- -----------------------------------------------------------------------------
-- Regression guard: introspection helper so an integration test can assert
-- SECURITY DEFINER is set on the trigger function. Without SECURITY DEFINER,
-- the trigger's INSERT into inventory_lots is rejected by RLS for authenticated
-- callers (the bug this migration fixes).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_function_security_definer(
    p_schema text,
    p_name   text
)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
    SELECT prosecdef
    FROM pg_proc
    WHERE pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = p_schema)
      AND proname = p_name
    LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.is_function_security_definer(text, text)
    TO authenticated, service_role, postgres;