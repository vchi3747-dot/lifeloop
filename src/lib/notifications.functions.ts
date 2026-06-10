import { supabase } from "@/integrations/supabase/client";

export async function listNotifications() {
  const { data, error } = await supabase
    .from("notifications")
    .select("id, actor_id, entity, entity_id, action, message, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return { notifications: data ?? [] };
}
