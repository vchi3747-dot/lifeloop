import { supabase } from "@/integrations/supabase/client";

/**
 * Resolves the current authenticated Supabase user's ID.
 * Throws if no session is active.
 */
export async function getCurrentUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return user.id;
}
