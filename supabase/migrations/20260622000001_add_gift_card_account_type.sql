-- Add GIFT_CARD account type to financial_account_type enum
ALTER TYPE financial_account_type ADD VALUE IF NOT EXISTS 'GIFT_CARD';

-- Grants already covered by existing financial_accounts table policy
