-- ==========================================================
-- SCRIPT DE RESET DE BASE DE DATOS - RAQUEL BOUTIQUE
-- ==========================================================
-- Este script limpia los datos de prueba respetando las 
-- restricciones de llaves foráneas.
-- ⚠️ ADVERTENCIA: Esta acción es irreversible.

-- ----------------------------------------------------------
-- OPCIÓN A: RESET TRANSACCIONAL (Ventas e Inventario)
-- Útil para mantener Productos y Clientes pero limpiar el historial.
-- ----------------------------------------------------------
/*
-- 1. Borrar pagos/abonos
DELETE FROM public.payments;

-- 2. Borrar detalle de ventas
DELETE FROM public.sale_items;

-- 3. Borrar cabecera de ventas
DELETE FROM public.sales;

-- 4. Borrar historial de movimientos de inventario
DELETE FROM public.inventory_movements;

-- 5. Resetear niveles de stock actual a 0
UPDATE public.inventory SET stock = 0;
*/

-- ----------------------------------------------------------
-- OPCIÓN B: RESET MÓDULO DE COMPRAS (Colecciones, Pedidos y Stock)
-- Borra solo las compras, recepciones y el historial de stock.
-- No afecta ventas, clientes ni los productos base.
-- ----------------------------------------------------------
/*
-- 1. Borrar historial de movimientos de inventario
DELETE FROM public.inventory_movements;

-- 2. Borrar detalle de compras (ítems de los pedidos)
DELETE FROM public.purchase_order_items;

-- 3. Borrar órdenes de compras
DELETE FROM public.purchase_orders;

-- 4. Borrar colecciones
DELETE FROM public.collections;

-- 5. Borrar los registros de stock actual
DELETE FROM public.inventory;
*/

-- ----------------------------------------------------------
-- OPCIÓN C: RESET TOTAL (Empezar desde Cero)
-- Borra absolutamente todo el contenido de las tablas.
-- ----------------------------------------------------------

-- 1. Pagos
DELETE FROM public.payments;

-- 2. Detalle de Ventas
DELETE FROM public.sale_items;

-- 3. Ventas
DELETE FROM public.sales;

-- 4. Movimientos de Inventario
DELETE FROM public.inventory_movements;

-- 5. Detalle de Compras (Items)
DELETE FROM public.purchase_order_items;

-- 6. Órdenes de Compra
DELETE FROM public.purchase_orders;

-- 7. Colecciones
DELETE FROM public.collections;

-- 8. Stock Actual
DELETE FROM public.inventory;

-- 9. Imágenes de Productos
DELETE FROM public.product_images;

-- 10. Variantes de Productos
DELETE FROM public.product_variants;

-- 11. Productos
DELETE FROM public.products;

-- 12. Clientes
DELETE FROM public.customers;

-- REINICIAR SECUENCIAS (Opcional, si usas IDs autoincrementales)
-- ALTER SEQUENCE sequence_name RESTART WITH 1;

-- Mensaje de éxito
-- SELECT 'Base de datos reseteada con éxito' as status;
