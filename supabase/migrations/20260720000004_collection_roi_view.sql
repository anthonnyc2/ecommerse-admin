-- supabase/migrations/20260720000004_collection_roi_view.sql
--
-- Postgres does not allow CREATE OR REPLACE VIEW to reorder columns, only
-- rename them in place. The previous view put roi_percent at position 7;
-- the new view shifts the column layout to expose total_recovered_exact_bs,
-- total_recovered_estimated_bs, and attribution_health. Drop and recreate
-- inside this migration's transaction; GRANTs at the bottom restore access.

DROP VIEW IF EXISTS public.collection_roi;

CREATE VIEW public.collection_roi
WITH (security_invoker = true) AS
WITH sale_totals AS (
    SELECT
        s.id AS sale_id,
        s.status,
        s.discount,
        s.shipping,
        s.total,
        s.amount_paid,
        SUM(si.price * si.quantity) AS merchandise_subtotal,
        CASE
            WHEN s.total > 0 THEN
                LEAST(GREATEST(s.amount_paid, 0), s.total) / s.total
            ELSE 0
        END AS paid_ratio
    FROM public.sales s
    JOIN public.sale_items si ON si.sale_id = s.id
    WHERE s.status <> 'CANCELLED'
    GROUP BY s.id, s.status, s.discount, s.shipping, s.total, s.amount_paid
),
active_allocations AS (
    SELECT
        ila.id AS allocation_id,
        il.purchase_order_item_id,
        si.id AS sale_item_id,
        si.quantity AS sale_item_quantity,
        si.price AS sale_item_price,
        ila.quantity AS allocation_quantity,
        ila.allocation_method,
        st.merchandise_subtotal,
        st.discount,
        st.paid_ratio,
        st.total,
        GREATEST(st.merchandise_subtotal - st.discount, 0) AS net_merchandise
    FROM public.inventory_lot_allocations ila
    JOIN public.inventory_lots il ON il.id = ila.inventory_lot_id
    JOIN public.sale_items si ON si.id = ila.sale_item_id
    JOIN sale_totals st ON st.sale_id = si.sale_id
    WHERE ila.reversed_at IS NULL
      AND ila.allocation_method IN ('LIVE_FIFO', 'BACKFILL_FIFO')
),
order_recovery AS (
    SELECT
        purchase_order_item_id,
        ROUND(SUM(
            CASE
                WHEN merchandise_subtotal = 0 THEN 0
                ELSE
                    ROUND(
                        (sale_item_price * sale_item_quantity)
                        * NULLIF(net_merchandise, 0)
                        / NULLIF(merchandise_subtotal, 0)
                    , 2)
                    * paid_ratio
                    * (allocation_quantity::numeric / NULLIF(sale_item_quantity, 0))
            END
        ), 2) AS exact_recovered_bs
    FROM active_allocations
    WHERE allocation_method = 'LIVE_FIFO'
    GROUP BY purchase_order_item_id
),
order_recovery_estimated AS (
    SELECT
        purchase_order_item_id,
        ROUND(SUM(
            CASE
                WHEN merchandise_subtotal = 0 THEN 0
                ELSE
                    ROUND(
                        (sale_item_price * sale_item_quantity)
                        * NULLIF(net_merchandise, 0)
                        / NULLIF(merchandise_subtotal, 0)
                    , 2)
                    * paid_ratio
                    * (allocation_quantity::numeric / NULLIF(sale_item_quantity, 0))
            END
        ), 2) AS estimated_recovered_bs
    FROM active_allocations
    WHERE allocation_method = 'BACKFILL_FIFO'
    GROUP BY purchase_order_item_id
),
order_investment AS (
    SELECT
        poi.id AS purchase_order_item_id,
        SUM(poi.cost_price_bs * poi.quantity_received) AS invested_bs
    FROM public.purchase_order_items poi
    GROUP BY poi.id
),
collection_investment AS (
    SELECT
        po.collection_id,
        SUM(oi.invested_bs) AS invested_bs
    FROM order_investment oi
    JOIN public.purchase_order_items poi ON poi.id = oi.purchase_order_item_id
    JOIN public.purchase_orders po ON po.id = poi.purchase_order_id
    GROUP BY po.collection_id
),
collection_recovery AS (
    SELECT
        po.collection_id,
        SUM(COALESCE(orc.exact_recovered_bs, 0)) AS total_recovered_exact_bs,
        SUM(COALESCE(ore.estimated_recovered_bs, 0)) AS total_recovered_estimated_bs,
        ROUND(
            SUM(COALESCE(orc.exact_recovered_bs, 0)) + SUM(COALESCE(ore.estimated_recovered_bs, 0))
            - ROUND(SUM(COALESCE(orc.exact_recovered_bs, 0)) + SUM(COALESCE(ore.estimated_recovered_bs, 0)), 2),
            2
        ) AS recovery_rounding_residual_bs
    FROM public.purchase_orders po
    JOIN public.purchase_order_items poi ON poi.purchase_order_id = po.id
    LEFT JOIN order_recovery orc ON orc.purchase_order_item_id = poi.id
    LEFT JOIN order_recovery_estimated ore ON ore.purchase_order_item_id = poi.id
    GROUP BY po.collection_id
)
SELECT
    c.id                AS collection_id,
    c.name              AS collection_name,
    c.season,
    c.status,
    c.notes,
    c.created_at,
    COALESCE((SELECT ci.invested_bs FROM collection_investment ci WHERE ci.collection_id = c.id), 0) AS total_invested_bs,
    COALESCE(cr.total_recovered_exact_bs, 0)
        + COALESCE(cr.total_recovered_estimated_bs, 0) AS total_recovered_bs,
    COALESCE(cr.total_recovered_exact_bs, 0) AS total_recovered_exact_bs,
    COALESCE(cr.total_recovered_estimated_bs, 0) AS total_recovered_estimated_bs,
    CASE
        WHEN COALESCE((SELECT ci.invested_bs FROM collection_investment ci WHERE ci.collection_id = c.id), 0) = 0 THEN 0
        ELSE ROUND(
            (COALESCE(cr.total_recovered_exact_bs, 0)
             + COALESCE(cr.total_recovered_estimated_bs, 0)) * 100.0
            / (SELECT ci.invested_bs FROM collection_investment ci WHERE ci.collection_id = c.id),
            2)
    END AS roi_percent,
    jsonb_build_object(
        'unattributed_recovered_bs',
        (SELECT COALESCE(SUM(
            CASE
                WHEN merchandise_subtotal = 0 THEN 0
                ELSE
                    ROUND(
                        (sale_item_price * sale_item_quantity)
                        * NULLIF(net_merchandise, 0)
                        / NULLIF(merchandise_subtotal, 0)
                    , 2)
                    * paid_ratio
                    * (allocation_quantity::numeric / NULLIF(sale_item_quantity, 0))
            END
        ), 0)
        FROM active_allocations
        WHERE purchase_order_item_id IS NULL),
        'rounding_residual_bs',
        COALESCE(cr.recovery_rounding_residual_bs, 0)
    ) AS attribution_health
FROM public.collections c
LEFT JOIN collection_recovery cr ON cr.collection_id = c.id
GROUP BY c.id, c.name, c.season, c.status, c.notes, c.created_at,
         cr.total_recovered_exact_bs, cr.total_recovered_estimated_bs,
         cr.recovery_rounding_residual_bs;

GRANT SELECT ON public.collection_roi TO postgres, service_role, authenticated;

-- Schema-wide grants matching the project convention so new ledger tables
-- inherit default access from the roles that need them.
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON TABLES TO postgres, service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON SEQUENCES TO postgres, service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT ON TABLES TO anon;
