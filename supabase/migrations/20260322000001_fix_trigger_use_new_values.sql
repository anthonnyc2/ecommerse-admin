-- ==========================================================
-- MIGRACIÓN: FIX TRIGGER USE NEW VALUES
-- ==========================================================
-- Refina el trigger process_purchase_order_restock 
-- para que use los valores de NEW directamente en lugar de 
-- hacer un JOIN con la tabla purchase_orders.
-- Esto es necesario porque en un trigger BEFORE UPDATE, 
-- el JOIN consulta los valores VIEJOS de la tabla.
-- ==========================================================

CREATE OR REPLACE FUNCTION public.process_purchase_order_restock()
RETURNS TRIGGER AS $$
DECLARE
    item RECORD;
    total_ordered_units integer;
BEGIN
    -- Solo actuar cuando el status cambia a RECEIVED o PARTIAL
    -- y el status anterior era diferente (evitar re-triggers)
    IF NEW.status IN ('RECEIVED', 'PARTIAL')
       AND (OLD.status IS DISTINCT FROM NEW.status)
       AND OLD.status NOT IN ('RECEIVED', 'PARTIAL') THEN

        -- 1. Obtener el total de unidades pedidas para el prorrateo
        SELECT SUM(quantity_ordered) 
        INTO total_ordered_units 
        FROM public.purchase_order_items 
        WHERE purchase_order_id = NEW.id;

        -- 2. Iterar items para actualizar stock y costos
        FOR item IN
            SELECT
                poi.variant_id,
                poi.quantity_received,
                poi.cost_eur,
                ROUND(
                    COALESCE(NEW.shipping_eur, 0) / NULLIF(total_ordered_units, 0),
                    2
                ) AS shipping_per_unit_eur
            FROM public.purchase_order_items poi
            WHERE poi.purchase_order_id = NEW.id
              AND poi.quantity_received > 0
        LOOP
            -- A. Incrementar stock en inventory
            INSERT INTO public.inventory (variant_id, stock, updated_at)
            VALUES (item.variant_id, item.quantity_received, NOW())
            ON CONFLICT (variant_id)
            DO UPDATE SET
                stock      = inventory.stock + EXCLUDED.stock,
                updated_at = NOW();

            -- B. Actualizar cost_price_bs en el item con el costo final real
            -- Usamos NEW.exchange_rate y NEW.shipping_eur (via item.shipping_per_unit_eur)
            UPDATE public.purchase_order_items
            SET cost_price_bs = ROUND((item.cost_eur + COALESCE(item.shipping_per_unit_eur, 0)) * NEW.exchange_rate, 2)
            WHERE purchase_order_id = NEW.id
              AND variant_id = item.variant_id;

            -- C. Registrar movimiento RESTOCK en inventory_movements
            INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id)
            VALUES (item.variant_id, 'RESTOCK', item.quantity_received, NEW.id);

            -- D. Actualizar la variante en sí para reflejar el último costo real
            UPDATE public.product_variants
            SET shipping_eur = COALESCE(item.shipping_per_unit_eur, 0),
                cost_eur = item.cost_eur,
                exchange_rate = NEW.exchange_rate,
                cost_price_bs = ROUND((item.cost_eur + COALESCE(item.shipping_per_unit_eur, 0)) * NEW.exchange_rate, 2),
                updated_at = NOW()
            WHERE id = item.variant_id;
        END LOOP;

        -- Actualizar received_date si no estaba seteado
        IF NEW.received_date IS NULL THEN
            NEW.received_date := CURRENT_DATE;
        END IF;

    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
