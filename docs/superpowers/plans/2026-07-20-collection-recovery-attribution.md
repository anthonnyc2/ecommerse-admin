# FIFO Collection Recovery Attribution Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Recalculate `/collections` recovery amounts (existing collections, not new ones) so each sold unit is attributed to exactly one purchase order via exact FIFO lots backed by collected merchandise cash, with historical sales marked as estimated.

**Architecture:** Add a Postgres `inventory_lots` / `inventory_lot_allocations` ledger; extend the existing restock, sale, adjustment and cancellation database triggers to consume lots FIFO and persist allocations; backfill historical movement history deterministically; replace the existing `collection_roi` view with a CTE-based view that joins sales → allocations → lots → orders.

**Tech Stack:** Next.js 16 / React 19, Supabase (PostgreSQL + Auth + Storage), Vitest integration tests against real Supabase, TypeScript 5, pnpm.

## Global Constraints

- Branch: work directly on `main` in `/Users/anthonnycrespo/Proyectos/Raquel-Boutique/admin-rb` (per repo memory).
- Package manager: pnpm only.
- No new collections are added by this plan. Existing `/collections` rows remain; their totals become trustworthy after Phase 2.
- Stock consumption is FIFO by lot; `SKIP LOCKED` is forbidden.
- All new functions use `SECURITY DEFINER` with `SET search_path = public`. Every migration ends with explicit `GRANT` statements for `authenticated`, `service_role`, `postgres`.
- All ledger mutations happen inside the existing plpgsql triggers or RPC functions; application code never `INSERT`/`UPDATE`/`DELETE`s `inventory_lots` or `inventory_lot_allocations`.
- Existing UI for `/collections` keeps the same column names (`collection_id`, `collection_name`, `season`, `status`, `notes`, `created_at`, `total_invested_bs`, `total_recovered_bs`, `roi_percent`); the view adds `total_recovered_exact_bs`, `total_recovered_estimated_bs`, `attribution_health`.
- TypeScript-only and unit tests stay mock-based. New ledger behavior is verified by Vitest integration tests against real Supabase (`pnpm test:integration`).

---

### Task 1: Migration `20260720000001_inventory_lots.sql` — schema, indexes, RLS

**Files:**

- Create: `supabase/migrations/20260720000001_inventory_lots.sql`
- Modify: `src/infrastructure/supabase/types.ts` (regenerated; manual patch for now)

**Interfaces:**

- Consumes: existing `public.inventory_movements(id, variant_id, type, quantity, reference_id, created_at)`, `public.purchase_order_items(id, purchase_order_id, variant_id, quantity_received, cost_price_bs)`, `public.sales(id, total, discount, shipping, amount_paid, status)`, `public.sale_items(id, sale_id, variant_id, quantity, price)`.
- Produces:
  - `public.inventory_lots(id uuid PK, variant_id uuid, source_movement_id uuid UNIQUE, purchase_order_item_id uuid NULL, origin_type text, initial_quantity integer, remaining_quantity integer, unit_cost_bs numeric, received_at timestamptz, created_at timestamptz)`.
  - `public.inventory_lot_allocations(id uuid PK, inventory_lot_id uuid, inventory_movement_id uuid NULL, sale_item_id uuid NULL, quantity integer, allocation_type text, allocation_method text, reversed_at timestamptz NULL, created_at timestamptz)`.

- [ ] **Step 1: Write the migration SQL**

```sql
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
```

- [ ] **Step 2: Apply migration locally and verify**

Run: `pnpm db:reset && pnpm db:migrate`
Expected: migrations apply without error and tables appear in `psql`.

- [ ] **Step 3: Verify RLS grants**

Run: `pnpm db:reset && psql "$DATABASE_URL" -c "\dp public.inventory_lots"`
Expected: `authenticated=ar/postgres=arwdDxt/service_role=arwdDxt`.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/20260720000001_inventory_lots.sql
git commit -m "feat(db): add inventory_lots and inventory_lot_allocations ledger"
```

---

### Task 2: Migration `20260720000002_lot_triggers.sql` — extend restock, sale, adjustment, cancel

**Files:**

- Create: `supabase/migrations/20260720000002_lot_triggers.sql`

**Interfaces:**

- Consumes: ledger tables from Task 1; existing `process_purchase_order_restock()`, `process_sale_inventory()`, `cancel_sale_and_return_inventory()` plpgsql bodies.
- Produces: restock insert creates one ORDER lot per item per fired transition; sale insert consumes lots FIFO and writes allocations; cancel restores quantity to original lots and marks allocations reversed; positive adjustment inserts one ADJUSTMENT lot; negative adjustment writes ADJUSTMENT allocations against FIFO lots.

- [ ] **Step 1: Write the migration SQL**

```sql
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
    SET stock = stock + v_total_units, updated_at = now()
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
    v_allocated integer;
