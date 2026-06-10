-- Delete the current user's account along with their couple data.
-- Called after OTP verification to confirm intent.
CREATE OR REPLACE FUNCTION public.delete_current_user()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_couple_id UUID;
BEGIN
  -- Get user's couple_id before deleting anything
  SELECT couple_id INTO v_couple_id
  FROM public.profiles
  WHERE id = v_user_id;

  -- Remove from couple_members
  DELETE FROM public.couple_members WHERE user_id = v_user_id;

  -- If couple exists and has no more members, wipe all couple data
  IF v_couple_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.couple_members WHERE couple_id = v_couple_id
    ) THEN
      DELETE FROM public.messages WHERE couple_id = v_couple_id;
      DELETE FROM public.tasks WHERE couple_id = v_couple_id;
      DELETE FROM public.reminders WHERE couple_id = v_couple_id;
      DELETE FROM public.wishlist_items WHERE couple_id = v_couple_id;
      DELETE FROM public.expenses WHERE couple_id = v_couple_id;
      DELETE FROM public.bills WHERE couple_id = v_couple_id;
      DELETE FROM public.budgets WHERE couple_id = v_couple_id;
      DELETE FROM public.emergency_funds WHERE couple_id = v_couple_id;
      DELETE FROM public.emis WHERE couple_id = v_couple_id;
      DELETE FROM public.settlements WHERE couple_id = v_couple_id;
      DELETE FROM public.vault_items WHERE couple_id = v_couple_id;
      DELETE FROM public.notifications WHERE couple_id = v_couple_id;
      DELETE FROM public.couples WHERE id = v_couple_id;
    ELSE
      -- Partner still in couple — reset status so they can re-invite
      UPDATE public.couples
      SET status = 'pending', invite_code = NULL, invite_expires_at = NULL
      WHERE id = v_couple_id AND created_by = v_user_id;
    END IF;
  END IF;

  -- Delete profile
  DELETE FROM public.profiles WHERE id = v_user_id;

  -- Delete the auth user via admin API (requires admin privileges via SECURITY DEFINER)
  PERFORM supabase_admin.delete_user(v_user_id);
END;
$$;
