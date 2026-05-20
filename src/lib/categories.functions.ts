import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function getCoupleId(supabase: any, userId: string) {
  const { data, error } = await supabase.from("profiles").select("couple_id").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.couple_id) throw new Error("Join a couple first");
  return data.couple_id as string;
}

const DEFAULTS = ["Food", "Groceries", "Rent", "Utilities", "Transport", "Health", "Entertainment", "Shopping", "Travel", "Other"];

export const listCategories = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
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
  });

export const createCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ name: z.string().trim().min(1).max(60) }).parse(input))
  .handler(async ({ data, context }) => {
    const coupleId = await getCoupleId(context.supabase, context.userId);
    const { data: row, error } = await context.supabase
      .from("expense_categories")
      .insert({ couple_id: coupleId, created_by: context.userId, name: data.name })
      .select("id, name")
      .single();
    if (error) throw new Error(error.message);
    return { category: row };
  });

export const deleteCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("expense_categories").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
