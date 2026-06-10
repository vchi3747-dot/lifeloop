import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";

export async function listMessages() {
  const { data, error } = await supabase
    .from("messages")
    .select("id, couple_id, sender_id, body, created_at, reply_to_id")
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) throw new Error(error.message);
  return { messages: data ?? [] };
}

export async function sendMessage(input: { body: string; replyToId?: string | null }) {
  const data = z.object({ body: z.string().trim().min(1).max(4000), replyToId: z.string().uuid().nullable().optional() }).parse(input);
  const userId = await getCurrentUserId();

  const { data: me, error: pErr } = await supabase
    .from("profiles")
    .select("couple_id")
    .eq("id", userId)
    .maybeSingle();
  if (pErr) throw new Error(pErr.message);
  if (!me?.couple_id) throw new Error("Join a couple first");

  const { data: inserted, error } = await supabase
    .from("messages")
    .insert({
      couple_id: me.couple_id,
      sender_id: userId,
      body: data.body.trim(),
      reply_to_id: data.replyToId ?? null,
    } as any)
    .select("id, couple_id, sender_id, body, created_at, reply_to_id")
    .single();
  if (error) {
    // RLS will reject when status != 'active'
    if (/row-level security/i.test(error.message)) {
      throw new Error("Chat unlocks once your partner joins");
    }
    throw new Error(error.message);
  }

  // Fire push notification to partner via edge function (best-effort)
  if (inserted) {
    supabase.functions
      .invoke("send-chat-push", {
        body: { record: inserted },
      })
      .catch((err) => {
        console.error("[Push] Edge function invoke failed:", err);
      });
  }

  return { ok: true };
}

export async function markChatSeen() {
  const userId = await getCurrentUserId();
  const { data: me } = await supabase.from("profiles").select("couple_id").eq("id", userId).maybeSingle();
  if (!me?.couple_id) return { ok: true };
  await supabase
    .from("couple_members")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("couple_id", me.couple_id)
    .eq("user_id", userId);
  return { ok: true };
}

export async function getCoupleSeen() {
  const userId = await getCurrentUserId();
  const { data: me } = await supabase.from("profiles").select("couple_id").eq("id", userId).maybeSingle();
  if (!me?.couple_id) return { members: [] as { user_id: string; last_seen_at: string }[] };
  const { data, error } = await supabase
    .from("couple_members")
    .select("user_id, last_seen_at")
    .eq("couple_id", me.couple_id);
  if (error) throw new Error(error.message);
  return { members: data ?? [] };
}
