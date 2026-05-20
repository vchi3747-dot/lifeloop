
-- Expenses: item name
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS item_name TEXT;

-- Bills: who fronted the money
ALTER TABLE public.bills ADD COLUMN IF NOT EXISTS paid_by_label TEXT NOT NULL DEFAULT 'Both';

-- Bill settlements
CREATE TABLE IF NOT EXISTS public.bill_settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL,
  from_label TEXT NOT NULL,
  to_label TEXT NOT NULL,
  amount NUMERIC NOT NULL CHECK (amount >= 0),
  settled_on DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.bill_settlements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bill_settlements_select_couple" ON public.bill_settlements
  FOR SELECT TO authenticated USING (couple_id = current_user_couple_id());
CREATE POLICY "bill_settlements_insert_couple" ON public.bill_settlements
  FOR INSERT TO authenticated WITH CHECK (couple_id = current_user_couple_id() AND created_by = auth.uid());
CREATE POLICY "bill_settlements_delete_couple" ON public.bill_settlements
  FOR DELETE TO authenticated USING (couple_id = current_user_couple_id());

-- Emergency funds → Savings & Insurance
ALTER TABLE public.emergency_funds ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'savings';
ALTER TABLE public.emergency_funds ADD COLUMN IF NOT EXISTS where_held TEXT;
ALTER TABLE public.emergency_funds ADD COLUMN IF NOT EXISTS withdraw_days INT;
ALTER TABLE public.emergency_funds ADD COLUMN IF NOT EXISTS claim_date DATE;
ALTER TABLE public.emergency_funds ADD COLUMN IF NOT EXISTS policy_number TEXT;
