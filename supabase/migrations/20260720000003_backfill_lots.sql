-- supabase/migrations/20260720000003_backfill_lots.sql
-- Runs in a single transaction guarded by an advisory lock so concurrent
-- application writes cannot interleave. Aborts if any invariant fails.

SET client_min_messages = WARNING;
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
        -- Only positive quantities create an opening lot (initial stock).
        -- Negative adjustments consume existing lots via FIFO (handled in step 4).
        FOR v_movement IN
            SELECT im.id, im.quantity, im.created_at
            FROM public.inventory_movements im
            WHERE im.variant_id = v_variant_id
              AND im.type = 'ADJUSTMENT'
              AND im.quantity > 0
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
        -- SALE/RETURN movements are stored as negative quantities, so adding them
        -- directly gives the correct net balance. The previous formula subtracted
        -- a negative and produced double-counting.
        SELECT COALESCE(SUM(quantity) FILTER (WHERE type IN ('RESTOCK','ADJUSTMENT')), 0)
          + COALESCE(SUM(quantity) FILTER (WHERE type IN ('SALE','RETURN')), 0)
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
        -- SALE movements are stored as negative quantities (the process_sale_inventory
        -- trigger was changed in migration 20260405183300 to record -quantity as a
        -- stock decrement). Use ABS() so the FIFO replay matches the actual units
        -- sold regardless of sign convention.
        -- Skip SALE movements whose sale was cancelled: their stock has been
        -- already returned via the cancel_sale_and_return_inventory flow, and
        -- allocating a lot to them would consume stock that is effectively free.
        FOR v_movement IN
            SELECT im.id, im.type, im.quantity, im.reference_id, im.created_at
            FROM public.inventory_movements im
            LEFT JOIN public.sales s ON s.id = im.reference_id
            WHERE im.variant_id = v_variant_id
              AND im.type IN ('SALE', 'RETURN', 'ADJUSTMENT')
              AND (im.type = 'ADJUSTMENT' OR ABS(im.quantity) > 0)
              AND (im.type <> 'SALE' OR s.id IS NULL OR s.status <> 'CANCELLED')
            ORDER BY im.created_at, im.type, im.id
        LOOP
            v_remaining := ABS(v_movement.quantity);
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

-- Re-grant EXECUTE on the two adjustment RPCs so the application can call them.
GRANT EXECUTE ON FUNCTION public.adjust_inventory_lot_aware(uuid, integer, numeric, text)
    TO authenticated, service_role, postgres;
GRANT EXECUTE ON FUNCTION public.adjust_inventory_negative(uuid, integer, uuid)
    TO authenticated, service_role, postgres;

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

