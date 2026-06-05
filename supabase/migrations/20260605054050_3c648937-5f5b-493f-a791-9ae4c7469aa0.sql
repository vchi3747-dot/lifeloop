
-- 1) Prevent users from self-assigning couple_id via direct profile updates.
-- Server functions use service_role (supabaseAdmin) which is unaffected.
REVOKE UPDATE (couple_id) ON public.profiles FROM authenticated;

-- 2) Restrict sensitive columns (phone, dob) from partner reads.
-- These will be read server-side via service_role for the owner only.
REVOKE SELECT (phone, dob) ON public.profiles FROM authenticated, anon;

-- 3) Enable RLS on realtime.messages and restrict to own couple's topic.
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "realtime_couple_scope" ON realtime.messages;
CREATE POLICY "realtime_couple_scope" ON realtime.messages
  FOR SELECT TO authenticated
  USING (
    realtime.topic() IS NOT NULL
    AND public.current_user_couple_id() IS NOT NULL
    AND realtime.topic() = 'couple:' || public.current_user_couple_id()::text
  );

-- 4) Add UPDATE policy for bill_settlements (was missing).
DROP POLICY IF EXISTS bill_settlements_update_couple ON public.bill_settlements;
CREATE POLICY bill_settlements_update_couple ON public.bill_settlements
  FOR UPDATE TO authenticated
  USING (couple_id = public.current_user_couple_id())
  WITH CHECK (couple_id = public.current_user_couple_id());

-- 5) Revoke direct EXECUTE on trigger-only SECURITY DEFINER functions.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.enforce_couple_member_limit() FROM PUBLIC, authenticated, anon;
