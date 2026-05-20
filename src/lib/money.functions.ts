import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function getCoupleId(supabase: any, userId: string) {
  const { data, error } = await supabase.from("profiles").select("couple_id").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.couple_id) throw new Error("Join a couple first");
  return data.couple_id as string;
}

const idSchema = z.object({ id: z.string().uuid() });

// ---------- EXPENSES ----------
export const listExpenses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("expenses")
      .select("id, category, amount, paid_by_label, notes, spent_on, created_by, created_at")
      .order("spent_on", { ascending: false });
    if (error) throw new Error(error.message);
    return { expenses: data ?? [] };
  });

export const createExpense = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      category: z.string().trim().min(1).max(120).default("Other"),
      amount: z.number().min(0).max(1e9).default(0),
      paidByLabel: z.string().trim().max(60).optional(),
      notes: z.string().trim().max(500).optional(),
      spentOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    }).parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const insert: any = {
      couple_id: coupleId,
      created_by: userId,
      category: data.category,
      amount: data.amount,
      paid_by_label: data.paidByLabel ?? "Both",
      notes: data.notes ?? null,
    };
    if (data.spentOn) insert.spent_on = data.spentOn;
    const { data: row, error } = await supabase.from("expenses").insert(insert).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const updateExpense = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      id: z.string().uuid(),
      category: z.string().trim().min(1).max(120).optional(),
      amount: z.number().min(0).max(1e9).optional(),
      paidByLabel: z.string().trim().max(60).optional(),
      notes: z.string().trim().max(500).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const patch: any = { updated_by: context.userId };
    if (data.category !== undefined) patch.category = data.category;
    if (data.amount !== undefined) patch.amount = data.amount;
    if (data.paidByLabel !== undefined) patch.paid_by_label = data.paidByLabel;
    if (data.notes !== undefined) patch.notes = data.notes;
    const { error } = await context.supabase.from("expenses").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteExpense = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => idSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("expenses").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- BILLS ----------
export const listBills = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("bills")
      .select("id, title, amount, due_day, share_a, share_b, created_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { bills: data ?? [] };
  });

export const createBill = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      title: z.string().trim().min(1).max(120).default("New bill"),
      amount: z.number().min(0).max(1e9).default(0),
      dueDay: z.number().int().min(1).max(31).default(1),
      shareA: z.number().min(0).max(100).default(50),
      shareB: z.number().min(0).max(100).default(50),
    }).parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row, error } = await supabase.from("bills").insert({
      couple_id: coupleId,
      created_by: userId,
      title: data.title,
      amount: data.amount,
      due_day: data.dueDay,
      share_a: data.shareA / 100,
      share_b: data.shareB / 100,
    }).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const updateBill = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      id: z.string().uuid(),
      title: z.string().trim().min(1).max(120).optional(),
      amount: z.number().min(0).max(1e9).optional(),
      dueDay: z.number().int().min(1).max(31).optional(),
      shareA: z.number().min(0).max(100).optional(),
      shareB: z.number().min(0).max(100).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const patch: any = { updated_by: context.userId };
    if (data.title !== undefined) patch.title = data.title;
    if (data.amount !== undefined) patch.amount = data.amount;
    if (data.dueDay !== undefined) patch.due_day = data.dueDay;
    if (data.shareA !== undefined) patch.share_a = data.shareA / 100;
    if (data.shareB !== undefined) patch.share_b = data.shareB / 100;
    const { error } = await context.supabase.from("bills").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteBill = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => idSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("bills").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- BUDGETS ----------
export const listBudgets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("budgets")
      .select("id, category, planned, spent, period, created_at")
      .order("category", { ascending: true });
    if (error) throw new Error(error.message);
    return { budgets: data ?? [] };
  });