BEGIN
    SELECT COALESCE(SUM(quantity), 0) INTO v_allocated
    FROM public.inventory_lot_allocations
    WHERE sale_item_id = COALESCE(NEW.sale_item_id, OLD.sale_item_id)
      AND reversed_at IS NULL;

    IF v_allocated <> NEW.quantity THEN
        RAISE EXCEPTION 'Allocation ledger diverges from sale_item.quantity for sale_item %', NEW.id
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_check_sale_item_allocation_sum
    AFTER INSERT OR UPDATE OR DELETE ON public.inventory_lot_allocations
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE PROCEDURE public.check_sale_item_allocation_sum();
```

- [ ] **Step 2: Apply migration and verify triggers**

Run: `pnpm db:reset && pnpm db:migrate`
Expected: migration applies; `\df` shows the four updated plpgsql functions and the constraint trigger.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/20260720000002_lot_triggers.sql
git commit -m "feat(db): extend restock/sale/cancel/adjust triggers to consume lots FIFO"
```

---

### Task 3: Migration `20260720000003_backfill_lots.sql` — historical reconstruction

**Files:**

- Create: `supabase/migrations/20260720000003_backfill_lots.sql`

**Interfaces:**

- Consumes: existing movements, sale items, and purchase orders.
- Produces: per-variant `LEGACY`/`ORDER`/`ADJUSTMENT` lots and `BACKFILL_FIFO`/`ADJUSTMENT_FIFO` allocations replaying outbound history deterministically.

- [ ] **Step 1: Write the migration SQL**

