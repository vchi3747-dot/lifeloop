import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase
      .from("messages")
      .select("id, couple_id, sender_id, body, created_at")
      .order("created_at", { ascending: true })
      .limit(200);
    if (error) throw new Error(error.message);
    return { messages: data ?? [] };
  });

export const sendMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ body: z.string().trim().min(1).max(4000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: me, error: pErr } = await supabase
      .from("profiles")
      .select("couple_id")
      .eq("id", userId)
      .maybeSingle();
    if (pErr) throw new Error(pErr.message);
    if (!me?.couple_id) throw new Error("Join a couple first");

    const { error } = await supabase.from("messages").insert({
      couple_id: me.couple_id,
      sender_id: userId,
      body: data.body.trim(),
    });
    if (error) {
      // RLS will reject when status != 'active'
      if (/row-level security/i.test(error.message)) {
        throw new Error("Chat unlocks once your partner joins");
      }
      throw new Error(error.message);
    }
    return { ok: true };
  });

export const markChatSeen = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: me } = await supabase.from("profiles").select("couple_id").eq("id", userId).maybeSingle();
    if (!me?.couple_id) return { ok: true };
    await supabase
      .from("couple_members")
      .update({ last_seen_at: new Date().toISOString() })
      .eq("couple_id", me.couple_id)
      .eq("user_id", userId);
    return { ok: true };
  });

export const getCoupleSeen = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: me } = await supabase.from("profiles").select("couple_id").eq("id", userId).maybeSingle();
    if (!me?.couple_id) return { members: [] as { user_id: string; last_seen_at: string }[] };
    const { data, error } = await supabase
      .from("couple_members")
      .select("user_id, last_seen_at")
      .eq("couple_id", me.couple_id);
    if (error) throw new Error(error.message);
    return { members: data ?? [] };
  });