export const upsertBudget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      category: z.string().trim().min(1).max(120),
      planned: z.number().min(0).max(1e9),
      period: z.enum(["monthly", "yearly"]).default("monthly"),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: existing, error: selErr } = await supabase
      .from("budgets")
      .select("id")
      .eq("couple_id", coupleId)
      .eq("category", data.category)
      .eq("period", data.period)
      .maybeSingle();
    if (selErr) throw new Error(selErr.message);
    if (existing) {
      const { error } = await supabase
        .from("budgets")
        .update({ planned: data.planned, updated_by: userId })
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
      return { id: existing.id };
    }
    const { data: row, error } = await supabase
      .from("budgets")
      .insert({ couple_id: coupleId, created_by: userId, category: data.category, planned: data.planned, period: data.period })
      .select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const createBudget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      category: z.string().trim().min(1).max(120).default("New category"),
      planned: z.number().min(0).max(1e9).default(0),
      spent: z.number().min(0).max(1e9).default(0),
    }).parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row, error } = await supabase.from("budgets").insert({
      couple_id: coupleId,
      created_by: userId,
      category: data.category,
      planned: data.planned,
      spent: data.spent,
    }).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const updateBudget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      id: z.string().uuid(),
      category: z.string().trim().min(1).max(120).optional(),
      planned: z.number().min(0).max(1e9).optional(),
      spent: z.number().min(0).max(1e9).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const patch: any = { updated_by: context.userId };
    if (data.category !== undefined) patch.category = data.category;
    if (data.planned !== undefined) patch.planned = data.planned;
    if (data.spent !== undefined) patch.spent = data.spent;
    const { error } = await context.supabase.from("budgets").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteBudget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => idSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("budgets").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- EMERGENCY FUNDS ----------
export const listEmergency = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("emergency_funds")
      .select("id, holder_label, amount, target, note, created_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { emergency: data ?? [] };
  });

export const createEmergency = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      holderLabel: z.string().trim().min(1).max(60).default("New"),
      amount: z.number().min(0).max(1e9).default(0),
      target: z.number().min(0).max(1e9).default(1000),
      note: z.string().trim().max(300).optional(),
    }).parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row, error } = await supabase.from("emergency_funds").insert({
      couple_id: coupleId,
      created_by: userId,
      holder_label: data.holderLabel,
      amount: data.amount,
      target: data.target,
      note: data.note ?? null,
    }).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const updateEmergency = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      id: z.string().uuid(),
      holderLabel: z.string().trim().min(1).max(60).optional(),
      amount: z.number().min(0).max(1e9).optional(),
      target: z.number().min(0).max(1e9).optional(),
      note: z.string().trim().max(300).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const patch: any = { updated_by: context.userId };
    if (data.holderLabel !== undefined) patch.holder_label = data.holderLabel;
    if (data.amount !== undefined) patch.amount = data.amount;
    if (data.target !== undefined) patch.target = data.target;
    if (data.note !== undefined) patch.note = data.note;
    const { error } = await context.supabase.from("emergency_funds").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteEmergency = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => idSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("emergency_funds").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------- EMIs ----------
export const listEmis = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("emis")
      .select("id, title, monthly, remaining_months, next_due, owner_label, created_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { emis: data ?? [] };
  });

export const createEmi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      title: z.string().trim().min(1).max(120).default("New EMI"),
      monthly: z.number().min(0).max(1e9).default(0),
      remainingMonths: z.number().int().min(0).max(600).default(12),
      nextDue: z.string().nullable().optional(),
      ownerLabel: z.string().trim().max(60).optional(),
    }).parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const coupleId = await getCoupleId(supabase, userId);
    const { data: row, error } = await supabase.from("emis").insert({
      couple_id: coupleId,
      created_by: userId,
      title: data.title,
      monthly: data.monthly,
      remaining_months: data.remainingMonths,
      next_due: data.nextDue && data.nextDue.length >= 8 ? data.nextDue.slice(0, 10) : null,
      owner_label: data.ownerLabel ?? "Both",
    }).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const updateEmi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      id: z.string().uuid(),
      title: z.string().trim().min(1).max(120).optional(),
      monthly: z.number().min(0).max(1e9).optional(),
      remainingMonths: z.number().int().min(0).max(600).optional(),
      nextDue: z.string().nullable().optional(),
      ownerLabel: z.string().trim().max(60).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const patch: any = { updated_by: context.userId };
    if (data.title !== undefined) patch.title = data.title;
    if (data.monthly !== undefined) patch.monthly = data.monthly;
    if (data.remainingMonths !== undefined) patch.remaining_months = data.remainingMonths;
    if (data.nextDue !== undefined) patch.next_due = data.nextDue && data.nextDue.length >= 8 ? data.nextDue.slice(0, 10) : null;
    if (data.ownerLabel !== undefined) patch.owner_label = data.ownerLabel;
    const { error } = await context.supabase.from("emis").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteEmi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => idSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("emis").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
