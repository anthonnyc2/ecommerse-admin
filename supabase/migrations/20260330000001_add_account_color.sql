-- ==============================================================================
-- ADD COLOR TO FINANCIAL ACCOUNTS
-- ==============================================================================

-- 1. Add color column
ALTER TABLE public.financial_accounts ADD COLUMN color TEXT;

-- 2. Set default colors for existing accounts (optional but helpful)
UPDATE public.financial_accounts SET color = '#3B82F6' WHERE name = 'BCP';
UPDATE public.financial_accounts SET color = '#10B981' WHERE name = 'Efectivo';
UPDATE public.financial_accounts SET color = '#8B5CF6' WHERE name = 'Meru USD';
UPDATE public.financial_accounts SET color = '#F59E0B' WHERE name = 'Euros Efectivo';
