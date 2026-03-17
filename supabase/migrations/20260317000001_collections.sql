-- ==========================================================
-- MIGRACIÓN: COLECCIONES Y LOTES DE COMPRA
-- ==========================================================
-- Permite agrupar compras por temporada/colección y calcular
-- el % de recuperación de inversión a medida que se vende.
-- ==========================================================

-- ==========================================================
-- 1. ENUMs
-- ==========================================================

CREATE TYPE public.collection_status AS ENUM ('OPEN', 'CLOSED');
CREATE TYPE public.purchase_order_status AS ENUM ('PENDING', 'PARTIAL', 'RECEIVED', 'CANCELLED');

-- ==========================================================
-- 2. TABLA: Collections
-- ==========================================================
-- Una colección representa una temporada o grupo de compras.
-- Ej: "Colección Verano 2026", "Pedido Abril 2026"
-- ==========================================================

CREATE TABLE public.collections (
    id          uuid NOT NULL DEFAULT gen_random_uuid(),
    name        character varying NOT NULL,
    season      character varying,               -- Ej: "2026-VERANO", "2026-Q2"
    status      public.collection_status NOT NULL DEFAULT 'OPEN',
    notes       text,
    created_at  timestamp with time zone DEFAULT now(),
    updated_at  timestamp with time zone DEFAULT now(),
    CONSTRAINT collections_pkey PRIMARY KEY (id)
);

-- ==========================================================
-- 3. TABLA: Purchase Orders
-- ==========================================================
-- Orden de compra asociada a una colección.
-- El costo de envío puede quedar NULL al inicio y registrarse
-- cuando llega el pedido.
-- ==========================================================

CREATE TABLE public.purchase_orders (
    id              uuid NOT NULL DEFAULT gen_random_uuid(),
    collection_id   uuid NOT NULL,
    supplier        character varying,            -- Nombre del proveedor
    order_date      date NOT NULL DEFAULT CURRENT_DATE,
    received_date   date,                         -- Se rellena al marcar como recibido
    shipping_eur    numeric,                      -- Costo de envío real (puede ser NULL)
    exchange_rate   numeric NOT NULL DEFAULT 1,   -- Tasa de cambio usada en este pedido
    status          public.purchase_order_status NOT NULL DEFAULT 'PENDING',
    notes           text,
    created_at      timestamp with time zone DEFAULT now(),
    updated_at      timestamp with time zone DEFAULT now(),
    CONSTRAINT purchase_orders_pkey PRIMARY KEY (id),
    CONSTRAINT purchase_orders_collection_id_fkey
        FOREIGN KEY (collection_id) REFERENCES public.collections(id) ON DELETE RESTRICT
);

-- ==========================================================
-- 4. TABLA: Purchase Order Items
-- ==========================================================
-- Líneas de la orden: qué variante, cuántas unidades, a qué costo.
-- quantity_received puede diferir de quantity_ordered (recepción parcial).
-- cost_price_bs se calcula: (cost_eur + shipping_per_unit_eur) * exchange_rate
-- ==========================================================

CREATE TABLE public.purchase_order_items (
    id                  uuid NOT NULL DEFAULT gen_random_uuid(),
    purchase_order_id   uuid NOT NULL,
    variant_id          uuid NOT NULL,
    quantity_ordered    integer NOT NULL CHECK (quantity_ordered > 0),
    quantity_received   integer NOT NULL DEFAULT 0 CHECK (quantity_received >= 0),
    cost_eur            numeric NOT NULL DEFAULT 0,  -- Costo unitario neto en EUR
    cost_price_bs       numeric NOT NULL DEFAULT 0,  -- Costo final unitario en Bs (calculado)
    created_at          timestamp with time zone DEFAULT now(),
    CONSTRAINT purchase_order_items_pkey PRIMARY KEY (id),
    CONSTRAINT purchase_order_items_order_fkey
        FOREIGN KEY (purchase_order_id) REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
    CONSTRAINT purchase_order_items_variant_fkey
        FOREIGN KEY (variant_id) REFERENCES public.product_variants(id) ON DELETE RESTRICT
);

-- ==========================================================
-- 5. ÍNDICES
-- ==========================================================

CREATE INDEX idx_purchase_orders_collection_id   ON public.purchase_orders(collection_id);
CREATE INDEX idx_purchase_orders_status          ON public.purchase_orders(status);
CREATE INDEX idx_purchase_order_items_order_id   ON public.purchase_order_items(purchase_order_id);
CREATE INDEX idx_purchase_order_items_variant_id ON public.purchase_order_items(variant_id);

