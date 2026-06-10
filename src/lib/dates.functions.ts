import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";
import { ensureCouple } from "@/lib/couple.functions";

async function getCoupleId(userId: string) {
  return ensureCouple();
}

const SELECT = "id, couple_id, title, date, category, notes, reminder_schedule, created_by, created_at, updated_at, active";

function db() {
  return (supabase as any).from("important_dates");
}

export async function listImportantDates() {
  const { data, error } = await db()
    .select(SELECT)
    .order("date", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return { dates: data ?? [] };
}

export async function createImportantDate(input: {
  title: string;
  date: string;
  category: string;
  notes?: string;
  reminderSchedule?: number;
}) {
  const data = z.object({
    title: z.string().trim().min(1).max(200),
    date: z.string().min(1),
    category: z.string().trim().min(1).max(100),
    notes: z.string().optional().default(""),
    reminderSchedule: z.number().int().min(0).max(365).optional().default(7),
  }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await db()
    .insert({
      couple_id: coupleId,
      title: data.title,
      date: data.date,
      category: data.category,
      notes: data.notes,
      reminder_schedule: data.reminderSchedule,
      created_by: userId,
    })
    .select(SELECT)
    .single();
  if (error) throw new Error(error.message);
  return row;
}

export async function updateImportantDate(input: {
  id: string;
  title?: string;
  date?: string;
  category?: string;
  notes?: string;
  reminderSchedule?: number;
  active?: boolean;
}) {
  const data = z.object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(200).optional(),
    date: z.string().optional(),
    category: z.string().trim().min(1).max(100).optional(),
    notes: z.string().optional(),
    reminderSchedule: z.number().int().min(0).max(365).optional(),
    active: z.boolean().optional(),
  }).parse(input);
  const patch: Record<string, any> = {};
  if (data.title !== undefined) patch.title = data.title.trim();
  if (data.date !== undefined) patch.date = data.date;
  if (data.category !== undefined) patch.category = data.category.trim();
  if (data.notes !== undefined) patch.notes = data.notes;
  if (data.reminderSchedule !== undefined) patch.reminder_schedule = data.reminderSchedule;
  if (data.active !== undefined) patch.active = data.active;
  patch.updated_at = new Date().toISOString();
  const { error } = await db().update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteImportantDate(input: { id: string }) {
  const data = z.object({ id: z.string().uuid() }).parse(input);
  const { error } = await db().delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}
