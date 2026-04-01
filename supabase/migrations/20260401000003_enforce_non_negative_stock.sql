-- ==========================================================
-- INTEGRITY ENFORCEMENT: Non-Negative Stock
-- ==========================================================

-- This constraint ensures that stock can never drop below zero.
-- If a trigger or manual update attempts to set stock < 0, 
-- PostgreSQL will throw a check_violation error and rollback the transaction.

-- 2. Add the constraint
ALTER TABLE public.inventory 
ADD CONSTRAINT check_stock_not_negative CHECK (stock >= 0);
