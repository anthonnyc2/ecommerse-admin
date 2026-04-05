-- Modifica la función del trigger para que el movimiento de inventario 
-- herede la fecha exacta (created_at) del ítem vendido, en lugar de usar NOW().

CREATE OR REPLACE FUNCTION process_sale_inventory()
RETURNS TRIGGER AS $$
BEGIN
    -- 1. Reducir stock en la tabla inventory
    UPDATE public.inventory
    SET stock = stock - NEW.quantity,
        updated_at = NOW()
    WHERE variant_id = NEW.variant_id;

    -- 2. Registrar el movimiento de salida usando la fecha del item vendido
    INSERT INTO public.inventory_movements (variant_id, quantity, type, reference_id, created_at)
    VALUES (NEW.variant_id, NEW.quantity, 'SALE', NEW.sale_id, NEW.created_at);

    RETURN NEW;
END;
$$ language 'plpgsql';
