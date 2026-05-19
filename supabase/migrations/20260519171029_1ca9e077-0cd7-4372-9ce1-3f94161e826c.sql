
-- Reminders
CREATE TABLE IF NOT EXISTS public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id uuid NOT NULL,
  title text NOT NULL,
  due_date date NOT NULL,
  lead_days integer NOT NULL DEFAULT 1,
  done boolean NOT NULL DEFAULT false,
  owner_label text,
  created_by uuid NOT NULL,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY reminders_select_couple ON public.reminders FOR SELECT TO authenticated
  USING (couple_id = current_user_couple_id());
CREATE POLICY reminders_insert_couple ON public.reminders FOR INSERT TO authenticated
  WITH CHECK (couple_id = current_user_couple_id() AND created_by = auth.uid());
CREATE POLICY reminders_update_couple ON public.reminders FOR UPDATE TO authenticated
  USING (couple_id = current_user_couple_id())
  WITH CHECK (couple_id = current_user_couple_id());
CREATE POLICY reminders_delete_couple ON public.reminders FOR DELETE TO authenticated
  USING (couple_id = current_user_couple_id());

CREATE TRIGGER reminders_set_updated_at BEFORE UPDATE ON public.reminders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.reminders REPLICA IDENTITY FULL;

-- Wishlist additions
ALTER TABLE public.wishlist_items
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'Medium',
  ADD COLUMN IF NOT EXISTS details text,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS is_product boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS finances_arranged boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS saved numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS done boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS owner_label text;

ALTER TABLE public.wishlist_items REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='reminders') THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.reminders';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='wishlist_items') THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.wishlist_items';
  END IF;
END $$;
