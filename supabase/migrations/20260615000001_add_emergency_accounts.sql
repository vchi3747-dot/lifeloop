-- Emergency accounts for tracking emergency funds
CREATE TABLE IF NOT EXISTS public.emergency_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  owner_label TEXT NOT NULL DEFAULT 'Both',
  bank_name TEXT NOT NULL DEFAULT '',
  account_id TEXT,
  goal_name TEXT,
  goal_amount DECIMAL(12,2) DEFAULT 0,
  current_balance DECIMAL(12,2) DEFAULT 0,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.emergency_accounts ENABLE ROW LEVEL SECURITY;

-- Couple-scoped access (members of the couple can see/insert/update/delete)
CREATE POLICY "couple_access" ON public.emergency_accounts
  FOR ALL
  USING (
    couple_id IN (
      SELECT couple_id FROM public.couple_members WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    couple_id IN (
      SELECT couple_id FROM public.couple_members WHERE user_id = auth.uid()
    )
  );

-- Index for fast couple lookups
CREATE INDEX IF NOT EXISTS idx_emergency_accounts_couple_id ON public.emergency_accounts(couple_id);
