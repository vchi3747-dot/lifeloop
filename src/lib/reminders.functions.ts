import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";

import { ensureCouple } from "@/lib/couple.functions";

async function getCoupleId(userId: string) {
  return ensureCouple();
}

async function notify(coupleId: string, userId: string, action: string, entityId: string, message: string) {
  await supabase.from("notifications").insert({ couple_id: coupleId, actor_id: userId, entity: "reminder", entity_id: entityId, action, message });
}

export async function listReminders() {
  const { data, error } = await supabase
    .from("reminders")
    .select("id, title, due_date, lead_days, done, owner_label, created_by, created_at, updated_at")
    .order("due_date", { ascending: true });
  if (error) throw new Error(error.message);
  return { reminders: data ?? [] };
}

export async function createReminder(input: {
  title: string;
  dueDate: string;
  leadDays?: number;
}) {
  const data = z.object({
    title: z.string().trim().min(1).max(300),
    dueDate: z.string().min(8),
    leadDays: z.number().int().min(0).max(365).default(1),
  }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase.from("reminders").insert({
    couple_id: coupleId,
    title: data.title.trim(),
    due_date: data.dueDate,
    lead_days: data.leadDays,
    created_by: userId,
  }).select("id, title, due_date, lead_days, done, owner_label, created_by, created_at, updated_at").single();
  if (error) throw new Error(error.message);
  await notify(coupleId, userId, "created", row.id, `added reminder "${data.title.trim()}"`);
  return row;
}

export async function updateReminder(input: {
  id: string;
  title?: string;
  dueDate?: string;
  leadDays?: number;
}) {
  const data = z.object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(300).optional(),
    dueDate: z.string().min(8).optional(),
    leadDays: z.number().int().min(0).max(365).optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: Record<string, any> = { updated_by: userId };
  if (data.title !== undefined) patch.title = data.title.trim();
  if (data.dueDate !== undefined) patch.due_date = data.dueDate;
  if (data.leadDays !== undefined) patch.lead_days = data.leadDays;
  const { error } = await supabase.from("reminders").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function toggleReminder(input: { id: string; done: boolean }) {
  const data = z.object({ id: z.string().uuid(), done: z.boolean() }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase.from("reminders").update({ done: data.done, updated_by: userId }).eq("id", data.id).select("title").single();
  if (error) throw new Error(error.message);
  await notify(coupleId, userId, data.done ? "completed" : "reopened", data.id, `${data.done ? "completed" : "reopened"} reminder "${row.title}"`);
  return { ok: true };
}

export async function deleteReminder(input: { id: string }) {
  const data = z.object({ id: z.string().uuid() }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row } = await supabase.from("reminders").select("title").eq("id", data.id).maybeSingle();
  const { error } = await supabase.from("reminders").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  await notify(coupleId, userId, "deleted", data.id, `deleted reminder "${row?.title ?? "(reminder)"}"`);
  return { ok: true };
}
