-- ==========================================================
-- DATOS SEMILLA (SEED) - RAQUEL BOUTIQUE
-- ==========================================================

-- 1. Insertar Categoría/Productos de prueba
INSERT INTO public.products (id, name, slug, description, category, brand)
VALUES 
    ('11000000-0000-0000-0000-000000000001', 'Conjunto Deportivo Premium', 'conjunto-deportivo-premium', 'Conjunto de alta calidad para entrenamiento.', 'Conjuntos', 'Nike'),
    ('11000000-0000-0000-0000-000000000002', 'Vestido de Gala Elegante', 'vestido-gala-elegante', 'Vestido largo para eventos nocturnos.', 'Vestidos', 'Raquel Design');

-- 2. Insertar Variantes (Actualizado con multimoneda)
INSERT INTO public.product_variants (id, product_id, sku, price, compare_at_price, cost_eur, shipping_eur, exchange_rate, cost_price_bs, color, size)
VALUES 
    ('21000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', 'CONJ-PREM-NEGRO-M', 150.00, 180.00, 20.00, 5.50, 42.50, 1083.75, 'Negro', 'M'),
    ('21000000-0000-0000-0000-000000000002', '11000000-0000-0000-0000-000000000001', 'CONJ-PREM-AZUL-L', 150.00, NULL, 20.00, 5.50, 42.50, 1083.75, 'Azul', 'L'),
    ('21000000-0000-0000-0000-000000000003', '11000000-0000-0000-0000-000000000002', 'VEST-GALA-ROJO-S', 450.00, 500.00, 50.00, 10.00, 42.50, 2550.00, 'Rojo', 'S');

-- 3. Insertar Inventario Inicial
INSERT INTO public.inventory (variant_id, stock)
VALUES 
    ('21000000-0000-0000-0000-000000000001', 10),
    ('21000000-0000-0000-0000-000000000002', 5),
    ('21000000-0000-0000-0000-000000000003', 3);

-- 4. Imágenes de prueba
INSERT INTO public.product_images (product_id, url, position, color)
VALUES 
    ('11000000-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f', 0, 'Negro'),
    ('11000000-0000-0000-0000-000000000002', 'https://images.unsplash.com/photo-1539109132314-34a77ae70ec2', 0, 'Rojo');

-- 5. Cliente de prueba
INSERT INTO public.customers (id, name, phone, email)
VALUES ('31000000-0000-0000-0000-000000000001', 'Cliente de Prueba', '70012345', 'cliente@test.com');
