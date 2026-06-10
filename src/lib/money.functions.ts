import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";

import { ensureCouple } from "@/lib/couple.functions";

async function getCoupleId(userId: string) {
  return ensureCouple();
}

const idSchema = z.object({ id: z.string().uuid() });

// ---------- EXPENSES ----------
export async function listExpenses() {
  const { data, error } = await supabase
    .from("expenses")
    .select("id, item_name, category, amount, paid_by_label, notes, spent_on, created_by, created_at, is_income")
    .order("spent_on", { ascending: false });
  if (error) throw new Error(error.message);
  return { expenses: data ?? [] };
}

export async function createExpense(input: {
  itemName: string;
  category?: string;
  amount?: number;
  paidByLabel?: string;
  notes?: string;
  spentOn?: string;
  isIncome?: boolean;
}) {
  const data = z.object({
    itemName: z.string().trim().min(1).max(80),
    category: z.string().trim().min(1).max(120).default("Other"),
    amount: z.number().min(0).max(1e9).default(0),
    paidByLabel: z.string().trim().max(60).optional(),
    notes: z.string().trim().max(500).optional(),
    spentOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    isIncome: z.boolean().default(false),
  }).parse(input ?? {});
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const insert: any = {
    couple_id: coupleId,
    created_by: userId,
    item_name: data.itemName,
    category: data.category,
    amount: data.amount,
    paid_by_label: data.paidByLabel ?? "Both",
    notes: data.notes ?? null,
    is_income: data.isIncome,
  };
  if (data.spentOn) insert.spent_on = data.spentOn;
  const { data: row, error } = await supabase.from("expenses").insert(insert).select("id").single();
  if (error) throw new Error(error.message);
  return { id: row.id };
}

