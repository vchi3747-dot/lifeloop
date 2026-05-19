
-- Shared chat messages between couple members
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  couple_id UUID NOT NULL,
  sender_id UUID NOT NULL,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_couple_created ON public.messages (couple_id, created_at DESC);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "messages_select_couple"
  ON public.messages FOR SELECT TO authenticated
  USING (couple_id = current_user_couple_id());

-- Only allow sending when the couple is active (both members joined)
CREATE POLICY "messages_insert_active_couple"
  ON public.messages FOR INSERT TO authenticated
  WITH CHECK (
    couple_id = current_user_couple_id()
    AND sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.couples c
      WHERE c.id = couple_id AND c.status = 'active'
    )
  );

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER TABLE public.messages REPLICA IDENTITY FULL;
