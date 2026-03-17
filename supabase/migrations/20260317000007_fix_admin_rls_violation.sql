-- Comprehensive Security & RLS Refresh
-- This script ensures that the `authenticated` role has all necessary permissions
-- and that RLS policies are correctly configured for administrative tasks.

-- 1. Ensure Schema-level permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 2. RE-GRANT permissions on all tables and sequences
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

-- 3. RE-CREATE Policies for 'products'
DROP POLICY IF EXISTS "Admin Full Access Products" ON public.products;
CREATE POLICY "Admin Full Access Products" ON public.products
FOR ALL TO authenticated, service_role
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Public Read Products" ON public.products;
CREATE POLICY "Public Read Products" ON public.products
FOR SELECT TO anon, authenticated, service_role
USING (true);

-- 4. RE-CREATE Policies for 'product_variants'
DROP POLICY IF EXISTS "Admin Full Access Variants" ON public.product_variants;
CREATE POLICY "Admin Full Access Variants" ON public.product_variants
FOR ALL TO authenticated, service_role
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Public Read Variants" ON public.product_variants;
CREATE POLICY "Public Read Variants" ON public.product_variants
FOR SELECT TO anon, authenticated, service_role
USING (true);

-- 5. RE-CREATE Policies for 'product_images'
DROP POLICY IF EXISTS "Admin Full Access Images" ON public.product_images;
CREATE POLICY "Admin Full Access Images" ON public.product_images
FOR ALL TO authenticated, service_role
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Public Read Images" ON public.product_images;
CREATE POLICY "Public Read Images" ON public.product_images
FOR SELECT TO anon, authenticated, service_role
USING (true);

-- 6. RE-CREATE Policies for 'inventory'
DROP POLICY IF EXISTS "Admin Full Access Inventory" ON public.inventory;
CREATE POLICY "Admin Full Access Inventory" ON public.inventory
FOR ALL TO authenticated, service_role
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Public Read Inventory" ON public.inventory;
CREATE POLICY "Public Read Inventory" ON public.inventory
FOR SELECT TO anon, authenticated, service_role
USING (true);

-- 7. RE-CREATE Policies for 'categories'
DROP POLICY IF EXISTS "Admin Full Access Categories" ON public.categories;
CREATE POLICY "Admin Full Access Categories" ON public.categories
FOR ALL TO authenticated, service_role
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Public Read Categories" ON public.categories;
CREATE POLICY "Public Read Categories" ON public.categories
FOR SELECT TO anon, authenticated, service_role
USING (true);

-- 8. RE-CREATE Policies for 'colors'
DROP POLICY IF EXISTS "Admin Full Access Colors" ON public.colors;
CREATE POLICY "Admin Full Access Colors" ON public.colors
FOR ALL TO authenticated, service_role
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Public Read Colors" ON public.colors;
CREATE POLICY "Public Read Colors" ON public.colors
FOR SELECT TO anon, authenticated, service_role
USING (true);

-- 9. Ensure core administrative tables are also covered
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin Full Access Customers" ON public.customers;
CREATE POLICY "Admin Full Access Customers" ON public.customers FOR ALL TO authenticated, service_role USING (true) WITH CHECK (true);

ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin Full Access Sales" ON public.sales;
CREATE POLICY "Admin Full Access Sales" ON public.sales FOR ALL TO authenticated, service_role USING (true) WITH CHECK (true);

ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin Full Access SaleItems" ON public.sale_items;
CREATE POLICY "Admin Full Access SaleItems" ON public.sale_items FOR ALL TO authenticated, service_role USING (true) WITH CHECK (true);