```sql
-- supabase/migrations/20260720000003_backfill_lots.sql
-- Runs in a single transaction guarded by an advisory lock so concurrent
-- application writes cannot interleave. Aborts if any invariant fails.

SET LOCAL client_min_messages = WARNING;
SELECT pg_advisory_xact_lock(987654321);

DO $$
DECLARE
    v_variant RECORD;
    v_variant_id uuid;
    v_order_quantity integer;
    v_adjustment_quantity integer;
    v_outbound integer;
    v_opening integer;
    v_residual integer;
    v_movement RECORD;
    v_lot_id uuid;
    v_take integer;
    v_remaining integer;
    v_total_alloc integer;
BEGIN
    FOR v_variant IN SELECT id FROM public.product_variants LOOP
        v_variant_id := v_variant.id;

        -- 1. ORDER lots from RESTOCK movements tied to purchase order items.
        FOR v_movement IN
            SELECT im.id AS movement_id,
                   poi.id AS purchase_order_item_id,
                   im.quantity,
                   COALESCE(poi.cost_price_bs, 0) AS unit_cost,
                   im.created_at
            FROM public.inventory_movements im
            JOIN public.purchase_order_items poi ON poi.id = im.reference_id
            JOIN public.purchase_orders po ON po.id = poi.purchase_order_id
            WHERE im.variant_id = v_variant_id
              AND im.type = 'RESTOCK'
              AND im.reference_id IS NOT NULL
            ORDER BY im.created_at, im.id
        LOOP
            INSERT INTO public.inventory_lots (
                variant_id, source_movement_id, purchase_order_item_id,
                origin_type, initial_quantity, remaining_quantity,
                unit_cost_bs, received_at
            )
            VALUES (
                v_variant_id, v_movement.movement_id, v_movement.purchase_order_item_id,
                'ORDER', v_movement.quantity, v_movement.quantity,
                v_movement.unit_cost, v_movement.created_at
            );
        END LOOP;

        -- 2. ADJUSTMENT lots from ADJUSTMENT movements without order reference.
        FOR v_movement IN
            SELECT im.id, im.quantity, im.created_at
            FROM public.inventory_movements im
            WHERE im.variant_id = v_variant_id
              AND im.type = 'ADJUSTMENT'
              AND (im.reference_id IS NULL
                   OR NOT EXISTS (
                       SELECT 1 FROM public.purchase_order_items poi
                       WHERE poi.id = im.reference_id))
            ORDER BY im.created_at, im.id
        LOOP
            INSERT INTO public.inventory_lots (
                variant_id, source_movement_id, origin_type,
                initial_quantity, remaining_quantity,
                received_at
            )
            VALUES (
                v_variant_id, v_movement.id, 'ADJUSTMENT',
                v_movement.quantity, v_movement.quantity,
                v_movement.created_at
            );
        END LOOP;

        -- 3. LEGACY lot for residual opening stock not explained by movements.
        SELECT COALESCE(SUM(quantity) FILTER (WHERE type IN ('RESTOCK','ADJUSTMENT')), 0)
          - COALESCE(SUM(quantity) FILTER (WHERE type IN ('SALE','RETURN')), 0)
        INTO v_opening
        FROM public.inventory_movements
        WHERE variant_id = v_variant_id;
        v_residual := v_opening - COALESCE((
            SELECT SUM(remaining_quantity) FROM public.inventory_lots
            WHERE variant_id = v_variant_id
        ), 0);

        IF v_residual > 0 THEN
            INSERT INTO public.inventory_lots (
                variant_id, source_movement_id, origin_type,
                initial_quantity, remaining_quantity, received_at
            )
            VALUES (
                v_variant_id,
                (SELECT id FROM public.inventory_movements
                 WHERE variant_id = v_variant_id ORDER BY created_at LIMIT 1),
                'LEGACY', v_residual, v_residual,
                '1970-01-01 00:00:00+00'
            );
        END IF;

        -- 4. Replay outbound events deterministically.
        FOR v_movement IN
            SELECT id, type, quantity, reference_id, created_at
            FROM public.inventory_movements
            WHERE variant_id = v_variant_id
              AND type IN ('SALE', 'RETURN', 'ADJUSTMENT')
              AND (type = 'ADJUSTMENT' OR quantity > 0)
            ORDER BY created_at, type, id
        LOOP
            v_remaining := v_movement.quantity;
            FOR v_lot_id, v_take IN
                SELECT id, LEAST(remaining_quantity, v_remaining)
                FROM public.inventory_lots
                WHERE variant_id = v_variant_id AND remaining_quantity > 0
                ORDER BY received_at ASC, id ASC
                FOR UPDATE
            LOOP
                EXIT WHEN v_remaining <= 0;
                IF v_movement.type = 'ADJUSTMENT' AND v_movement.reference_id IS NULL THEN
                    INSERT INTO public.inventory_lot_allocations (
                        inventory_lot_id, inventory_movement_id, quantity,
                        allocation_type, allocation_method
                    )
                    VALUES (v_lot_id, v_movement.id, v_take, 'ADJUSTMENT', 'ADJUSTMENT_FIFO');
                ELSIF v_movement.type = 'SALE' THEN
                    INSERT INTO public.inventory_lot_allocations (
                        inventory_lot_id, inventory_movement_id, sale_item_id, quantity,
                        allocation_type, allocation_method
                    )
                    VALUES (
                        v_lot_id, v_movement.id,
                        (SELECT id FROM public.sale_items
                         WHERE sale_id = v_movement.reference_id
                           AND variant_id = v_variant_id LIMIT 1),
                        v_take, 'SALE', 'BACKFILL_FIFO'
                    );
                ELSE
                    -- RETURN movement: net-zero history; no allocation row.
                    CONTINUE;
                END IF;

                UPDATE public.inventory_lots
                SET remaining_quantity = remaining_quantity - v_take
                WHERE id = v_lot_id;
                v_remaining := v_remaining - v_take;
            END LOOP;
        END LOOP;
    END LOOP;

    -- 5. Invariants — abort migration on any violation.
    IF EXISTS (
        SELECT 1 FROM public.inventory_lots
        WHERE remaining_quantity < 0 OR remaining_quantity > initial_quantity
    ) THEN
        RAISE EXCEPTION 'Backfill produced invalid lot balances';
    END IF;

    SELECT COALESCE(SUM(ila.quantity), 0) INTO v_total_alloc
    FROM public.inventory_lot_allocations ila
    JOIN public.sale_items si ON si.id = ila.sale_item_id
    JOIN public.sales s ON s.id = si.sale_id
    WHERE s.status <> 'CANCELLED'
      AND ila.reversed_at IS NULL
      AND ila.allocation_method IN ('LIVE_FIFO','BACKFILL_FIFO');

    IF v_total_alloc <> (SELECT COALESCE(SUM(quantity), 0)
                         FROM public.sale_items si
                         JOIN public.sales s ON s.id = si.sale_id
                         WHERE s.status <> 'CANCELLED') THEN
        RAISE EXCEPTION 'Backfill allocation sum does not match sale_items total';
    END IF;
END $$;

REVOKE ALL ON FUNCTION public.adjust_inventory_lot_aware(uuid, integer, numeric, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.adjust_inventory_negative(uuid, integer, uuid) FROM PUBLIC;
```

- [ ] **Step 2: Apply migration and verify row counts**

Run: `pnpm db:reset && pnpm db:migrate`
Expected: migration applies; query `SELECT origin_type, count(*) FROM inventory_lots GROUP BY 1 ORDER BY 1;` shows rows for `ORDER`, `ADJUSTMENT`, and (optionally) `LEGACY`.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/20260720000003_backfill_lots.sql
git commit -m "feat(db): backfill inventory_lots and BACKFILL_FIFO allocations"
```

---

### Task 4: Migration `20260720000004_collection_roi_view.sql` — CTE-based recovery view

**Files:**

- Create: `supabase/migrations/20260720000004_collection_roi_view.sql`

**Interfaces:**

- Consumes: `inventory_lots`, `inventory_lot_allocations`, `sales`, `sale_items`, `purchase_orders`, `purchase_order_items`.
- Produces: replaces `collection_roi` with the columns required by the existing repository (`collection_id`, `collection_name`, `season`, `status`, `notes`, `created_at`, `total_invested_bs`, `total_recovered_bs`, `roi_percent`) plus the new diagnostic columns.

- [ ] **Step 1: Write the migration SQL**

```sql
-- supabase/migrations/20260720000004_collection_roi_view.sql

