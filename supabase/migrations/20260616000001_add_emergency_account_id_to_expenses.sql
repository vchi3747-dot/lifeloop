-- Add emergency_account_id column to expenses table for linking transfers to emergency accounts
ALTER TABLE expenses ADD COLUMN emergency_account_id UUID REFERENCES public.emergency_accounts(id) ON DELETE SET NULL;

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_expenses_emergency_account_id ON expenses(emergency_account_id);
