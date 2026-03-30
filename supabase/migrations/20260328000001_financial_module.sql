-- ==============================================================================
-- FINANCIAL MODULE: Accounts and Transactions
-- ==============================================================================

-- 1. Create Enums for clarity
CREATE TYPE financial_account_type AS ENUM ('CASH', 'BANK', 'DIGITAL_WALLET');
CREATE TYPE financial_transaction_type AS ENUM ('INCOME', 'EXPENSE');
CREATE TYPE financial_reference_type AS ENUM ('SALE', 'OPEX', 'PURCHASE_ORDER', 'MANUAL', 'TRANSFER', 'INITIAL_BALANCE');

-- 2. Create Accounts table
CREATE TABLE public.financial_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type financial_account_type NOT NULL DEFAULT 'BANK',
    currency TEXT NOT NULL CHECK (currency IN ('USD', 'BOB', 'EUR')),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure only one default account can exist
CREATE UNIQUE INDEX financial_accounts_default_idx ON public.financial_accounts (is_default) WHERE is_default = TRUE;

-- 3. Create Transactions table (Ledger)
CREATE TABLE public.financial_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id UUID NOT NULL REFERENCES public.financial_accounts(id) ON DELETE RESTRICT,
    type financial_transaction_type NOT NULL,
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0), -- Always positive, math dictated by 'type'
    running_balance NUMERIC(15, 2) NOT NULL,
    currency TEXT NOT NULL CHECK (currency IN ('USD', 'BOB', 'EUR')),
    reference_type financial_reference_type NOT NULL,
    reference_id UUID,
    exchange_rate NUMERIC(15, 2), -- the rate applied (e.g. from USD to BOB during a manual transfer)
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indices for reporting and lookups
CREATE INDEX idx_financial_transaction_account ON public.financial_transactions(account_id);
CREATE INDEX idx_financial_transaction_ref ON public.financial_transactions(reference_type, reference_id);
CREATE INDEX idx_financial_transaction_date ON public.financial_transactions(created_at DESC);

-- ==============================================================================
-- RLS CONFIGURATION
-- ==============================================================================
-- We enforce RLS to keep the DB secure, matching existing admin-rb patterns.
ALTER TABLE public.financial_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;

-- Assuming there is an `is_admin()` function or similar, else we use basic auth rules.
-- Since this is an admin panel for one business, typically all authenticated users can manage finances.
CREATE POLICY "Allow authenticated users full access to financial accounts"
ON public.financial_accounts
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow authenticated users full access to financial transactions"
ON public.financial_transactions
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- ==============================================================================
-- AUTOMATIC BALANCE CALCULATOR (RPC)
-- ==============================================================================
-- Function used safely sum current balances instead of a trigger, 
-- useful for the dashboard. Running balance is already in the table,
-- but this is a fail-safe current sum per account.
CREATE OR REPLACE FUNCTION get_account_balances()
RETURNS TABLE (
    account_id UUID,
    account_name TEXT,
    currency TEXT,
    balance NUMERIC(15, 2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        fa.id as account_id,
        fa.name as account_name,
        fa.currency,
        COALESCE(SUM(
            CASE 
                WHEN ft.type = 'INCOME' THEN ft.amount 
                ELSE -ft.amount 
            END
        ), 0) AS balance
    FROM 
        public.financial_accounts fa
    LEFT JOIN 
        public.financial_transactions ft ON fa.id = ft.account_id
    GROUP BY 
        fa.id, fa.name, fa.currency
    ORDER BY 
        fa.name ASC;
END;
$$;
