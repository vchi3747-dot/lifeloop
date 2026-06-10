import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";

const PrioritySchema = z.enum(["Low", "Medium", "High"]);

import { ensureCouple } from "@/lib/couple.functions";

async function getCoupleId(userId: string) {
  return ensureCouple();
}

async function notify(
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

export async function listTasks() {
  const { data, error } = await supabase
    .from("tasks")
    .select("id, couple_id, title, details, priority, owner_label, assigned_to, due_date, done, eta, created_by, created_at, updated_at")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return { tasks: data ?? [] };
}

export async function createTask(input: {
  title: string;
  details?: string | null;
  priority?: "Low" | "Medium" | "High";
  ownerLabel?: string | null;
  dueDate?: string | null;
  eta?: string | null;
}) {
  const data = z.object({
    title: z.string().trim().min(1).max(300),
    details: z.string().max(2000).optional().nullable(),
    priority: PrioritySchema.default("Medium"),
    ownerLabel: z.string().max(120).optional().nullable(),
    dueDate: z.string().nullable().optional(),
    eta: z.string().max(100).nullable().optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const dueDate = data.dueDate ?? null;
  const { data: row, error } = await supabase
    .from("tasks")
    .insert({
      couple_id: coupleId,
      title: data.title.trim(),
      details: data.details ?? null,
      priority: data.priority,
      owner_label: data.ownerLabel ?? null,
      due_date: dueDate,
      eta: data.eta ?? null,
      created_by: userId,
      done: false,
    })
    .select("id, couple_id, title, details, priority, owner_label, assigned_to, due_date, done, eta, created_by, created_at, updated_at")
    .single();
  if (error) throw new Error(error.message);
  await notify(coupleId, userId, "created", row.id, `added task "${data.title.trim()}"`);
  return row;
}

export async function toggleTask(input: { id: string; done: boolean }) {
  const data = z.object({ id: z.string().uuid(), done: z.boolean() }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const now = new Date().toISOString();
  const { data: row, error } = await supabase
    .from("tasks")
    .update({ done: data.done, updated_by: userId, updated_at: now })
    .eq("id", data.id)
    .select("title")
    .single();
  if (error) throw new Error(error.message);
  await notify(
    coupleId,
    userId,
    data.done ? "completed" : "reopened",
    data.id,
    `${data.done ? "completed" : "reopened"} task "${row.title}"`,
  );
  return { ok: true };
}

export async function updateTask(input: {
  id: string;
  title?: string;
  details?: string | null;
  priority?: "Low" | "Medium" | "High";
  ownerLabel?: string | null;
  dueDate?: string | null;
  eta?: string | null;
}) {
  const data = z.object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(300).optional(),
    details: z.string().max(2000).nullable().optional(),
    priority: PrioritySchema.optional(),
    ownerLabel: z.string().max(120).nullable().optional(),
    dueDate: z.string().nullable().optional(),
    eta: z.string().max(100).nullable().optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: Record<string, any> = { updated_by: userId };
  if (data.title !== undefined) patch.title = data.title.trim();
  if (data.details !== undefined) patch.details = data.details;
  if (data.priority !== undefined) patch.priority = data.priority;
  if (data.ownerLabel !== undefined) patch.owner_label = data.ownerLabel;
  if (data.dueDate !== undefined) patch.due_date = data.dueDate;
  if (data.eta !== undefined) patch.eta = data.eta;
  const { error } = await supabase.from("tasks").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteTask(input: { id: string }) {
  const data = z.object({ id: z.string().uuid() }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row } = await supabase.from("tasks").select("title").eq("id", data.id).maybeSingle();
  const { error } = await supabase.from("tasks").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  await notify(coupleId, userId, "deleted", data.id, `deleted task "${row?.title ?? "(task)"}"`);
  return { ok: true };
}
