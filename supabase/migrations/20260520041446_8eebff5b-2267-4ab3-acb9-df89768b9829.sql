ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS paid_by_label text;
ALTER TABLE public.emergency_funds ADD COLUMN IF NOT EXISTS holder_label text;
ALTER TABLE public.emis ADD COLUMN IF NOT EXISTS owner_label text;
ALTER PUBLICATION supabase_realtime ADD TABLE public.expenses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bills;
ALTER PUBLICATION supabase_realtime ADD TABLE public.budgets;
ALTER PUBLICATION supabase_realtime ADD TABLE public.emergency_funds;
ALTER PUBLICATION supabase_realtime ADD TABLE public.emis;