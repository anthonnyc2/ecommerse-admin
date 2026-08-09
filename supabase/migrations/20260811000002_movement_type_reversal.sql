-- New movement type for reversing a RESTOCK when a purchase order's receipt
-- is undone. Kept separate from ADJUSTMENT for clearer reporting/auditing,
-- by symmetry with RETURN (which exists specifically for undoing a SALE).
--
-- Own migration file for the same same-transaction-enum-value reason as
-- 20260811000001_reversed_status_enum.sql.
ALTER TYPE public.movement_type ADD VALUE IF NOT EXISTS 'REVERSAL';
