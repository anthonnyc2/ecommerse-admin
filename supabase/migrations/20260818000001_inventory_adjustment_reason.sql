-- supabase/migrations/20260818000001_inventory_adjustment_reason.sql
--
-- Adds a "motivo" (reason) to manual inventory adjustments so real shrinkage
-- (LOSS/DAMAGE/THEFT) can be distinguished from mere stock CORRECTION. This
-- is the data needed to later value a "Pérdida de Inventario" line in the
-- Estado de Resultados report, without conflating it with data-entry fixes.

CREATE TYPE public.inventory_adjustment_reason AS ENUM ('LOSS', 'DAMAGE', 'THEFT', 'CORRECTION');

ALTER TABLE public.inventory_movements
  ADD COLUMN adjustment_reason public.inventory_adjustment_reason;

-- CREATE OR REPLACE does NOT reuse an existing function when the parameter
-- list changes (even by only adding a defaulted trailing param) — it creates
-- a new overload instead, which makes named-argument calls (as used by
-- PostgREST/supabase-js) ambiguous between the old and new signatures. Drop
-- the superseded overloads so only the current 6-arg version remains.
DROP FUNCTION IF EXISTS public.adjust_inventory_lot_aware(uuid, integer, numeric, text);
DROP FUNCTION IF EXISTS public.adjust_inventory_lot_aware(uuid, integer, numeric, text, text);

CREATE OR REPLACE FUNCTION public.adjust_inventory_lot_aware(
    p_variant_id uuid,
    p_quantity integer,
    p_unit_cost_bs numeric DEFAULT 0,
    p_note text DEFAULT NULL,
    p_movement_type text DEFAULT 'ADJUSTMENT',
    p_adjustment_reason text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_movement_id uuid;
    v_lot_id uuid;
    v_type text;
BEGIN
    IF p_quantity = 0 THEN
        RAISE EXCEPTION 'Adjustment quantity cannot be zero';
    END IF;

    v_type := CASE
        WHEN p_movement_type IN ('RESTOCK', 'ADJUSTMENT') THEN p_movement_type
        ELSE 'ADJUSTMENT'
    END;

    INSERT INTO public.inventory_movements (variant_id, type, quantity, reference_id, adjustment_reason)
    VALUES (p_variant_id, v_type::public.movement_type, abs(p_quantity),
            CASE WHEN p_note IS NULL THEN gen_random_uuid() ELSE NULL END,
            p_adjustment_reason::public.inventory_adjustment_reason)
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

GRANT EXECUTE ON FUNCTION public.adjust_inventory_lot_aware(uuid, integer, numeric, text, text, text)
  TO authenticated, service_role, postgres;
