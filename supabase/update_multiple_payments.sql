-- ==========================================================
-- ACTUALIZACIÓN PARA PAGOS MÚLTIPLES
-- ==========================================================

-- 1. Ampliar el límite de caracteres del método de pago en la cabecera (opcional)
-- Esto permite que el campo 'payment_method' guarde valores como "Múltiple" o una lista corta.
ALTER TABLE public.sales 
ALTER COLUMN payment_method SET DATA TYPE text;

-- 2. Asegurar que la tabla de pagos tenga índices para reportes rápidos
CREATE INDEX IF NOT EXISTS idx_payments_sale_id ON public.payments(sale_id);
CREATE INDEX IF NOT EXISTS idx_payments_method ON public.payments(method);
CREATE INDEX IF NOT EXISTS idx_payments_date ON public.payments(date);

-- 3. Comentario de documentación
COMMENT ON COLUMN public.sales.payment_method IS 'Si la venta tiene múltiples métodos, este campo se marca como "Múltiple" y el desglose reside en la tabla payments.';

-- 4. Verificación de permisos (en caso de que falten para la nueva lógica)
GRANT ALL ON public.payments TO service_role;
GRANT ALL ON public.payments TO authenticated;
