-- ==========================================================
-- ESQUEMA INICIAL DE BASE DE DATOS - RAQUEL BOUTIQUE (PARIDAD TOTAL)
-- ==========================================================

-- 1. Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Enumeraciones por Paridad con Producción
CREATE TYPE public.movement_type AS ENUM ('SALE', 'RESTOCK', 'ADJUSTMENT', 'RETURN');

-- 3. Función genérica para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 3. TABLA: Products
CREATE TABLE public.products (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying NOT NULL,
    slug character varying NOT NULL UNIQUE,
    description text,
    category character varying,
    brand character varying,
    active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT products_pkey PRIMARY KEY (id)
);

-- 4. TABLA: Product Variants
CREATE TABLE public.product_variants (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    product_id uuid NOT NULL,
    sku character varying NOT NULL UNIQUE,
    price numeric NOT NULL,
    color character varying,
    size character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    compare_at_price numeric DEFAULT NULL::numeric,
    cost_eur numeric DEFAULT 0,
    shipping_eur numeric DEFAULT 0,
    exchange_rate numeric DEFAULT 0,
    cost_price_bs numeric DEFAULT 0,
    CONSTRAINT product_variants_pkey PRIMARY KEY (id),
    CONSTRAINT product_variants_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE
);

-- 5. TABLA: Inventory
CREATE TABLE public.inventory (
    variant_id uuid NOT NULL,
    stock integer NOT NULL DEFAULT 0,
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT inventory_pkey PRIMARY KEY (variant_id),
    CONSTRAINT inventory_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES public.product_variants(id) ON DELETE CASCADE
);

-- 6. TABLA: Inventory Movements
CREATE TABLE public.inventory_movements (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    variant_id uuid NOT NULL,
    type public.movement_type NOT NULL,
    quantity integer NOT NULL,
    reference_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT inventory_movements_pkey PRIMARY KEY (id),
    CONSTRAINT inventory_movements_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES public.product_variants(id) ON DELETE CASCADE
);

-- 7. TABLA: Product Images
CREATE TABLE public.product_images (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    product_id uuid NOT NULL,
    url text NOT NULL,
    position integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    color text,
    CONSTRAINT product_images_pkey PRIMARY KEY (id),
    CONSTRAINT product_images_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE
);

-- 8. TABLA: Customers
CREATE TABLE public.customers (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying NOT NULL,
    email character varying UNIQUE,
    phone character varying NOT NULL UNIQUE,
    created_at timestamp with time zone DEFAULT now(),
    note text,
    CONSTRAINT customers_pkey PRIMARY KEY (id)
);

-- 9. TABLA: Sales
CREATE TABLE public.sales (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    customer_id uuid,
    total numeric NOT NULL DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(), -- Añadido para trigger
    status text DEFAULT 'COMPLETED'::text,
    discount numeric DEFAULT 0,
    shipping numeric DEFAULT 0,
    tags text[] DEFAULT '{}'::text[],
    note text,
    payment_method text DEFAULT 'Otro'::text,
    payment_status text DEFAULT 'PAID'::text CHECK (payment_status = ANY (ARRAY['PAID'::text, 'PARTIAL'::text, 'PENDING'::text])),
    amount_paid numeric DEFAULT 0,
    CONSTRAINT sales_pkey PRIMARY KEY (id),
    CONSTRAINT sales_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE SET NULL
);

-- 10. TABLA: Sale Items
CREATE TABLE public.sale_items (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    sale_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    quantity integer NOT NULL,
    price numeric NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    cost_price numeric DEFAULT 0,
    CONSTRAINT sale_items_pkey PRIMARY KEY (id),
    CONSTRAINT sale_items_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES public.sales(id) ON DELETE CASCADE,
    CONSTRAINT sale_items_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES public.product_variants(id) ON DELETE SET NULL
);

-- 11. TABLA: Payments
CREATE TABLE public.payments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    sale_id uuid NOT NULL,
    amount numeric NOT NULL CHECK (amount > 0::numeric),
    method text NOT NULL DEFAULT 'Efectivo'::text,
    date timestamp with time zone NOT NULL DEFAULT now(),
    note text,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT payments_pkey PRIMARY KEY (id),
    CONSTRAINT payments_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES public.sales(id) ON DELETE CASCADE
);

-- 12. TABLA: Expenses
CREATE TABLE public.expenses (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    description text NOT NULL,
    amount numeric NOT NULL DEFAULT 0,
    category text NOT NULL,
    date date NOT NULL DEFAULT CURRENT_DATE,
    note text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT expenses_pkey PRIMARY KEY (id)
);

-- ==========================================================
-- ÍNDICES ADICIONALES (PARIDAD CON PRODUCCIÓN)
-- ==========================================================

-- Clientes
CREATE UNIQUE INDEX IF NOT EXISTS customers_email_key ON public.customers(email);
CREATE UNIQUE INDEX IF NOT EXISTS customers_phone_unique ON public.customers(phone);

-- Productos y Variantes
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_sku ON public.product_variants(sku);
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images(product_id);

