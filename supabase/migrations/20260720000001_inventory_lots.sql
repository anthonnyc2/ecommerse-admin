-- supabase/migrations/20260720000001_inventory_lots.sql

-- ==========================================================
-- FIFO LOT LEDGER — schema, indexes, RLS, grants
-- ==========================================================

CREATE TYPE public.inventory_lot_origin AS ENUM ('ORDER', 'ADJUSTMENT', 'LEGACY');
CREATE TYPE public.inventory_lot_allocation_type AS ENUM ('SALE', 'ADJUSTMENT');
CREATE TYPE public.inventory_lot_allocation_method AS ENUM ('LIVE_FIFO', 'BACKFILL_FIFO', 'ADJUSTMENT_FIFO');

CREATE TABLE public.inventory_lots (
    id                          uuid NOT NULL DEFAULT gen_random_uuid(),
    variant_id                  uuid NOT NULL,
    source_movement_id          uuid NOT NULL,
    purchase_order_item_id      uuid,
    origin_type                 public.inventory_lot_origin NOT NULL,
    initial_quantity            integer NOT NULL CHECK (initial_quantity > 0),
    remaining_quantity          integer NOT NULL CHECK (remaining_quantity >= 0 AND remaining_quantity <= initial_quantity),
    unit_cost_bs                numeric NOT NULL DEFAULT 0 CHECK (unit_cost_bs >= 0),
    received_at                 timestamptz NOT NULL DEFAULT now(),
    created_at                  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT inventory_lots_pkey PRIMARY KEY (id),
    CONSTRAINT inventory_lots_source_movement_fkey
        FOREIGN KEY (source_movement_id) REFERENCES public.inventory_movements(id) ON DELETE RESTRICT,
    CONSTRAINT inventory_lots_variant_fkey
        FOREIGN KEY (variant_id) REFERENCES public.product_variants(id) ON DELETE RESTRICT,
    CONSTRAINT inventory_lots_purchase_order_item_fkey
        FOREIGN KEY (purchase_order_item_id) REFERENCES public.purchase_order_items(id) ON DELETE RESTRICT,
    CONSTRAINT inventory_lots_origin_purchase_order_match CHECK (
        (origin_type = 'ORDER' AND purchase_order_item_id IS NOT NULL)
        OR (origin_type <> 'ORDER' AND purchase_order_item_id IS NULL)
    )
);

CREATE UNIQUE INDEX inventory_lots_source_movement_unique
    ON public.inventory_lots (source_movement_id);
CREATE INDEX inventory_lots_purchase_order_item_idx
    ON public.inventory_lots (purchase_order_item_id);
CREATE INDEX inventory_lots_fifo_idx
    ON public.inventory_lots (variant_id, received_at, id)
    WHERE remaining_quantity > 0;

CREATE TABLE public.inventory_lot_allocations (
    id                          uuid NOT NULL DEFAULT gen_random_uuid(),
    inventory_lot_id            uuid NOT NULL,
    inventory_movement_id       uuid,
    sale_item_id                uuid,
    quantity                    integer NOT NULL CHECK (quantity > 0),
    allocation_type             public.inventory_lot_allocation_type NOT NULL,
    allocation_method           public.inventory_lot_allocation_method NOT NULL,
    reversed_at                 timestamptz,
    created_at                  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT inventory_lot_allocations_pkey PRIMARY KEY (id),
    CONSTRAINT inventory_lot_allocations_lot_fkey
        FOREIGN KEY (inventory_lot_id) REFERENCES public.inventory_lots(id) ON DELETE RESTRICT,
    CONSTRAINT inventory_lot_allocations_movement_fkey
        FOREIGN KEY (inventory_movement_id) REFERENCES public.inventory_movements(id) ON DELETE RESTRICT,
    CONSTRAINT inventory_lot_allocations_sale_item_fkey
        FOREIGN KEY (sale_item_id) REFERENCES public.sale_items(id) ON DELETE RESTRICT,
    CONSTRAINT inventory_lot_allocations_shape CHECK (
        (allocation_type = 'SALE' AND sale_item_id IS NOT NULL)
        OR (allocation_type = 'ADJUSTMENT' AND sale_item_id IS NULL AND inventory_movement_id IS NOT NULL)
        OR (allocation_type = 'SALE' AND allocation_method = 'BACKFILL_FIFO')
    ),
    CONSTRAINT inventory_lot_allocations_method_movement CHECK (
        allocation_method <> 'BACKFILL_FIFO' OR inventory_movement_id IS NULL OR sale_item_id IS NOT NULL
    )
);

CREATE INDEX inventory_lot_allocations_lot_idx
    ON public.inventory_lot_allocations (inventory_lot_id)
    WHERE reversed_at IS NULL;
CREATE INDEX inventory_lot_allocations_sale_item_idx
    ON public.inventory_lot_allocations (sale_item_id)
    WHERE reversed_at IS NULL;
CREATE INDEX inventory_lot_allocations_movement_idx
    ON public.inventory_lot_allocations (inventory_movement_id);

-- RLS: authenticated SELECT only; mutations go through triggers / RPCs.
ALTER TABLE public.inventory_lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_lot_allocations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin Read Lots" ON public.inventory_lots
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin Read Allocations" ON public.inventory_lot_allocations
    FOR SELECT TO authenticated USING (true);

GRANT ALL ON TABLE public.inventory_lots TO postgres, service_role;
GRANT ALL ON TABLE public.inventory_lot_allocations TO postgres, service_role;
GRANT SELECT ON TABLE public.inventory_lots TO authenticated;
GRANT SELECT ON TABLE public.inventory_lot_allocations TO authenticated;