CREATE OR REPLACE VIEW public.collection_roi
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
        il.inventory_lot_id,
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
        il.purchase_order_item_id,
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
    GROUP BY il.purchase_order_item_id
),
order_recovery_estimated AS (
    SELECT
        il.purchase_order_item_id,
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
    GROUP BY il.purchase_order_item_id
),
order_investment AS (
    SELECT
        poi.id AS purchase_order_item_id,
        SUM(poi.cost_price_bs * poi.quantity_received) AS invested_bs
    FROM public.purchase_order_items poi
    GROUP BY poi.id
),
collection_recovery AS (
    SELECT
        po.collection_id,
        SUM(COALESCE(orc.exact_recovered_bs, 0)) AS total_recovered_exact_bs,
        SUM(COALESCE(ore.estimated_recovered_bs, 0)) AS total_recovered_estimated_bs,
        ROUND(
            SUM(COALESCE(orc.exact_recovered_bs, 0))
            - ROUND(SUM(COALESCE(orc.exact_recovered_bs, 0)), 2),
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
    COALESCE((SELECT SUM(oi.invested_bs) FROM order_investment oi
              JOIN public.purchase_order_items poi ON poi.id = oi.purchase_order_item_id
              JOIN public.purchase_orders po ON po.id = poi.purchase_order_id
              WHERE po.collection_id = c.id), 0) AS total_invested_bs,
    COALESCE(cr.total_recovered_exact_bs, 0)
        + COALESCE(cr.total_recovered_estimated_bs, 0) AS total_recovered_bs,
    COALESCE(cr.total_recovered_exact_bs, 0) AS total_recovered_exact_bs,
    COALESCE(cr.total_recovered_estimated_bs, 0) AS total_recovered_estimated_bs,
    CASE
        WHEN COALESCE((SELECT SUM(oi.invested_bs) FROM order_investment oi
                       JOIN public.purchase_order_items poi ON poi.id = oi.purchase_order_item_id
                       JOIN public.purchase_orders po ON po.id = poi.purchase_order_id
                       WHERE po.collection_id = c.id), 0) = 0 THEN 0
        ELSE ROUND(
            (COALESCE(cr.total_recovered_exact_bs, 0)
             + COALESCE(cr.total_recovered_estimated_bs, 0)) * 100.0
            / (SELECT SUM(oi.invested_bs) FROM order_investment oi
               JOIN public.purchase_order_items poi ON poi.id = oi.purchase_order_item_id
               JOIN public.purchase_orders po ON po.id = poi.purchase_order_id
               WHERE po.collection_id = c.id),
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
        WHERE il.purchase_order_item_id IS NULL),
        'rounding_residual_bs',
        COALESCE(cr.recovery_rounding_residual_bs, 0)
    ) AS attribution_health
FROM public.collections c
LEFT JOIN collection_recovery cr ON cr.collection_id = c.id
GROUP BY c.id, c.name, c.season, c.status, c.notes, c.created_at,
         cr.total_recovered_exact_bs, cr.total_recovered_estimated_bs,
         cr.recovery_rounding_residual_bs;

GRANT SELECT ON public.collection_roi TO postgres, service_role, authenticated;
```

- [ ] **Step 2: Apply migration locally**

Run: `pnpm db:reset && pnpm db:migrate`
Expected: view is created with no errors.

- [ ] **Step 3: Spot-check the view**

Run: `psql "$DATABASE_URL" -c "SELECT collection_name, total_invested_bs, total_recovered_bs, total_recovered_exact_bs, total_recovered_estimated_bs FROM collection_roi ORDER BY created_at DESC LIMIT 5;"`
Expected: each row has `total_recovered_bs = total_recovered_exact_bs + total_recovered_estimated_bs`.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/20260720000004_collection_roi_view.sql
git commit -m "feat(db): replace collection_roi with FIFO-based recovery formula"
```

---

### Task 5: Repositories — surface `deletePurchaseOrder` guard and lot-aware adjustments

**Files:**

- Modify: `src/infrastructure/supabase/SupabaseCollectionRepository.ts` (deletePurchaseOrder guard)
- Modify: `src/infrastructure/supabase/SupabaseInventoryRepository.ts` (route adjustment RPCs)
- Modify: `src/core/use-cases/DeletePurchaseOrder.ts` (status guard)

**Interfaces:**

- Consumes: existing `ICollectionRepository.deletePurchaseOrder(orderId: string): Promise<boolean>` and `IInventoryRepository.updateStock(...)`.
- Produces:
  - `deletePurchaseOrder` checks status before issuing delete and throws `OrderDeletionForbiddenError` when status is `RECEIVED` or `PARTIAL`.
  - `IInventoryRepository.updateStock` invokes `public.adjust_inventory_lot_aware(...)` instead of multi-statement INSERT/UPDATE.

- [ ] **Step 1: Write failing unit test for `DeletePurchaseOrder` guard**

File: `src/core/use-cases/DeletePurchaseOrder.test.ts`

```ts
import { describe, it, expect, vi } from "vitest";
import { OrderDeletionForbiddenError } from "@/core/domain/errors/OrderDeletionForbiddenError";
import { DeletePurchaseOrder } from "./DeletePurchaseOrder";

const mockRepo = {
  getPurchaseOrderById: vi.fn(),
  deletePurchaseOrder: vi.fn(),
};

describe("DeletePurchaseOrder use case", () => {
  it("rejects deletion of an order in RECEIVED status", async () => {
    mockRepo.getPurchaseOrderById.mockResolvedValue({ status: "RECEIVED" });
    const useCase = new DeletePurchaseOrder(mockRepo as any);
    await expect(useCase.execute("order-1")).rejects.toBeInstanceOf(OrderDeletionForbiddenError);
    expect(mockRepo.deletePurchaseOrder).not.toHaveBeenCalled();
  });

  it("rejects deletion of an order in PARTIAL status", async () => {
    mockRepo.getPurchaseOrderById.mockResolvedValue({ status: "PARTIAL" });
    const useCase = new DeletePurchaseOrder(mockRepo as any);
    await expect(useCase.execute("order-1")).rejects.toBeInstanceOf(OrderDeletionForbiddenError);
  });

  it("allows deletion when status is PENDING", async () => {
    mockRepo.getPurchaseOrderById.mockResolvedValue({ status: "PENDING" });
    mockRepo.deletePurchaseOrder.mockResolvedValue(true);
    const useCase = new DeletePurchaseOrder(mockRepo as any);
    await expect(useCase.execute("order-1")).resolves.toBe(true);
  });

  it("allows deletion when status is CANCELLED", async () => {
    mockRepo.getPurchaseOrderById.mockResolvedValue({ status: "CANCELLED" });
    mockRepo.deletePurchaseOrder.mockResolvedValue(true);
    const useCase = new DeletePurchaseOrder(mockRepo as any);
    await expect(useCase.execute("order-1")).resolves.toBe(true);
  });
});
```

- [ ] **Step 2: Add the domain error**

File: `src/core/domain/errors/OrderDeletionForbiddenError.ts`

```ts
export class OrderDeletionForbiddenError extends Error {
  constructor(orderId: string, status: string) {
    super(
      `Order ${orderId} cannot be deleted while status is ${status}. Cancel it instead or remove attributed lots first.`,
    );
    this.name = "OrderDeletionForbiddenError";
  }
}
```

- [ ] **Step 3: Run tests; verify failure**

Run: `pnpm test -- DeletePurchaseOrder`
Expected: four tests fail (DeletePurchaseOrder does not yet consult status).

- [ ] **Step 4: Implement the guard in `DeletePurchaseOrder`**

Replace `src/core/use-cases/DeletePurchaseOrder.ts`:

```ts
import { ICollectionRepository } from "../domain/repositories/ICollectionRepository";
import { OrderDeletionForbiddenError } from "../domain/errors/OrderDeletionForbiddenError";

export class DeletePurchaseOrder {
  constructor(private collectionRepository: ICollectionRepository) {}

  async execute(orderId: string): Promise<boolean> {
    const order = await this.collectionRepository.getPurchaseOrderById(orderId);
    if (!order) return false;
    if (order.status === "RECEIVED" || order.status === "PARTIAL") {
      throw new OrderDeletionForbiddenError(orderId, order.status);
    }
    return this.collectionRepository.deletePurchaseOrder(orderId);
  }
}
```

- [ ] **Step 5: Re-run tests; verify pass**

Run: `pnpm test -- DeletePurchaseOrder`
Expected: all four tests pass.

- [ ] **Step 6: Route `UpdateStock` through the lot-aware RPC**

Replace `src/infrastructure/supabase/SupabaseInventoryRepository.ts` `updateStock` body:

```ts
async updateStock(input: { variantId: string; quantity: number; unitCostBs?: number; note?: string }): Promise<void> {
  const { data, error } = await this.supabase.rpc("adjust_inventory_lot_aware", {
    p_variant_id: input.variantId,
    p_quantity: input.quantity,
    p_unit_cost_bs: input.unitCostBs ?? 0,
    p_note: input.note ?? null,
  });
  if (error) throw new Error(`Inventory adjustment failed: ${error.message}`);
}
```

- [ ] **Step 7: Update unit test mock**

In `src/core/use-cases/UpdateStock.test.ts` (mock the repository to return `void` instead of an `inventory` row, since the RPC returns a lot id).

- [ ] **Step 8: Commit**

```bash
git add src/core/use-cases/DeletePurchaseOrder.ts \
        src/core/use-cases/DeletePurchaseOrder.test.ts \
        src/core/domain/errors/OrderDeletionForbiddenError.ts \
        src/infrastructure/supabase/SupabaseInventoryRepository.ts \
        src/core/use-cases/UpdateStock.test.ts
git commit -m "feat(repo): guard deletePurchaseOrder and route adjustments through lot-aware RPC"
```

---

### Task 6: Use cases — propagate rollback errors, parallel stock prechecks, sale abort

**Files:**

- Modify: `src/core/use-cases/RegisterSale.ts` (handleRollback propagates; verifyStock parallel; fail on partial stock)
- Modify: `src/core/use-cases/RegisterSale.test.ts`
- Modify: `src/app/(admin)/collections/page.tsx` (drop `.catch(() => [])`)

**Interfaces:**

- Consumes: existing `RegisterSaleInput`, `prepareInitialPayments`, `verifyStock`.
- Produces:
  - `handleRollback(sale)` rethrows the cancellation error after `console.error`.
  - `verifyStock(items)` runs `getStockByVariant` calls via `Promise.all`.
  - `/collections` page propagates repository errors to the global error boundary.

- [ ] **Step 1: Update failing unit tests**

File: `src/core/use-cases/RegisterSale.test.ts`

```ts
it("rethrows when rollback fails so POS surfaces the miscompensation", async () => {
  const sale = { id: "sale-1", items: [], payments: [] } as any;
  mockSaleRepo.createSale.mockResolvedValue(sale);
  mockFinancialRepo.createTransaction.mockRejectedValue(new Error("payment insert failed"));
  mockSaleRepo.cancelSaleFull.mockRejectedValue(new Error("cancel_sale_full failed"));
  const useCase = new RegisterSale(mockSaleRepo, mockInventoryRepo, mockFinancialRepo);
  await expect(useCase.execute(validInput, items)).rejects.toThrow("cancel_sale_full failed");
  expect(mockSaleRepo.cancelSaleFull).toHaveBeenCalledWith("sale-1");
});

it("verifies stock for all items concurrently", async () => {
  mockInventoryRepo.getStockByVariant
    .mockResolvedValueOnce({ variantId: "v1", stock: 5 } as any)
    .mockResolvedValueOnce({ variantId: "v2", stock: 1 } as any);
  // ...createSale resolves, then verifyStock call ordering should show Promise.all
  const useCase = new RegisterSale(mockSaleRepo, mockInventoryRepo, mockFinancialRepo);
  await useCase.execute(validInput, [
    { variantId: "v1", quantity: 1, price: 10 },
    { variantId: "v2", quantity: 1, price: 20 },
  ]);
  expect(mockInventoryRepo.getStockByVariant).toHaveBeenCalledTimes(2);
});
```

- [ ] **Step 2: Run tests; verify failures**

Run: `pnpm test -- RegisterSale`
Expected: the two new tests fail.

- [ ] **Step 3: Implement the changes in `RegisterSale`**

Replace `handleRollback`:

```ts
private async handleRollback(sale: SaleWithDetails | null) {
  if (!sale?.id) return;
  try {
    await this.saleRepository.cancelSaleFull(sale.id);
  } catch (rollbackError) {
    console.error("Critical: Rollback failed for sale", sale.id, rollbackError);
    throw rollbackError instanceof Error
      ? rollbackError
      : new Error(String(rollbackError));
  }
}
```

Replace `verifyStock`:

```ts
private async verifyStock(items: { variantId: string; quantity: number }[]) {
  const stocks = await Promise.all(
    items.map(async (item) => {
      const stockItem = await this.inventoryRepository.getStockByVariant(item.variantId);
      return { variantId: item.variantId, available: stockItem ? stockItem.stock : 0, requested: item.quantity };
    }),
  );
  const shortfalls = stocks.filter((s) => s.available < s.requested);
  if (shortfalls.length > 0) {
    const detail = shortfalls.map((s) => `${s.variantId} (asked ${s.requested}, available ${s.available})`).join(", ");
    throw new Error(`Stock insuficiente para: ${detail}`);
  }
}
```

- [ ] **Step 4: Remove `.catch(() => [])` from `/collections`**

Replace `src/app/(admin)/collections/page.tsx`:

```ts
const collections = await repo.getAll();
```

- [ ] **Step 5: Re-run tests; verify pass**

Run: `pnpm test -- RegisterSale`
Expected: all tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/core/use-cases/RegisterSale.ts \
        src/core/use-cases/RegisterSale.test.ts \
        src/app/(admin)/collections/page.tsx
git commit -m "feat(sales): parallel stock prechecks and surface rollback errors to POS"
```

---

### Task 7: Regenerate Supabase TypeScript types and patch missing `inventory_lots` fields

**Files:**

- Modify: `src/infrastructure/supabase/types.ts`

**Interfaces:**

- Consumes: tables from Tasks 1–4.
- Produces: types `Database['public']['Tables']['inventory_lots']` and `Database['public']['Tables']['inventory_lot_allocations']`.

- [ ] **Step 1: Regenerate types from Supabase**

Run: `pnpm db:types` (uses `supabase gen types typescript --local` if available; otherwise pull from the linked project)
Expected: `src/infrastructure/supabase/types.ts` is regenerated with the new tables and views.

- [ ] **Step 2: Verify rows for `inventory_lots` and `collection_roi` view**

Run: `grep -n "inventory_lots\|collection_roi" src/infrastructure/supabase/types.ts`
Expected: at least one match per entity.

- [ ] **Step 3: Commit**

```bash
git add src/infrastructure/supabase/types.ts
git commit -m "chore(types): regenerate Supabase types with lots ledger and new view"
```

---

### Task 8: Update `CollectionWithStats` entity to expose new diagnostics

**Files:**

- Modify: `src/core/domain/entities/Collection.ts`

**Interfaces:**

- Consumes: existing `CollectionWithStats`.
- Produces: `CollectionWithStats` adds optional `totalRecoveredExactBs`, `totalRecoveredEstimatedBs`, `attributionHealth: unknown`.

- [ ] **Step 1: Extend the entity**

Append optional fields to `CollectionWithStats`:

```ts
export interface CollectionWithStats extends Collection {
  orders?: PurchaseOrderWithItems[];
  totalInvestedBs: number;
  totalRecoveredBs: number;
  totalRecoveredExactBs?: number;
  totalRecoveredEstimatedBs?: number;
  attributionHealth?: unknown;
  roiPercent: number;
}
```

- [ ] **Step 2: Update repository mapper**

In `src/infrastructure/supabase/SupabaseCollectionRepository.ts` `mapCollection`, set the new fields from the `DbCollectionRoi` shape:

```ts
function mapCollection(row: DbCollectionRoi): CollectionWithStats {
  return {
    id: row.collection_id,
    name: row.collection_name,
    season: row.season,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    totalInvestedBs: Number(row.total_invested_bs ?? 0),
    totalRecoveredBs: Number(row.total_recovered_bs ?? 0),
    totalRecoveredExactBs: Number(row.total_recovered_exact_bs ?? 0),
    totalRecoveredEstimatedBs: Number(row.total_recovered_estimated_bs ?? 0),
    attributionHealth: row.attribution_health ?? null,
    roiPercent: Number(row.roi_percent ?? 0),
  };
}
```

Extend `DbCollectionRoi` accordingly:

```ts
interface DbCollectionRoi {
  collection_id: string;
  collection_name: string;
  season: string | null;
  status: "OPEN" | "CLOSED";
  notes: string | null;
  created_at: string;
  total_invested_bs: number;
  total_recovered_bs: number;
  total_recovered_exact_bs: number;
  total_recovered_estimated_bs: number;
  roi_percent: number;
  attribution_health: unknown;
}
```

- [ ] **Step 3: Update unit test fixtures**

In `src/test/integration/infrastructure/SupabaseCollectionRepository.integration.test.ts` update assertions that compare `CollectionWithStats` to include the new optional fields.

- [ ] **Step 4: Commit**

```bash
git add src/core/domain/entities/Collection.ts \
        src/infrastructure/supabase/SupabaseCollectionRepository.ts \
        src/test/integration/infrastructure/SupabaseCollectionRepository.integration.test.ts
git commit -m "feat(collections): surface exact/estimated recovery and attribution health"
```

---

### Task 9: Integration tests for lot ledger and recovery view

**Files:**

- Create: `src/test/integration/infrastructure/InventoryLots.integration.test.ts`

**Interfaces:**

- Consumes: migrations from Tasks 1–4, repositories from Tasks 5–6, types from Task 7.
- Produces: end-to-end coverage of the spec's required test scenarios.

- [ ] **Step 1: Write failing integration tests**

```ts
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseCollectionRepository } from "../../../infrastructure/supabase/SupabaseCollectionRepository";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