-- Ventas e Inventario
CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON public.sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_variant_id ON public.sale_items(variant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_variant_id ON public.inventory_movements(variant_id);

-- Pagos
CREATE INDEX IF NOT EXISTS idx_payments_sale_id ON public.payments(sale_id);
-- No existe idx_payments_method ni idx_payments_date en el export sencillo pero los dejaremos si son deseados
CREATE INDEX IF NOT EXISTS idx_payments_method ON public.payments(method);
CREATE INDEX IF NOT EXISTS idx_payments_date ON public.payments(date);

-- Gastos
CREATE INDEX IF NOT EXISTS idx_expenses_category ON public.expenses(category);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(date);

-- ==========================================================
-- FUNCIONES DE LÓGICA DE NEGOCIO
-- ==========================================================

-- Función: Cancelar venta y devolver stock al inventario
CREATE OR REPLACE FUNCTION public.cancel_sale_and_return_inventory(sale_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_status text;
    item RECORD;
BEGIN
    -- 1. Verificar si la venta existe y no está ya cancelada
    SELECT status INTO v_status FROM sales WHERE id = sale_uuid;
    
    IF v_status IS NULL THEN
        RAISE EXCEPTION 'Sale % does not exist.', sale_uuid;
    END IF;

    IF v_status = 'CANCELLED' THEN
        RAISE EXCEPTION 'Sale % is already cancelled.', sale_uuid;
    END IF;

    -- 2. Actualizar el estado de la venta
    UPDATE sales SET status = 'CANCELLED' WHERE id = sale_uuid;

    -- 3. Devolver los items al inventario
    FOR item IN (SELECT variant_id, quantity FROM sale_items WHERE sale_id = sale_uuid)
    LOOP
        INSERT INTO inventory (variant_id, stock, updated_at)
        VALUES (item.variant_id, item.quantity, NOW())
        ON CONFLICT (variant_id) 
        DO UPDATE SET 
            stock = inventory.stock + EXCLUDED.stock,
            updated_at = NOW();

        -- Pasar sale_uuid directamente como UUID (sin ::text)
        INSERT INTO inventory_movements (variant_id, type, quantity, reference_id)
        VALUES (item.variant_id, 'RETURN', item.quantity, sale_uuid);
    END LOOP;
END;
$$;

-- ==========================================================
-- LÓGICA DE AUTOMATIZACIÓN (TRIGGERS)
-- ==========================================================

-- Trigger: Descuento de stock automático al registrar venta
CREATE OR REPLACE FUNCTION process_sale_inventory()
RETURNS TRIGGER AS $$
BEGIN
    -- 1. Reducir stock en la tabla inventory
    UPDATE public.inventory
    SET stock = stock - NEW.quantity,
        updated_at = NOW()
    WHERE variant_id = NEW.variant_id;

    -- 2. Registrar el movimiento de salida
    INSERT INTO public.inventory_movements (variant_id, quantity, type, reference_id)
    VALUES (NEW.variant_id, NEW.quantity, 'SALE', NEW.sale_id);

    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER after_sale_item_insert
AFTER INSERT ON public.sale_items
FOR EACH ROW
EXECUTE PROCEDURE process_sale_inventory();

-- Triggers para updated_at
CREATE TRIGGER tr_update_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER tr_update_product_variants_updated_at BEFORE UPDATE ON public.product_variants FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER tr_update_sales_updated_at BEFORE UPDATE ON public.sales FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_expenses_updated_at BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- ==========================================================
-- SEGURIDAD (RLS)
-- ==========================================================

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- Políticas simplificadas
CREATE POLICY "Public Read Products" ON public.products FOR SELECT USING (true);
CREATE POLICY "Public Read Variants" ON public.product_variants FOR SELECT USING (true);
CREATE POLICY "Public Read Images" ON public.product_images FOR SELECT USING (true);

-- Acceso total para Admin
CREATE POLICY "Admin Full Access Products" ON public.products FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin Full Access Variants" ON public.product_variants FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin Full Access Inventory" ON public.inventory FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin Full Access Movements" ON public.inventory_movements FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin Full Access Images" ON public.product_images FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin Full Access Customers" ON public.customers FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin Full Access Sales" ON public.sales FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin Full Access SaleItems" ON public.sale_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin Full Access Payments" ON public.payments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin Full Access Expenses" ON public.expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ==========================================================
-- ROLES Y PERMISOS
-- ==========================================================
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

-- ==========================================================
-- INICIALIZACIÓN DE STORAGE
-- ==========================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('product_images', 'product_images', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage para el bucket product_images
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'product_images');
CREATE POLICY "Admin Insert Access" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'product_images');
CREATE POLICY "Admin Update Access" ON storage.objects FOR UPDATE USING (bucket_id = 'product_images');
CREATE POLICY "Admin Delete Access" ON storage.objects FOR DELETE USING (bucket_id = 'product_images');

-- Asegurar que el bucket sea público a nivel de metadatos
UPDATE storage.buckets SET public = true WHERE id = 'product_images';