export async function updateExpense(input: {
  id: string;
  itemName?: string;
  category?: string;
  amount?: number;
  paidByLabel?: string;
  notes?: string;
  isIncome?: boolean;
}) {
  const data = z.object({
    id: z.string().uuid(),
    itemName: z.string().trim().min(1).max(80).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    amount: z.number().min(0).max(1e9).optional(),
    paidByLabel: z.string().trim().max(60).optional(),
    notes: z.string().trim().max(500).optional(),
    isIncome: z.boolean().optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId };
  if (data.itemName !== undefined) patch.item_name = data.itemName;
  if (data.category !== undefined) patch.category = data.category;
  if (data.amount !== undefined) patch.amount = data.amount;
  if (data.paidByLabel !== undefined) patch.paid_by_label = data.paidByLabel;
  if (data.notes !== undefined) patch.notes = data.notes;
  if (data.isIncome !== undefined) patch.is_income = data.isIncome;
  const { error } = await supabase.from("expenses").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteExpense(input: { id: string }) {
  const data = idSchema.parse(input);
  const { error } = await supabase.from("expenses").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

// ---------- BILLS ----------
export async function listBills() {
  const { data, error } = await supabase
    .from("bills")
    .select("id, title, amount, due_day, share_a, share_b, paid_by_label, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return { bills: data ?? [] };
}

export async function createBill(input: {
  title?: string;
  amount?: number;
  dueDay?: number;
  shareA?: number;
  shareB?: number;
  paidByLabel?: string;
}) {
  const data = z.object({
    title: z.string().trim().min(1).max(120).default("New bill"),
    amount: z.number().min(0).max(1e9).default(0),
    dueDay: z.number().int().min(1).max(31).default(1),
    shareA: z.number().min(0).max(100).default(50),
    shareB: z.number().min(0).max(100).default(50),
    paidByLabel: z.string().trim().min(1).max(60).default("Both"),
  }).parse(input ?? {});
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase.from("bills").insert({
    couple_id: coupleId,
    created_by: userId,
    title: data.title,
    amount: data.amount,
    due_day: data.dueDay,
    share_a: data.shareA / 100,
    share_b: data.shareB / 100,
    paid_by_label: data.paidByLabel,
  }).select("id").single();
  if (error) throw new Error(error.message);
  return { id: row.id };
}

export async function updateBill(input: {
  id: string;
  title?: string;
  amount?: number;
  dueDay?: number;
  shareA?: number;
  shareB?: number;
  paidByLabel?: string;
}) {
  const data = z.object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(120).optional(),
    amount: z.number().min(0).max(1e9).optional(),
    dueDay: z.number().int().min(1).max(31).optional(),
    shareA: z.number().min(0).max(100).optional(),
    shareB: z.number().min(0).max(100).optional(),
    paidByLabel: z.string().trim().min(1).max(60).optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId };
  if (data.title !== undefined) patch.title = data.title;
  if (data.amount !== undefined) patch.amount = data.amount;
  if (data.dueDay !== undefined) patch.due_day = data.dueDay;
  if (data.shareA !== undefined) patch.share_a = data.shareA / 100;
  if (data.shareB !== undefined) patch.share_b = data.shareB / 100;
  if (data.paidByLabel !== undefined) patch.paid_by_label = data.paidByLabel;
  const { error } = await supabase.from("bills").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteBill(input: { id: string }) {
  const data = idSchema.parse(input);
  const { error } = await supabase.from("bills").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

// ---------- BILL SETTLEMENTS ----------
export async function listSettlements() {
  const { data, error } = await supabase
    .from("bill_settlements")
    .select("id, from_label, to_label, amount, settled_on, note, created_at")
    .order("settled_on", { ascending: false });
  if (error) throw new Error(error.message);
  return { settlements: data ?? [] };
}

export async function createSettlement(input: {
  fromLabel: string;
  toLabel: string;
  amount: number;
  settledOn?: string;
  note?: string;
}) {
  const data = z.object({
    fromLabel: z.string().trim().min(1).max(60),
    toLabel: z.string().trim().min(1).max(60),
    amount: z.number().min(0.01).max(1e9),
    settledOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    note: z.string().trim().max(300).optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const insert: any = {
    couple_id: coupleId,
    created_by: userId,
    from_label: data.fromLabel,
    to_label: data.toLabel,
    amount: data.amount,
    note: data.note ?? null,
  };
  if (data.settledOn) insert.settled_on = data.settledOn;
  const { data: row, error } = await supabase.from("bill_settlements").insert(insert).select("id").single();
  if (error) throw new Error(error.message);
  return { id: row.id };
}

export async function updateSettlement(input: {
  id: string;
  fromLabel?: string;
  toLabel?: string;
  amount?: number;
  settledOn?: string;
  note?: string;
}) {
  const data = z.object({
    id: z.string().uuid(),
    fromLabel: z.string().trim().min(1).max(60).optional(),
    toLabel: z.string().trim().min(1).max(60).optional(),
    amount: z.number().min(0.01).max(1e9).optional(),
    settledOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    note: z.string().trim().max(300).optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId };
  if (data.fromLabel !== undefined) patch.from_label = data.fromLabel;
  if (data.toLabel !== undefined) patch.to_label = data.toLabel;
  if (data.amount !== undefined) patch.amount = data.amount;
  if (data.settledOn !== undefined) patch.settled_on = data.settledOn;
  if (data.note !== undefined) patch.note = data.note;
  const { error } = await supabase.from("bill_settlements").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteSettlement(input: { id: string }) {
  const data = idSchema.parse(input);
  const { error } = await supabase.from("bill_settlements").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

// ---------- BUDGETS ----------
export async function listBudgets() {
  const { data, error } = await supabase
    .from("budgets")
    .select("id, category, planned, spent, period, created_at")
    .order("category", { ascending: true });
  if (error) throw new Error(error.message);
  return { budgets: data ?? [] };
}

export async function upsertBudget(input: {
  category: string;
  planned: number;
  period?: "monthly" | "yearly";
}) {
  const data = z.object({
    category: z.string().trim().min(1).max(120),
    planned: z.number().min(0).max(1e9),
    period: z.enum(["monthly", "yearly"]).default("monthly"),
  }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: existing, error: selErr } = await supabase
    .from("budgets").select("id")
    .eq("couple_id", coupleId).eq("category", data.category).eq("period", data.period)
    .maybeSingle();
  if (selErr) throw new Error(selErr.message);
  if (existing) {
    const { error } = await supabase.from("budgets")
      .update({ planned: data.planned, updated_by: userId }).eq("id", existing.id);
    if (error) throw new Error(error.message);
    return { id: existing.id };
  }
  const { data: row, error } = await supabase.from("budgets")
    .insert({ couple_id: coupleId, created_by: userId, category: data.category, planned: data.planned, period: data.period })
    .select("id").single();
  if (error) throw new Error(error.message);
  return { id: row.id };
}

export async function createBudget(input?: {
  category?: string;
  planned?: number;
  spent?: number;
}) {
  const data = z.object({
    category: z.string().trim().min(1).max(120).default("New category"),
    planned: z.number().min(0).max(1e9).default(0),
    spent: z.number().min(0).max(1e9).default(0),
  }).parse(input ?? {});
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase.from("budgets").insert({
    couple_id: coupleId, created_by: userId,
    category: data.category, planned: data.planned, spent: data.spent,
  }).select("id").single();
  if (error) throw new Error(error.message);
  return { id: row.id };
}

export async function updateBudget(input: {
  id: string;
  category?: string;
  planned?: number;
  spent?: number;
}) {
  const data = z.object({
    id: z.string().uuid(),
    category: z.string().trim().min(1).max(120).optional(),
    planned: z.number().min(0).max(1e9).optional(),
    spent: z.number().min(0).max(1e9).optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId };
  if (data.category !== undefined) patch.category = data.category;
  if (data.planned !== undefined) patch.planned = data.planned;
  if (data.spent !== undefined) patch.spent = data.spent;
  const { error } = await supabase.from("budgets").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteBudget(input: { id: string }) {
  const data = idSchema.parse(input);
  const { error } = await supabase.from("budgets").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

// ---------- SAVINGS & INSURANCE (emergency_funds) ----------
export async function listEmergency() {
  const { data, error } = await supabase
    .from("emergency_funds")
    .select("id, holder_label, amount, target, note, kind, where_held, withdraw_days, claim_date, policy_number, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return { emergency: data ?? [] };
}

const savingsBase = z.object({
  kind: z.enum(["savings", "insurance"]).default("savings"),
  holderLabel: z.string().trim().min(1).max(60),
  amount: z.number().min(0).max(1e9).default(0),
  target: z.number().min(0).max(1e9).default(0),
  whereHeld: z.string().trim().max(120).optional(),
  withdrawDays: z.number().int().min(0).max(3650).optional(),
  claimDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  policyNumber: z.string().trim().max(80).optional(),
  note: z.string().trim().max(300).optional(),
});

export async function createEmergency(input: {
  kind?: "savings" | "insurance";
  holderLabel: string;
  amount?: number;
  target?: number;
  whereHeld?: string;
  withdrawDays?: number;
  claimDate?: string | null;
  policyNumber?: string;
  note?: string;
}) {
  const data = savingsBase.parse(input ?? {});
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase.from("emergency_funds").insert({
    couple_id: coupleId,
    created_by: userId,
    kind: data.kind,
    holder_label: data.holderLabel,
    amount: data.amount,
    target: data.target,
    where_held: data.whereHeld ?? null,
    withdraw_days: data.withdrawDays ?? null,
    claim_date: data.claimDate ?? null,
    policy_number: data.policyNumber ?? null,
    note: data.note ?? null,
  }).select("id").single();
  if (error) throw new Error(error.message);
  return { id: row.id };
}

export async function updateEmergency(input: {
  id: string;
  kind?: "savings" | "insurance";
  holderLabel?: string;
  amount?: number;
  target?: number;
  whereHeld?: string;
  withdrawDays?: number;
  claimDate?: string | null;
  policyNumber?: string;
  note?: string;
}) {
  const data = savingsBase.partial().extend({ id: z.string().uuid() }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId };
  if (data.kind !== undefined) patch.kind = data.kind;
  if (data.holderLabel !== undefined) patch.holder_label = data.holderLabel;
  if (data.amount !== undefined) patch.amount = data.amount;
  if (data.target !== undefined) patch.target = data.target;
  if (data.whereHeld !== undefined) patch.where_held = data.whereHeld;
  if (data.withdrawDays !== undefined) patch.withdraw_days = data.withdrawDays;
  if (data.claimDate !== undefined) patch.claim_date = data.claimDate;
  if (data.policyNumber !== undefined) patch.policy_number = data.policyNumber;
  if (data.note !== undefined) patch.note = data.note;
  const { error } = await supabase.from("emergency_funds").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteEmergency(input: { id: string }) {
  const data = idSchema.parse(input);
  const { error } = await supabase.from("emergency_funds").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

// ---------- RECURRING PAYMENTS ----------
export async function listEmis() {
  const { data, error } = await supabase
    .from("emis")
    .select("id, title, monthly, remaining_months, next_due, frequency, owner_label, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return { emis: data ?? [] };
}

export async function createEmi(input?: {
  title?: string;
  monthly?: number;
  remainingMonths?: number;
  nextDue?: string | null;
  ownerLabel?: string;
  frequency?: string;
}) {
  const data = z.object({
    title: z.string().trim().min(1).max(120).default("New recurring payment"),
    monthly: z.number().min(0).max(1e9).default(0),
    remainingMonths: z.number().int().min(0).max(600).default(12),
    nextDue: z.string().nullable().optional(),
    ownerLabel: z.string().trim().max(60).optional(),
    frequency: z.string().default("monthly"),
  }).parse(input ?? {});
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const insert: any = {
    couple_id: coupleId, created_by: userId,
    title: data.title, monthly: data.monthly,
    remaining_months: data.remainingMonths,
    next_due: data.nextDue && data.nextDue.length >= 8 ? data.nextDue.slice(0, 10) : null,
    owner_label: data.ownerLabel ?? "Both",
    frequency: data.frequency,
  };
  const { data: row, error } = await supabase.from("emis").insert(insert).select("id").single();
  if (error) throw new Error(error.message);
  return { id: row.id };
}

export async function updateEmi(input: {
  id: string;
  title?: string;
  monthly?: number;
  remainingMonths?: number;
  nextDue?: string | null;
  ownerLabel?: string;
  frequency?: string;
}) {
  const data = z.object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(120).optional(),
    monthly: z.number().min(0).max(1e9).optional(),
    remainingMonths: z.number().int().min(0).max(600).optional(),
    nextDue: z.string().nullable().optional(),
    ownerLabel: z.string().trim().max(60).optional(),
    frequency: z.string().optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId };
  if (data.title !== undefined) patch.title = data.title;
  if (data.monthly !== undefined) patch.monthly = data.monthly;
  if (data.remainingMonths !== undefined) patch.remaining_months = data.remainingMonths;
  if (data.nextDue !== undefined) patch.next_due = data.nextDue && data.nextDue.length >= 8 ? data.nextDue.slice(0, 10) : null;
  if (data.ownerLabel !== undefined) patch.owner_label = data.ownerLabel;
  if (data.frequency !== undefined) patch.frequency = data.frequency;
  const { error } = await supabase.from("emis").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteEmi(input: { id: string }) {
  const data = idSchema.parse(input);
  const { error } = await supabase.from("emis").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}
