import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";
import { ensureCouple } from "@/lib/couple.functions";

async function getCoupleId(userId: string) {
  return ensureCouple();
}

export async function listHabits() {
  const { data, error } = await supabase
    .from("habits")
    .select("id, couple_id, name, assigned_to, completions, created_by, created_at, updated_at")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return { habits: data ?? [] };
}

export async function createHabit(input: { name: string; assignedTo?: string | null }) {
  const data = z.object({
    name: z.string().trim().min(1).max(200),
    assignedTo: z.string().uuid().nullable().optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase
    .from("habits")
    .insert({
      couple_id: coupleId,
      name: data.name.trim(),
      assigned_to: data.assignedTo ?? null,
      completions: {},
      created_by: userId,
    })
    .select("id, couple_id, name, assigned_to, completions, created_by, created_at, updated_at")
    .single();
  if (error) throw new Error(error.message);
  return row;
}

export async function toggleHabit(input: { id: string; completions: Record<string, string[]> }) {
  const data = z.object({
    id: z.string().uuid(),
    completions: z.record(z.array(z.string())),
  }).parse(input);
  const userId = await getCurrentUserId();
  const { error } = await supabase
    .from("habits")
    .update({
      completions: data.completions as any,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function updateHabit(input: {
  id: string;
  name?: string;
  assignedTo?: string | null;
}) {
  const data = z.object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(200).optional(),
    assignedTo: z.string().uuid().nullable().optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId, updated_at: new Date().toISOString() };
  if (data.name !== undefined) patch.name = data.name.trim();
  if (data.assignedTo !== undefined) patch.assigned_to = data.assignedTo;
  const { error } = await supabase.from("habits").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteHabit(input: { id: string }) {
  const data = z.object({ id: z.string().uuid() }).parse(input);
  const { error } = await supabase.from("habits").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}
