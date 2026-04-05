-- Modifica la función del trigger para que el movimiento de inventario 
-- se registre con cantidad negativa (-) al ser una venta/salida.

CREATE OR REPLACE FUNCTION process_sale_inventory()
RETURNS TRIGGER AS $$
BEGIN
    -- 1. Reducir stock en la tabla inventory
    UPDATE public.inventory
    SET stock = stock - NEW.quantity,
        updated_at = NOW()
    WHERE variant_id = NEW.variant_id;

    -- 2. Registrar el movimiento de salida con cantidad negativa y heredar la fecha
    -- Se usa -NEW.quantity para reflejar una salida (resta) en el historial de BD.
    INSERT INTO public.inventory_movements (variant_id, quantity, type, reference_id, created_at)
    VALUES (NEW.variant_id, -NEW.quantity, 'SALE', NEW.sale_id, NEW.created_at);

    RETURN NEW;
END;
$$ language 'plpgsql';

-- Actualizar de forma retroactiva el historial existente (opcional pero recomendado)
-- Convertimos cualquier cantidad de VENTA pasada que este en positivo a negativo.
UPDATE public.inventory_movements
SET quantity = -abs(quantity)
WHERE type = 'SALE' AND quantity > 0;
