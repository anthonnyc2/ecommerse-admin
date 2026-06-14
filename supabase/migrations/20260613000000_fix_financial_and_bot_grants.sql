-- ==============================================================================
-- FIX: Grant CRUD privileges on tables created after the last GRANT ALL migration
--
-- Tables created after 20260322000002_fix_inventory_movements_rls.sql lacked
-- service_role and authenticated GRANTs because GRANT ALL ON ALL TABLES only
-- applies to tables existing at execution time.
-- ==============================================================================

-- 1. Financial tables (created in 20260328000001_financial_module.sql)
GRANT ALL ON TABLE public.financial_accounts     TO postgres, service_role, authenticated;
GRANT ALL ON TABLE public.financial_transactions TO postgres, service_role, authenticated;

-- 2. WhatsApp / Bot tables (created in 20260524–20260528 migrations)
GRANT ALL ON TABLE public.whatsapp_auth  TO postgres, service_role, authenticated;
GRANT ALL ON TABLE public.chat_history   TO postgres, service_role, authenticated;
GRANT ALL ON TABLE public.bot_settings   TO postgres, service_role, authenticated;

-- 3. Financial RPC functions: add service_role alongside authenticated
GRANT EXECUTE ON FUNCTION public.get_account_balances()                        TO service_role;
GRANT EXECUTE ON FUNCTION public.recalculate_account_balances(UUID, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION public.cancel_sale_full(UUID)                        TO service_role;
GRANT EXECUTE ON FUNCTION public.upsert_expense_transaction(UUID, UUID, NUMERIC, TEXT, TEXT, TIMESTAMP WITH TIME ZONE) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_expense_full(UUID)                    TO service_role;

-- 4. Update RLS policies on financial tables to include service_role
DROP POLICY IF EXISTS "Allow authenticated users full access to financial accounts"
  ON public.financial_accounts;
DROP POLICY IF EXISTS "Allow authenticated users full access to financial transactions"
  ON public.financial_transactions;

CREATE POLICY "Admin full access to financial accounts"
  ON public.financial_accounts
  FOR ALL TO authenticated, service_role
  USING (true) WITH CHECK (true);

CREATE POLICY "Admin full access to financial transactions"
  ON public.financial_transactions
  FOR ALL TO authenticated, service_role
  USING (true) WITH CHECK (true);

-- 5. Future-proof: grant on ALL tables so any new table is automatically covered
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

-- 6. Default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO postgres, service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO postgres, service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT ON TABLES TO anon;