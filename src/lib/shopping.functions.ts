import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";
import { ensureCouple } from "@/lib/couple.functions";

async function getCoupleId(userId: string) {
  return ensureCouple();
}

export async function listShoppingItems() {
  const { data, error } = await supabase
    .from("shopping_items")
    .select("id, couple_id, title, category, quantity, unit, checked, created_by, created_at, updated_at")
    .order("checked", { ascending: true })
    .order("category", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return { items: data ?? [] };
}

export async function createShoppingItem(input: {
  title: string;
  category?: string;
  quantity?: number;
  unit?: string;
}) {
  const data = z.object({
    title: z.string().trim().min(1).max(200),
    category: z.string().trim().min(1).max(50).default("Other"),
    quantity: z.number().int().min(1).default(1),
    unit: z.string().trim().min(1).max(20).default("pcs"),
  }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase
    .from("shopping_items")
    .insert({
      couple_id: coupleId,
      title: data.title.trim(),
      category: data.category,
      quantity: data.quantity,
      unit: data.unit,
      created_by: userId,
    })
    .select("id, couple_id, title, category, quantity, unit, checked, created_by, created_at, updated_at")
    .single();
  if (error) throw new Error(error.message);
  return row;
}

export async function toggleShoppingItem(input: { id: string; checked: boolean }) {
  const data = z.object({ id: z.string().uuid(), checked: z.boolean() }).parse(input);
  const { error } = await supabase
    .from("shopping_items")
    .update({ checked: data.checked, updated_at: new Date().toISOString() })
    .eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function updateShoppingItem(input: {
  id: string;
  title?: string;
  category?: string;
  quantity?: number;
  unit?: string;
}) {
  const data = z.object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(200).optional(),
    category: z.string().trim().min(1).max(50).optional(),
    quantity: z.number().int().min(1).optional(),
    unit: z.string().trim().min(1).max(20).optional(),
  }).parse(input);
  const patch: Record<string, any> = { updated_at: new Date().toISOString() };
  if (data.title !== undefined) patch.title = data.title.trim();
  if (data.category !== undefined) patch.category = data.category;
  if (data.quantity !== undefined) patch.quantity = data.quantity;
  if (data.unit !== undefined) patch.unit = data.unit;
  const { error } = await supabase.from("shopping_items").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteShoppingItem(input: { id: string }) {
  const data = z.object({ id: z.string().uuid() }).parse(input);
  const { error } = await supabase.from("shopping_items").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function clearCheckedItems() {
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { error } = await supabase
    .from("shopping_items")
    .delete()
    .eq("couple_id", coupleId)
    .eq("checked", true);
  if (error) throw new Error(error.message);
  return { ok: true };
}
