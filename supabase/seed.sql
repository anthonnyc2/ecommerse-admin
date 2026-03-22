-- ==========================================================
-- DATOS SEMILLA (SEED) - RAQUEL BOUTIQUE
-- ==========================================================
-- NOTA: Este seed asume que las migraciones ya fueron aplicadas.
-- Ejecutar después de: 00000000000000_initial_schema.sql
--                      20260316000001_categories_and_colors.sql
--                      20260316000002_inventory_rls.sql
-- ==========================================================


-- 1. Categorías
-- (Insertar solo si no existen, ya que la migración 001 las incluye también)
INSERT INTO public.categories (id, name, slug, code) VALUES
    ('A1000000-0000-0000-0000-000000000001', 'Blusas',     'blusas',     'BLU'),
    ('A1000000-0000-0000-0000-000000000002', 'Vestidos',   'vestidos',   'VES'),
    ('A1000000-0000-0000-0000-000000000003', 'Conjuntos',  'conjuntos',  'CONJ'),
    ('A1000000-0000-0000-0000-000000000004', 'Pantalones', 'pantalones', 'PAN'),
    ('A1000000-0000-0000-0000-000000000005', 'Faldas',     'faldas',     'FAL')
ON CONFLICT (name) DO UPDATE SET id = EXCLUDED.id, slug = EXCLUDED.slug, code = EXCLUDED.code;


-- 2. Colores
INSERT INTO public.colors (id, name, hex_code) VALUES
    ('B1000000-0000-0000-0000-000000000001', 'NEGRO',    '#000000'),
    ('B1000000-0000-0000-0000-000000000002', 'BLANCO',   '#FFFFFF'),
    ('B1000000-0000-0000-0000-000000000003', 'ROJO',     '#DC2626'),
    ('B1000000-0000-0000-0000-000000000004', 'AZUL',     '#2563EB'),
    ('B1000000-0000-0000-0000-000000000005', 'VERDE',    '#16A34A'),
    ('B1000000-0000-0000-0000-000000000006', 'AMARILLO', '#EAB308'),
    ('B1000000-0000-0000-0000-000000000007', 'ROSA',     '#EC4899'),
    ('B1000000-0000-0000-0000-000000000008', 'MORADO',   '#9333EA'),
    ('B1000000-0000-0000-0000-000000000009', 'NARANJA',  '#EA580C'),
    ('B1000000-0000-0000-0000-000000000010', 'GRIS',     '#6B7280'),
    ('B1000000-0000-0000-0000-000000000011', 'CAFE',     '#92400E'),
    ('B1000000-0000-0000-0000-000000000012', 'BEIGE',    '#D4B896'),
    ('B1000000-0000-0000-0000-000000000013', 'TURQUESA', '#14B8A6'),
    ('B1000000-0000-0000-0000-000000000014', 'CELESTE',  '#7DD3FC'),
    ('B1000000-0000-0000-0000-000000000015', 'FUCSIA',   '#E879F9'),
    ('B1000000-0000-0000-0000-000000000016', 'LILA',     '#C084FC'),
    ('B1000000-0000-0000-0000-000000000017', 'VINO',     '#7F1D1D'),
    ('B1000000-0000-0000-0000-000000000018', 'GUINDO',   '#800040'),
    ('B1000000-0000-0000-0000-000000000019', 'MARINO',   '#1E3A8A'),
    ('B1000000-0000-0000-0000-000000000020', 'CREMA',    '#FEF3C7'),
    ('B1000000-0000-0000-0000-000000000021', 'DORADO',   '#F59E0B'),
    ('B1000000-0000-0000-0000-000000000022', 'PLATEADO', '#D1D5DB'),
    ('B1000000-0000-0000-0000-000000000023', 'CORAL',    '#FB7185'),
    ('B1000000-0000-0000-0000-000000000024', 'MENTA',    '#6EE7B7'),
    ('B1000000-0000-0000-0000-000000000025', 'LAVANDA',  '#DDD6FE'),
    ('B1000000-0000-0000-0000-000000000026', 'PRINT',    NULL)
ON CONFLICT (name) DO UPDATE SET id = EXCLUDED.id, hex_code = EXCLUDED.hex_code;


-- 3. Productos de prueba (con category_id)
INSERT INTO public.products (id, name, slug, description, category, category_id, brand) VALUES
    (
        '11000000-0000-0000-0000-000000000001',
        'Conjunto Deportivo Premium',
        'conjunto-deportivo-premium',
        'Conjunto de alta calidad para entrenamiento.',
        'CONJUNTOS',
        'A1000000-0000-0000-0000-000000000003',
        'Nike'
    ),
    (
        '11000000-0000-0000-0000-000000000002',
        'Vestido de Gala Elegante',
        'vestido-gala-elegante',
        'Vestido largo para eventos nocturnos.',
        'VESTIDOS',
        'A1000000-0000-0000-0000-000000000002',
        'Raquel Design'
    )
ON CONFLICT (id) DO NOTHING;


-- 4. Variantes (con color_id)
INSERT INTO public.product_variants (id, product_id, sku, price, compare_at_price, cost_eur, shipping_eur, exchange_rate, cost_price_bs, color, color_id, size) VALUES
    (
        '21000000-0000-0000-0000-000000000001',
        '11000000-0000-0000-0000-000000000001',
        'CONJ-PREM-NEGRO-M',
        250.00, 350.00, 12.00, 5.50, 10, 175.00,
        'NEGRO', 'B1000000-0000-0000-0000-000000000001',
        'M'
    ),
    (
        '21000000-0000-0000-0000-000000000002',
        '11000000-0000-0000-0000-000000000001',
        'CONJ-PREM-AZUL-L',
        250.00, NULL, 12.00, 5.50, 10, 175.00,
        'AZUL', 'B1000000-0000-0000-0000-000000000004',
        'L'
    ),
    (
        '21000000-0000-0000-0000-000000000003',
        '11000000-0000-0000-0000-000000000002',
        'VEST-GALA-ROJO-S',
        450.00, 500.00, 15.00, 10.00, 12, 300.00,
        'ROJO', 'B1000000-0000-0000-0000-000000000003',
        'S'
    )
ON CONFLICT (id) DO NOTHING;


-- 5. Inventario Inicial
INSERT INTO public.inventory (variant_id, stock) VALUES
    ('21000000-0000-0000-0000-000000000001', 10),
    ('21000000-0000-0000-0000-000000000002', 5),
    ('21000000-0000-0000-0000-000000000003', 3)
ON CONFLICT (variant_id) DO NOTHING;


-- 6. Imágenes de prueba
INSERT INTO public.product_images (product_id, url, position, color, color_id) VALUES
    ('11000000-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f', 0, 'NEGRO', 'B1000000-0000-0000-0000-000000000001'),
    ('11000000-0000-0000-0000-000000000002', 'https://images.unsplash.com/photo-1539109132314-34a77ae70ec2', 0, 'ROJO',  'B1000000-0000-0000-0000-000000000003')
ON CONFLICT DO NOTHING;


-- 7. Cliente de prueba
INSERT INTO public.customers (id, name, phone, email)
VALUES ('31000000-0000-0000-0000-000000000001', 'Cliente de Prueba', '70012345', 'cliente@test.com')
ON CONFLICT (id) DO NOTHING;
