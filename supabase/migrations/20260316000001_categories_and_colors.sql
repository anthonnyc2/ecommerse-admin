-- ==========================================================
-- MIGRACIÓN: CATEGORÍAS Y COLORES DINÁMICOS
-- ==========================================================

-- 1. Crear tabla de Categorías
CREATE TABLE IF NOT EXISTS public.categories (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying NOT NULL UNIQUE,
    slug character varying NOT NULL UNIQUE,
    code character varying(10) UNIQUE,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT categories_pkey PRIMARY KEY (id)
);

-- 2. Crear tabla de Colores
CREATE TABLE IF NOT EXISTS public.colors (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying NOT NULL UNIQUE,
    hex_code character varying(7),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT colors_pkey PRIMARY KEY (id)
);

-- 3. Añadir columnas de relación a las tablas existentes
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='category_id') THEN
        ALTER TABLE public.products ADD COLUMN category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='product_variants' AND column_name='color_id') THEN
        ALTER TABLE public.product_variants ADD COLUMN color_id uuid REFERENCES public.colors(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='product_images' AND column_name='color_id') THEN
        ALTER TABLE public.product_images ADD COLUMN color_id uuid REFERENCES public.colors(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 4. Sembrar datos iniciales (Basado en catalog-constants.ts)
INSERT INTO public.categories (name, slug, code) VALUES
('Blusas', 'blusas', 'BLU'),
('Vestidos', 'vestidos', 'VES'),
('Conjuntos', 'conjuntos', 'CONJ')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.colors (name, hex_code) VALUES
('NEGRO', '#000000'),
('BLANCO', '#FFFFFF'),
('ROJO', '#DC2626'),
('AZUL', '#2563EB'),
('VERDE', '#16A34A'),
('AMARILLO', '#EAB308'),
('ROSA', '#EC4899'),
('MORADO', '#9333EA'),
('NARANJA', '#EA580C'),
('GRIS', '#6B7280'),
('CAFE', '#92400E'),
('BEIGE', '#D4B896'),
('TURQUESA', '#14B8A6'),
('CELESTE', '#7DD3FC'),
('FUCSIA', '#E879F9'),
('LILA', '#C084FC'),
('VINO', '#7F1D1D'),
('GUINDO', '#800040'),
('MARINO', '#1E3A8A'),
('CREMA', '#FEF3C7'),
('DORADO', '#F59E0B'),
('PLATEADO', '#D1D5DB'),
('CORAL', '#FB7185'),
('MENTA', '#6EE7B7'),
('LAVANDA', '#DDD6FE'),
('PRINT', NULL)
ON CONFLICT (name) DO NOTHING;

-- 5. Triggers para updated_at
CREATE TRIGGER tr_update_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER tr_update_colors_updated_at BEFORE UPDATE ON public.colors FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- 6. Habilitar RLS
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.colors ENABLE ROW LEVEL SECURITY;

-- 7. Políticas de acceso
CREATE POLICY "Public Read Categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Public Read Colors" ON public.colors FOR SELECT USING (true);
CREATE POLICY "Admin Full Access Categories" ON public.categories FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin Full Access Colors" ON public.colors FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 8. Permisos
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

-- 9. BACKFILL: Asignar IDs a productos y variantes existentes
-- Este paso vincula las columnas de texto antiguas con los nuevos registros
DO $$
BEGIN
    -- Vincular Categorías en Productos
    UPDATE public.products p
    SET category_id = c.id
    FROM public.categories c
    WHERE LOWER(p.category) = LOWER(c.name)
    AND p.category_id IS NULL;

    -- Vincular Colores en Variantes
    UPDATE public.product_variants pv
    SET color_id = c.id
    FROM public.colors c
    WHERE LOWER(pv.color) = LOWER(c.name)
    AND pv.color_id IS NULL;

    -- Vincular Colores en Imágenes
    UPDATE public.product_images pi
    SET color_id = c.id
    FROM public.colors c
    WHERE LOWER(pi.color) = LOWER(c.name)
    AND pi.color_id IS NULL;
END $$;
