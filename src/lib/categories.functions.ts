import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";

import { ensureCouple } from "@/lib/couple.functions";

async function getCoupleId(userId: string) {
  return ensureCouple();
}

const DEFAULTS = ["Food", "Rent", "Transport", "Utilities", "Other"];

export async function listCategories() {
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  let { data, error } = await supabase
    .from("expense_categories")
    .select("id, name, created_at")
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    // seed defaults on first call
    const rows = DEFAULTS.map((name) => ({ couple_id: coupleId, name, created_by: userId }));
    const { data: ins, error: insErr } = await supabase.from("expense_categories").insert(rows).select("id, name, created_at");
    if (insErr) throw new Error(insErr.message);
    data = ins ?? [];
  }
  return { categories: data ?? [] };
}

export async function createCategory(input: { name: string }) {
  const data = z.object({ name: z.string().trim().min(1).max(60) }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase
    .from("expense_categories")
    .insert({ couple_id: coupleId, created_by: userId, name: data.name })
    .select("id, name")
    .single();
  if (error) throw new Error(error.message);
  return { category: row };
}

export async function deleteCategory(input: { id: string }) {
  const data = z.object({ id: z.string().uuid() }).parse(input);
  const { error } = await supabase.from("expense_categories").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}
