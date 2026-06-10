import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";

import { ensureCouple } from "@/lib/couple.functions";

async function getCoupleId(userId: string) {
  return ensureCouple();
}

export async function listVaultItems() {
  const { data, error } = await supabase
    .from("vault_items")
    .select("id, label, value, category, created_by, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return { items: data ?? [] };
}

export async function createVaultItem(input: {
  label: string;
  value: string;
  category?: string;
}) {
  const data = z
    .object({
      label: z.string().trim().min(1).max(200),
      value: z.string().trim().min(1).max(10000),
      category: z.string().trim().min(1).max(50).optional(),
    })
    .parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { error } = await supabase.from("vault_items").insert({
    couple_id: coupleId,
    created_by: userId,
    label: data.label,
    value: data.value,
    category: data.category ?? "note",
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteVaultItem(input: { id: string }) {
  const data = z.object({ id: z.string().uuid() }).parse(input);
  const { error } = await supabase.from("vault_items").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}
