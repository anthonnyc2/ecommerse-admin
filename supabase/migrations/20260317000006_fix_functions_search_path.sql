-- Fix Function Search Path Mutable issue
-- Setting explicit search_path prevents search path shadowing attacks.

ALTER FUNCTION public.update_updated_at_column() SET search_path = public;
ALTER FUNCTION public.process_purchase_order_restock() SET search_path = public;
ALTER FUNCTION public.process_sale_inventory() SET search_path = public;
ALTER FUNCTION public.cancel_sale_and_return_inventory(sale_uuid UUID) SET search_path = public;
