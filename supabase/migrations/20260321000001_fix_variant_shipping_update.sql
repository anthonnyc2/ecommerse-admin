-- ==========================================================
-- MIGRACIÓN: FIX VARIANT SHIPPING UPDATE
-- ==========================================================
-- Actualiza el trigger process_purchase_order_restock 
-- para que también actualice cost_eur, shipping_eur y 
-- cost_price_bs en la tabla product_variants al recibir el lote.
-- ==========================================================

CREATE OR REPLACE FUNCTION public.process_purchase_order_restock()
RETURNS TRIGGER AS $$
DECLARE
    item RECORD;
BEGIN
    -- Solo actuar cuando el status cambia a RECEIVED o PARTIAL
    -- y el status anterior era diferente (evitar re-triggers)
    IF NEW.status IN ('RECEIVED', 'PARTIAL')
       AND (OLD.status IS DISTINCT FROM NEW.status)
       AND OLD.status NOT IN ('RECEIVED', 'PARTIAL') THEN

        -- Calcular shipping_eur por unidad para distribuir proporcional
        -- Nota: si shipping_eur es NULL se aplica 0
        FOR item IN
            SELECT
                poi.variant_id,
                poi.quantity_received,
                poi.cost_eur,
                ROUND(
                    COALESCE(po.shipping_eur, 0) / NULLIF(
                        (SELECT SUM(quantity_ordered) FROM public.purchase_order_items WHERE purchase_order_id = poi.purchase_order_id),
                        0
                    ), 2
                ) AS shipping_per_unit_eur,
                po.exchange_rate
            FROM public.purchase_order_items poi
            JOIN public.purchase_orders po ON po.id = poi.purchase_order_id
            WHERE poi.purchase_order_id = NEW.id
              AND poi.quantity_received > 0
        LOOP
            -- 1. Incrementar stock en inventory
            INSERT INTO public.inventory (variant_id, stock, updated_at)
            VALUES (item.variant_id, item.quantity_received, NOW())
            ON CONFLICT (variant_id)
            DO UPDATE SET
                stock      = inventory.stock + EXCLUDED.stock,
                updated_at = NOW();

            -- 2. Actualizar cost_price_bs en el item con el costo final real
            UPDATE public.purchase_order_items
            SET cost_price_bs = ROUND((item.cost_eur + COALESCE(item.shipping_per_unit_eur, 0)) * item.exchange_rate, 2)
            WHERE purchase_order_id = NEW.id
              AND variant_id = item.variant_id;

            -- 3. Registrar movimiento RESTOCK en inventory_movements
            INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id)
            VALUES (item.variant_id, 'RESTOCK', item.quantity_received, NEW.id);

            -- 4. NUEVO: Actualizar la variante en sí para reflejar el último costo real
            UPDATE public.product_variants
            SET shipping_eur = COALESCE(item.shipping_per_unit_eur, 0),
                cost_eur = item.cost_eur,
                exchange_rate = item.exchange_rate,
                cost_price_bs = ROUND((item.cost_eur + COALESCE(item.shipping_per_unit_eur, 0)) * item.exchange_rate, 2),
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
