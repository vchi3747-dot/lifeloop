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
