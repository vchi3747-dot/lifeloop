-- ============================================================================
-- CLEANUP USER BY EMAIL
-- ============================================================================
-- Run this in Supabase SQL Editor (https://supabase.com/dashboard/project/XXXXX/sql/new)
-- Replace 'user@email.com' with the actual email address.
-- 
-- WARNING: This is irreversible. It deletes the user's profile, couple,
-- and all associated data (tasks, wishes, reminders, expenses, etc.).
-- ============================================================================

DO $$
DECLARE
  v_user_id uuid;
  v_couple_id uuid;
  v_target_email text := 'user@email.com'; -- 👈 CHANGE THIS
BEGIN
  -- 1. Find the user
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = v_target_email
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User with email % not found in auth.users', v_target_email;
  END IF;

  RAISE NOTICE 'Found user: %', v_user_id;

  -- 2. Get the user's couple_id
  SELECT couple_id INTO v_couple_id
  FROM public.profiles
  WHERE id = v_user_id;

  RAISE NOTICE 'Couple ID: %', v_couple_id;

  -- 3. Delete data from all feature tables (for this couple or user)
  DELETE FROM public.notifications    WHERE couple_id = v_couple_id OR actor_id = v_user_id;
  DELETE FROM public.tasks            WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.wishlist_items   WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.reminders        WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.expenses         WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.bills            WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.bill_settlements WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.budgets          WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.emergency_funds  WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.emis             WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.events           WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.notes            WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.vault_items      WHERE couple_id = v_couple_id OR created_by = v_user_id;
  DELETE FROM public.expense_categories WHERE couple_id = v_couple_id OR created_by = v_user_id;

  -- 4. Delete couple memberships
  DELETE FROM public.couple_members WHERE couple_id = v_couple_id OR user_id = v_user_id;

  -- 5. Delete the couple itself (if it exists)
  DELETE FROM public.couples WHERE id = v_couple_id;

  -- 6. Delete the user's profile
  DELETE FROM public.profiles WHERE id = v_user_id;

  -- 7. Optionally delete the auth user (uncomment to fully remove the account)
  -- DELETE FROM auth.users WHERE id = v_user_id;

  RAISE NOTICE '✅ Cleanup complete for email: %', v_target_email;
END $$;

-- ============================================================================
-- DEBUG: Check what would be deleted (run this first to preview)
-- ============================================================================
-- Uncomment and run separately to preview before running the DELETE script above:
/*
SELECT 'tasks' as tbl, count(*) FROM public.tasks WHERE couple_id = (SELECT couple_id FROM profiles WHERE id = (SELECT id FROM auth.users WHERE email = 'user@email.com'))
UNION ALL SELECT 'wishes', count(*) FROM public.wishlist_items WHERE couple_id = (SELECT couple_id FROM profiles WHERE id = (SELECT id FROM auth.users WHERE email = 'user@email.com'))
UNION ALL SELECT 'reminders', count(*) FROM public.reminders WHERE couple_id = (SELECT couple_id FROM profiles WHERE id = (SELECT id FROM auth.users WHERE email = 'user@email.com'))
UNION ALL SELECT 'expenses', count(*) FROM public.expenses WHERE couple_id = (SELECT couple_id FROM profiles WHERE id = (SELECT id FROM auth.users WHERE email = 'user@email.com'))
UNION ALL SELECT 'notifications', count(*) FROM public.notifications WHERE couple_id = (SELECT couple_id FROM profiles WHERE id = (SELECT id FROM auth.users WHERE email = 'user@email.com'));
*/