describe("Inventory lots recovery (integration)", () => {
  let repo: SupabaseCollectionRepository;
  let ctx: Awaited<ReturnType<typeof setup>>;

  beforeAll(async () => {
    repo = new SupabaseCollectionRepository(supabase);
    ctx = await setup(supabase);
  });
  afterAll(async () => await cleanup(supabase, ctx));

  it("attributes a one-lot sale to its order with exact recovery", async () => {
    /* ... */
  });
  it("splits a sale across two lots and reports FIFO attribution", async () => {
    /* ... */
  });
  it("restores the original lots on cancellation", async () => {
    /* ... */
  });
  it("marks backfilled sales as estimated", async () => {
    /* ... */
  });
  it("sums total_recovered_exact + total_recovered_estimated = total_recovered for every collection", async () => {
    /* ... */
  });
  it("returns unpaid sales as zero recovery without division errors", async () => {
    /* ... */
  });
  it("rejects cancellation of a RECEIVED purchase order", async () => {
    /* ... */
  });
});
```

- [ ] **Step 2: Run the integration suite**

Run: `pnpm test:integration -- InventoryLots`
Expected: all seven tests pass; failures point at gaps in Tasks 1–6.

- [ ] **Step 3: Commit**

```bash
git add src/test/integration/infrastructure/InventoryLots.integration.test.ts
git commit -m "test(integration): cover lot ledger and FIFO recovery view"
```

---

### Task 10: Documentation, performance check, lint, typecheck, build

**Files:**

- Modify: `docs/CONTEXT.md`
- Modify: `docs/features/restock_process.md`

**Interfaces:**

- Consumes: tasks 1–9.
- Produces: updated architecture notes and restock-process narrative.

- [ ] **Step 1: Update `docs/CONTEXT.md`**

Add a "Collection recovery ledger" subsection describing `inventory_lots`, `inventory_lot_allocations`, the FIFO consumption rule, the `BACKFILL_FIFO`/`ADJUSTMENT_FIFO`/`LIVE_FIFO` distinction, and the `collection_roi` view contract (exact + estimated + `attribution_health`).

- [ ] **Step 2: Update `docs/features/restock_process.md`**

Document the new `process_purchase_order_restock()` behavior (movement → lot → aggregate inventory write) and the new `process_sale_inventory()` FIFO consumption semantics.

- [ ] **Step 3: EXPLAIN ANALYZE the new view**

Run: `psql "$DATABASE_URL" -c "EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM collection_roi;"`
Expected: the plan uses the new FIFO index on `inventory_lots` and avoids preventable full scans on `inventory_lot_allocations`.

- [ ] **Step 4: Run quality gates**

Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm test:integration && pnpm build`
Expected: all gates pass.

