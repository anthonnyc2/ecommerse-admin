-- ==========================================================
-- MIGRACIÓN: FIX VISTA collection_roi
-- Excluye órdenes CANCELLED del cálculo de inversión y ROI
-- ==========================================================

-- Necesario hacer DROP porque PostgreSQL no permite cambiar
-- el orden/nombres de columnas con CREATE OR REPLACE VIEW
DROP VIEW IF EXISTS public.collection_roi;

CREATE VIEW public.collection_roi AS
SELECT
    c.id                        AS collection_id,
    c.name                      AS collection_name,
    c.season,
    c.status,
    c.notes,
    c.created_at,

    -- Inversión total: solo órdenes que llegaron (RECEIVED o PARTIAL)
    COALESCE(
        (
            SELECT SUM(poi.cost_price_bs * poi.quantity_received)
            FROM public.purchase_orders po
            JOIN public.purchase_order_items poi ON poi.purchase_order_id = po.id
            WHERE po.collection_id = c.id
              AND po.status IN ('RECEIVED', 'PARTIAL')
        ),
        0
    )                                                               AS total_invested_bs,

    -- Recuperado: ventas de variantes en órdenes NO canceladas de esta colección
    COALESCE(
        (
            SELECT SUM(si.price * si.quantity)
            FROM public.sale_items si
            JOIN public.sales s ON s.id = si.sale_id
            WHERE s.status != 'CANCELLED'
              AND si.variant_id IN (
                  SELECT DISTINCT poi2.variant_id
                  FROM public.purchase_order_items poi2
                  JOIN public.purchase_orders po2 ON po2.id = poi2.purchase_order_id
                  WHERE po2.collection_id = c.id
                    AND po2.status IN ('RECEIVED', 'PARTIAL')  -- solo órdenes recibidas
              )
        ),
        0
    )                                                               AS total_recovered_bs,

    -- % ROI
    CASE
        WHEN COALESCE(
            (
                SELECT SUM(poi.cost_price_bs * poi.quantity_received)
                FROM public.purchase_orders po
                JOIN public.purchase_order_items poi ON poi.purchase_order_id = po.id
                WHERE po.collection_id = c.id
                  AND po.status IN ('RECEIVED', 'PARTIAL')
            ), 0
        ) = 0 THEN 0
        ELSE ROUND(
            COALESCE(
                (
                    SELECT SUM(si.price * si.quantity)
                    FROM public.sale_items si
                    JOIN public.sales s ON s.id = si.sale_id
                    WHERE s.status != 'CANCELLED'
                      AND si.variant_id IN (
                          SELECT DISTINCT poi2.variant_id
                          FROM public.purchase_order_items poi2
                          JOIN public.purchase_orders po2 ON po2.id = poi2.purchase_order_id
                          WHERE po2.collection_id = c.id
                            AND po2.status IN ('RECEIVED', 'PARTIAL')
                      )
                ),
                0
            ) * 100.0 / NULLIF(
                (
                    SELECT SUM(poi.cost_price_bs * poi.quantity_received)
                    FROM public.purchase_orders po
                    JOIN public.purchase_order_items poi ON poi.purchase_order_id = po.id
                    WHERE po.collection_id = c.id
                      AND po.status IN ('RECEIVED', 'PARTIAL')
                ), 0
            ),
            2
        )
    END                                                             AS roi_percent

FROM public.collections c;

-- Restaurar permisos
GRANT SELECT ON TABLE public.collection_roi TO postgres, service_role, authenticated;
