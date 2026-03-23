-- ==========================================================
-- MIGRACIÓN: FIX RLS VIOLATION ON CORE TABLES
-- ==========================================================
-- Asegura que las tablas que faltaron en el refresh de seguridad
-- tengan las políticas de acceso total para administradores.
-- ==========================================================

-- 1. Ensure RLS is enabled
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- 2. RE-CREATE Policies for 'inventory_movements'
DROP POLICY IF EXISTS "Admin Full Access Movements" ON public.inventory_movements;
CREATE POLICY "Admin Full Access Movements" ON public.inventory_movements
FOR ALL TO authenticated, service_role
USING (true)
WITH CHECK (true);

-- 3. RE-CREATE Policies for 'payments'
DROP POLICY IF EXISTS "Admin Full Access Payments" ON public.payments;
CREATE POLICY "Admin Full Access Payments" ON public.payments
FOR ALL TO authenticated, service_role
USING (true)
WITH CHECK (true);

-- 4. RE-CREATE Policies for 'expenses'
DROP POLICY IF EXISTS "Admin Full Access Expenses" ON public.expenses;
CREATE POLICY "Admin Full Access Expenses" ON public.expenses
FOR ALL TO authenticated, service_role
USING (true)
WITH CHECK (true);

-- 5. RE-GRANT permissions (Just in case)
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role, authenticated;
