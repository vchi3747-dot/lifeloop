import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const PrioritySchema = z.enum(["Low", "Medium", "High"]);

async function getCoupleId(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("couple_id")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.couple_id) throw new Error("Join a couple first");
  return data.couple_id as string;
}

async function notify(
  supabase: any,
  coupleId: string,
  userId: string,
  action: string,
  entityId: string,
  message: string,
) {
  await supabase.from("notifications").insert({
    couple_id: coupleId,
    actor_id: userId,
    entity: "task",
    entity_id: entityId,
    action,
    message,
  });
}

export const listTasks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase
      .from("tasks")
      .select("id, couple_id, title, details, priority, owner_label, assigned_to, due_date, done, created_by, created_at, updated_at")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return { tasks: data ?? [] };
  });

export const createTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      title: z.string().trim().min(1).max(300),
      details: z.string().max(2000).optional().nullable(),
      priority: PrioritySchema.default("Medium"),
      ownerLabel: z.string().max(120).optional().nullable(),
      dueDate: z.string().nullable().optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const dueDate = data.dueDate ? data.dueDate.slice(0, 10) : null;
    const { data: row, error } = await supabase
      .from("tasks")
      .insert({
        couple_id: coupleId,
        title: data.title.trim(),
        details: data.details ?? null,
        priority: data.priority,
        owner_label: data.ownerLabel ?? null,
        due_date: dueDate,
        created_by: userId,
        done: false,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    await notify(supabase, coupleId, userId, "created", row.id, `added task "${data.title.trim()}"`);
    return { id: row.id };
  });

export const toggleTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ id: z.string().uuid(), done: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row, error } = await supabase
      .from("tasks")
      .update({ done: data.done, updated_by: userId })
      .eq("id", data.id)
      .select("title")
      .single();
    if (error) throw new Error(error.message);
    await notify(
      supabase,
      coupleId,
      userId,
      data.done ? "completed" : "reopened",
      data.id,
      `${data.done ? "completed" : "reopened"} task "${row.title}"`,
    );
    return { ok: true };
  });

export const deleteTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row } = await supabase.from("tasks").select("title").eq("id", data.id).maybeSingle();
    const { error } = await supabase.from("tasks").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await notify(supabase, coupleId, userId, "deleted", data.id, `deleted task "${row?.title ?? "(task)"}"`);
    return { ok: true };
  });
