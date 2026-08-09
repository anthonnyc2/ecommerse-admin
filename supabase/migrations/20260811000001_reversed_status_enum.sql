-- New terminal status for purchase_orders: a RECEIVED/PARTIAL order whose
-- receipt was reversed (inventory + finance rolled back). Distinct from
-- CANCELLED, which only ever applies to a PENDING order that never touched
-- inventory.
--
-- Kept in its own migration file: Postgres forbids using a newly added enum
-- value in the same transaction that added it, so this must land and commit
-- before any function referencing 'REVERSED' is created (same pattern as
-- 20260622000001_add_gift_card_account_type.sql).
ALTER TYPE public.purchase_order_status ADD VALUE IF NOT EXISTS 'REVERSED';
