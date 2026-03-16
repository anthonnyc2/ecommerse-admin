-- Add public read policy for inventory table to allow storefront to see stock
CREATE POLICY "Public Read Inventory" ON public.inventory FOR SELECT USING (true);