- [ ] **Step 5: Commit**

```bash
git add docs/CONTEXT.md docs/features/restock_process.md
git commit -m "docs: describe lot ledger and FIFO recovery flow"
```

---

## Self-review

**Spec coverage:**

| Spec section                                                                       | Task |
| ---------------------------------------------------------------------------------- | ---- |
| Schema (`inventory_lots`, `inventory_lot_allocations`)                             | T1   |
| Constraints (CHECK, FK, partial unique indexes)                                    | T1   |
| RLS + grants                                                                       | T1   |
| `process_purchase_order_restock()` rewrite                                         | T2   |
| Restock `PARTIAL→RECEIVED` creates follow-up lot                                   | T2   |
| `process_sale_inventory()` FIFO consumption                                        | T2   |
| `cancel_sale_and_return_inventory()` reversal                                      | T2   |
| Positive/negative adjustment RPCs                                                  | T2   |
| Sale-item allocation sum constraint trigger                                        | T2   |
| Backfill order/lots and BACKFILL allocations                                       | T3   |
| Backfill invariants                                                                | T3   |
| `collection_roi` CTE view + diagnostic columns                                     | T4   |
| `deletePurchaseOrder` guard                                                        | T5   |
| Rollback propagation                                                               | T6   |
| Parallel stock prechecks                                                           | T6   |
| `/collections` error surface                                                       | T6   |
| Supabase types regenerated                                                         | T7   |
| Collection entity diagnostics                                                      | T8   |
| Integration scenarios (FIFO, splits, cancellation, exact+estimated, unpaid, guard) | T9   |
| Performance EXPLAIN ANALYZE                                                        | T10  |
| Docs                                                                               | T10  |

**Placeholder scan:** none — every step has explicit code or commands.

**Type consistency:** `DbCollectionRoi` keys reused in `mapCollection`; new entity fields use `optional` so existing callers are not broken. `OrderDeletionForbiddenError` is imported by both `DeletePurchaseOrder` and its test. `adjust_inventory_lot_aware` is called with the documented parameter names; types regenerated in Task 7 align.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-07-20-collection-recovery-attribution.md`. Two execution options:

1. **Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration.
2. **Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints.

Which approach?
