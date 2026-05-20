ALTER TABLE public.couple_members ADD COLUMN IF NOT EXISTS last_seen_at timestamptz NOT NULL DEFAULT now();

DROP POLICY IF EXISTS members_update_self ON public.couple_members;
CREATE POLICY members_update_self ON public.couple_members
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

ALTER PUBLICATION supabase_realtime ADD TABLE public.couple_members;