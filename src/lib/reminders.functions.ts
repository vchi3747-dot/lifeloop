import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function getCoupleId(supabase: any, userId: string) {
  const { data, error } = await supabase.from("profiles").select("couple_id").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.couple_id) throw new Error("Join a couple first");
  return data.couple_id as string;
}
async function notify(supabase: any, coupleId: string, userId: string, action: string, entityId: string, message: string) {
  await supabase.from("notifications").insert({ couple_id: coupleId, actor_id: userId, entity: "reminder", entity_id: entityId, action, message });
}

export const listReminders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("reminders")
      .select("id, title, due_date, lead_days, done, owner_label, created_by, created_at")
      .order("due_date", { ascending: true });
    if (error) throw new Error(error.message);
    return { reminders: data ?? [] };
  });

export const createReminder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      title: z.string().trim().min(1).max(300),
      dueDate: z.string().min(8),
      leadDays: z.number().int().min(0).max(365).default(1),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row, error } = await supabase.from("reminders").insert({
      couple_id: coupleId,
      title: data.title.trim(),
      due_date: data.dueDate.slice(0, 10),
      lead_days: data.leadDays,
      created_by: userId,
    }).select("id").single();
    if (error) throw new Error(error.message);
    await notify(supabase, coupleId, userId, "created", row.id, `added reminder "${data.title.trim()}"`);
    return { id: row.id };
  });

export const toggleReminder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid(), done: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row, error } = await supabase.from("reminders").update({ done: data.done, updated_by: userId }).eq("id", data.id).select("title").single();
    if (error) throw new Error(error.message);
    await notify(supabase, coupleId, userId, data.done ? "completed" : "reopened", data.id, `${data.done ? "completed" : "reopened"} reminder "${row.title}"`);
    return { ok: true };
  });

export const deleteReminder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row } = await supabase.from("reminders").select("title").eq("id", data.id).maybeSingle();
    const { error } = await supabase.from("reminders").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await notify(supabase, coupleId, userId, "deleted", data.id, `deleted reminder "${row?.title ?? "(reminder)"}"`);
    return { ok: true };
  });
