import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";

const Priority = z.enum(["Low", "Medium", "High"]);

import { ensureCouple } from "@/lib/couple.functions";

async function getCoupleId(userId: string) {
  return ensureCouple();
}

async function notify(coupleId: string, userId: string, action: string, entityId: string, message: string) {
  await supabase.from("notifications").insert({ couple_id: coupleId, actor_id: userId, entity: "wish", entity_id: entityId, action, message });
}

export async function listWishes() {
  const { data, error } = await supabase
    .from("wishlist_items")
    .select("id, title, details, price, priority, due_date, is_product, finances_arranged, saved, done, owner_label, created_by, created_at")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return { wishes: data ?? [] };
}

export async function createWish(input: {
  title: string;
  details?: string | null;
  priority?: "Low" | "Medium" | "High";
  dueDate?: string | null;
  isProduct?: boolean;
  financesArranged?: boolean;
  price?: number;
  saved?: number;
}) {
  const data = z.object({
    title: z.string().trim().min(1).max(300),
    details: z.string().max(2000).optional().nullable(),
    priority: Priority.default("Medium"),
    dueDate: z.string().nullable().optional(),
    isProduct: z.boolean().default(false),
    financesArranged: z.boolean().default(false),
    price: z.number().min(0).default(0),
    saved: z.number().min(0).default(0),
  }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase.from("wishlist_items").insert({
    couple_id: coupleId,
    title: data.title.trim(),
    details: data.details ?? null,
    priority: data.priority,
    due_date: data.dueDate ?? null,
    is_product: data.isProduct,
    finances_arranged: data.financesArranged,
    price: data.price,
    saved: data.saved,
    created_by: userId,
  }).select("id, title, details, price, priority, due_date, is_product, finances_arranged, saved, done, owner_label, created_by, created_at").single();
  if (error) throw new Error(error.message);
  await notify(coupleId, userId, "created", row.id, `added wish "${data.title.trim()}"`);
  return row;
}

export async function updateWish(input: {
  id: string;
  title?: string;
  details?: string | null;
  priority?: "Low" | "Medium" | "High";
  dueDate?: string | null;
  isProduct?: boolean;
  financesArranged?: boolean;
  price?: number;
  saved?: number;
  done?: boolean;
}) {
  const data = z.object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(300).optional(),
    details: z.string().max(2000).nullable().optional(),
    priority: Priority.optional(),
    dueDate: z.string().nullable().optional(),
    isProduct: z.boolean().optional(),
    financesArranged: z.boolean().optional(),
    price: z.number().min(0).optional(),
    saved: z.number().min(0).optional(),
    done: z.boolean().optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const patch: Record<string, any> = { updated_by: userId };
  if (data.title !== undefined) patch.title = data.title.trim();
  if (data.details !== undefined) patch.details = data.details;
  if (data.priority !== undefined) patch.priority = data.priority;
  if (data.dueDate !== undefined) patch.due_date = data.dueDate;
  if (data.isProduct !== undefined) patch.is_product = data.isProduct;
  if (data.financesArranged !== undefined) patch.finances_arranged = data.financesArranged;
  if (data.price !== undefined) patch.price = data.price;
  if (data.saved !== undefined) patch.saved = data.saved;
  if (data.done !== undefined) patch.done = data.done;
  const { data: row, error } = await supabase.from("wishlist_items").update(patch).eq("id", data.id).select("title").single();
  if (error) throw new Error(error.message);
  if (data.done !== undefined) {
    await notify(coupleId, userId, data.done ? "fulfilled" : "reopened", data.id, `${data.done ? "fulfilled" : "reopened"} wish "${row.title}"`);
  }
  return { ok: true };
}

export async function deleteWish(input: { id: string }) {
  const data = z.object({ id: z.string().uuid() }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row } = await supabase.from("wishlist_items").select("title").eq("id", data.id).maybeSingle();
  const { error } = await supabase.from("wishlist_items").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  await notify(coupleId, userId, "deleted", data.id, `deleted wish "${row?.title ?? "(wish)"}"`);
  return { ok: true };
}