-- ==========================================================
-- 6. TRIGGERS para updated_at
-- ==========================================================

CREATE TRIGGER tr_update_collections_updated_at
    BEFORE UPDATE ON public.collections
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

CREATE TRIGGER tr_update_purchase_orders_updated_at
    BEFORE UPDATE ON public.purchase_orders
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- ==========================================================
-- 7. TRIGGER: RESTOCK automático al recibir una orden de compra
-- ==========================================================
-- Cuando purchase_orders.status cambia a 'RECEIVED' o 'PARTIAL',
-- se incrementa el stock en inventory por la cantidad recibida
-- y se registra el movimiento en inventory_movements.
-- Si la orden vuelve a 'PENDING' o 'CANCELLED', NO se revierte
-- automáticamente (debe hacerse manualmente via ADJUSTMENT).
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
                COALESCE(po.shipping_eur, 0) / NULLIF(
                    (SELECT SUM(quantity_ordered) FROM public.purchase_order_items WHERE purchase_order_id = poi.purchase_order_id),
                    0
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
            SET cost_price_bs = (item.cost_eur + COALESCE(item.shipping_per_unit_eur, 0)) * item.exchange_rate
            WHERE purchase_order_id = NEW.id
              AND variant_id = item.variant_id;

            -- 3. Registrar movimiento RESTOCK en inventory_movements
            INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id)
            VALUES (item.variant_id, 'RESTOCK', item.quantity_received, NEW.id);
        END LOOP;

        -- Actualizar received_date si no estaba seteado
        IF NEW.received_date IS NULL THEN
            NEW.received_date := CURRENT_DATE;
        END IF;

    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER after_purchase_order_status_update
    BEFORE UPDATE ON public.purchase_orders
    FOR EACH ROW EXECUTE PROCEDURE public.process_purchase_order_restock();

-- ==========================================================
-- 8. VISTA: ROI por Colección
-- ==========================================================
-- Vista de solo lectura que calcula para cada colección:
--   - total_invested_bs: suma de (cost_price_bs * quantity_received) por items del lote
--   - total_recovered_bs: suma de ventas (price * quantity) de variantes de esa colección
--   - roi_percent: % recuperado
-- ==========================================================

CREATE OR REPLACE VIEW public.collection_roi AS
SELECT
    c.id                        AS collection_id,
    c.name                      AS collection_name,
    c.season,
    c.status,
    -- Inversión total: costo real de las unidades recibidas
    COALESCE(SUM(poi.cost_price_bs * poi.quantity_received), 0)   AS total_invested_bs,
    -- Recuperado: ventas de variantes que pertenecen a algún pedido de esta colección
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
              )
        ),
        0
    )                                                              AS total_recovered_bs,
    -- % ROI
    CASE
        WHEN COALESCE(SUM(poi.cost_price_bs * poi.quantity_received), 0) = 0 THEN 0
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
                      )
                ),
                0
            ) * 100.0 / SUM(poi.cost_price_bs * poi.quantity_received), 2
        )
    END                                                            AS roi_percent,
    c.created_at
FROM public.collections c
LEFT JOIN public.purchase_orders po ON po.collection_id = c.id
LEFT JOIN public.purchase_order_items poi ON poi.purchase_order_id = po.id
GROUP BY c.id, c.name, c.season, c.status, c.created_at;

-- ==========================================================
-- 9. RLS (Row Level Security)
-- ==========================================================

ALTER TABLE public.collections         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;

-- Solo admins autenticados tienen acceso completo (igual que el resto del sistema)
CREATE POLICY "Admin Full Access Collections"
    ON public.collections FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Admin Full Access PurchaseOrders"
    ON public.purchase_orders FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Admin Full Access PurchaseOrderItems"
    ON public.purchase_order_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ==========================================================
-- 10. PERMISOS
-- ==========================================================

GRANT ALL ON TABLE public.collections          TO postgres, service_role, authenticated;
GRANT ALL ON TABLE public.purchase_orders      TO postgres, service_role, authenticated;
GRANT ALL ON TABLE public.purchase_order_items TO postgres, service_role, authenticated;
GRANT SELECT ON TABLE public.collection_roi    TO postgres, service_role, authenticated;
