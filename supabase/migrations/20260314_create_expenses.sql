-- ==========================================================
-- CREACIÓN DE TABLA DE GASTOS (OPEX)
-- ==========================================================

-- 1. Crear la tabla de gastos
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    description TEXT NOT NULL,
    amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    category TEXT NOT NULL, -- Marketing, Insumos, Alquiler, etc.
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Habilitar RLS (Row Level Security)
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- 3. Crear políticas de acceso (simplificado para el admin)
CREATE POLICY "Allow all access to authenticated users" 
ON public.expenses 
FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

-- 4. Índices para reportes rápidos
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON public.expenses(category);

-- 5. Trigger para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_expenses_updated_at
    BEFORE UPDATE ON public.expenses
    FOR EACH ROW
    EXECUTE PROCEDURE update_updated_at_column();

-- 6. Permisos
GRANT ALL ON public.expenses TO service_role;
GRANT ALL ON public.expenses TO authenticated;
