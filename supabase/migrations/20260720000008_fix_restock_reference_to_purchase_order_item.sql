-- supabase/migrations/20260720000008_fix_restock_reference_to_purchase_order_item.sql
--
-- Fix: process_purchase_order_restock trigger was writing purchase_orders.id into
-- inventory_movements.reference_id instead of purchase_order_items.id. The FIFO
-- ledger (collection_roi view, inventory_lots.purchase_order_item_id FK chain)
-- depends on reference_id pointing to a specific line item so that recovery can
-- be attributed to the correct purchase_order → collection.
--
-- This migration:
--   1. Replaces the trigger function so future RESTOCK movements store the
--      purchase_order_items.id that the trigger is already iterating over.
--   2. Backfills reference_id for existing RESTOCK movements whose reference_id
--      currently points to purchase_orders.id, mapping them to the matching
--      purchase_order_items.id by (variant_id, purchase_order_id).
--
-- Backfill safety: the UPDATE only touches rows where the current reference_id
-- resolves to a purchase_orders row AND a matching purchase_order_items row
-- exists for the same variant. Any RESTOCK that genuinely has no matching item
-- (legacy data) is left untouched and can be addressed separately.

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
$$ LANGUAGE plpgsql;

-- Backfill: re-point RESTOCK movements whose reference_id currently holds
-- purchase_orders.id. Join on (variant_id, purchase_order_id) to land on the
-- matching purchase_order_items row for that line.
UPDATE public.inventory_movements im
SET reference_id = poi.id
FROM public.purchase_orders po
JOIN public.purchase_order_items poi
  ON poi.purchase_order_id = po.id
WHERE im.type = 'RESTOCK'
  AND im.reference_id = po.id
  AND poi.variant_id = im.variant_id;

-- Schema-wide grants matching the project convention so the new trigger
-- function inherits default access from the roles that need it.
GRANT EXECUTE ON FUNCTION public.process_purchase_order_restock()
    TO authenticated, service_role, postgres;