import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Priority = z.enum(["Low", "Medium", "High"]);

async function getCoupleId(supabase: any, userId: string) {
  const { data, error } = await supabase.from("profiles").select("couple_id").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.couple_id) throw new Error("Join a couple first");
  return data.couple_id as string;
}
async function notify(supabase: any, coupleId: string, userId: string, action: string, entityId: string, message: string) {
  await supabase.from("notifications").insert({ couple_id: coupleId, actor_id: userId, entity: "wish", entity_id: entityId, action, message });
}

export const listWishes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("wishlist_items")
      .select("id, title, details, price, priority, due_date, is_product, finances_arranged, saved, done, owner_label, created_by, created_at")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return { wishes: data ?? [] };
  });

export const createWish = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      title: z.string().trim().min(1).max(300),
      details: z.string().max(2000).optional().nullable(),
      priority: Priority.default("Medium"),
      dueDate: z.string().nullable().optional(),
      isProduct: z.boolean().default(false),
      financesArranged: z.boolean().default(false),
      price: z.number().min(0).default(0),
      saved: z.number().min(0).default(0),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row, error } = await supabase.from("wishlist_items").insert({
      couple_id: coupleId,
      title: data.title.trim(),
      details: data.details ?? null,
      priority: data.priority,
      due_date: data.dueDate ? data.dueDate.slice(0, 10) : null,
      is_product: data.isProduct,
      finances_arranged: data.financesArranged,
      price: data.price,
      saved: data.saved,
      created_by: userId,
    }).select("id").single();
    if (error) throw new Error(error.message);
    await notify(supabase, coupleId, userId, "created", row.id, `added wish "${data.title.trim()}"`);
    return { id: row.id };
  });

export const updateWish = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      id: z.string().uuid(),
      done: z.boolean().optional(),
      financesArranged: z.boolean().optional(),
      saved: z.number().min(0).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const patch: { updated_by: string; done?: boolean; finances_arranged?: boolean; saved?: number } = { updated_by: userId };
    if (data.done !== undefined) patch.done = data.done;
    if (data.financesArranged !== undefined) patch.finances_arranged = data.financesArranged;
    if (data.saved !== undefined) patch.saved = data.saved;
    const { data: row, error } = await supabase.from("wishlist_items").update(patch).eq("id", data.id).select("title").single();
    if (error) throw new Error(error.message);
    if (data.done !== undefined) {
      await notify(supabase, coupleId, userId, data.done ? "fulfilled" : "reopened", data.id, `${data.done ? "fulfilled" : "reopened"} wish "${row.title}"`);
    }
    return { ok: true };
  });

export const deleteWish = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row } = await supabase.from("wishlist_items").select("title").eq("id", data.id).maybeSingle();
    const { error } = await supabase.from("wishlist_items").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await notify(supabase, coupleId, userId, "deleted", data.id, `deleted wish "${row?.title ?? "(wish)"}"`);
    return { ok: true };
  });
