import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";

import { ensureCouple } from "@/lib/couple.functions";
import { toLocalDate } from "@/lib/utils";


async function getCoupleId(userId: string) {
  return ensureCouple();
}

const idSchema = z.object({ id: z.string().uuid() });

// ---------- EXPENSES ----------
export async function listExpenses() {
  const { data, error } = await supabase
    .from("expenses")
    .select("id, item_name, category, subcategory, amount, paid_by_label, notes, spent_on, created_by, created_at, is_income")
    .order("spent_on", { ascending: false });
  if (error) throw new Error(error.message);
  return { expenses: data ?? [] };
}

export async function createExpense(input: {
  itemName: string;
  category?: string;
  subcategory?: string;
  amount?: number;
  paidByLabel?: string;
  notes?: string;
  spentOn?: string;
  isIncome?: boolean;
  emergencyAccountId?: string;
}) {
  const data = z.object({
    itemName: z.string().trim().min(1).max(80),
    category: z.string().trim().min(1).max(120).default("Other"),
    subcategory: z.string().trim().max(120).optional(),
    amount: z.number().min(0).max(1e9).default(0),
    paidByLabel: z.string().trim().max(60).optional(),
    notes: z.string().trim().max(500).optional(),
    spentOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    isIncome: z.boolean().default(false),
    emergencyAccountId: z.string().uuid().optional(),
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
  if (data.subcategory) insert.subcategory = data.subcategory;
  if (data.emergencyAccountId) insert.emergency_account_id = data.emergencyAccountId;
  const { data: row, error } = await supabase.from("expenses").insert(insert).select("id").single();
  if (error) throw new Error(error.message);
  syncBudgetAfterExpense(coupleId, data.category, data.subcategory ?? null, data.spentOn ?? toLocalDate(new Date())).catch(() => {});
    return { id: row.id };
  }

export async function updateExpense(input: {
  id: string;
  itemName?: string;
  category?: string;
  subcategory?: string;
  amount?: number;
  paidByLabel?: string;
  notes?: string;
  isIncome?: boolean;
}) {
  const data = z.object({
    id: z.string().uuid(),
    itemName: z.string().trim().min(1).max(80).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    subcategory: z.string().trim().max(120).optional(),
    amount: z.number().min(0).max(1e9).optional(),
    paidByLabel: z.string().trim().max(60).optional(),
    notes: z.string().trim().max(500).optional(),
    isIncome: z.boolean().optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId };
  if (data.itemName !== undefined) patch.item_name = data.itemName;
  if (data.category !== undefined) patch.category = data.category;
  if (data.subcategory !== undefined) patch.subcategory = data.subcategory;
  if (data.amount !== undefined) patch.amount = data.amount;
  if (data.paidByLabel !== undefined) patch.paid_by_label = data.paidByLabel;
  if (data.notes !== undefined) patch.notes = data.notes;
  if (data.isIncome !== undefined) patch.is_income = data.isIncome;
  const { error } = await supabase.from("expenses").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  // Sync budget after update
  const { data: updatedExp } = await supabase.from("expenses").select("spent_on, category, subcategory").eq("id", data.id).maybeSingle();
  if (updatedExp) {
    const coupleId = await getCoupleId(userId);
    await syncBudgetAfterExpense(coupleId, updatedExp.category, updatedExp.subcategory, updatedExp.spent_on).catch(() => {});
  }
  return { ok: true };
}

export async function deleteExpense(input: { id: string }) {
  const data = idSchema.parse(input);
  const { data: exp } = await supabase.from("expenses").select("category, subcategory, spent_on").eq("id", data.id).maybeSingle();
  const { error } = await supabase.from("expenses").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  if (exp) {
    const userId = await getCurrentUserId();
    const coupleId = await getCoupleId(userId);
    syncBudgetAfterExpense(coupleId, exp.category, exp.subcategory, exp.spent_on).catch(() => {});
  }
  return { ok: true };
}


// ---------- BUDGET SYNC ----------
// Auto-sync budget spent values after expense changes
async function syncBudgetAfterExpense(coupleId: string, category: string, subcategory: string | null, spentOn: string) {
  const date = new Date(spentOn);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const yearMonth = year + "-" + month;

  // Find matching budgets (by category, optional subcategory)
  const { data: budgets } = await supabase
    .from("budgets")
    .select("id, category, subcategory, period")
    .eq("couple_id", coupleId)
    .eq("category", category);

  if (!budgets || budgets.length === 0) return;

  for (const budget of budgets) {
    // Build query to compute spent
    let query = supabase
      .from("expenses")
      .select("amount")
      .eq("couple_id", coupleId)
      .eq("category", category)
      .eq("is_income", false);

    // If budget has a subcategory, filter by it; otherwise sum ALL subcategories for this category
    if (budget.subcategory) {
      query = query.eq("subcategory", budget.subcategory);
    }

    // Filter by period
    if (budget.period === "monthly") {
      query = query.like("spent_on", yearMonth + "-%");
    } else {
      query = query.like("spent_on", year + "-%");
    }

    const { data: expenses } = await query;
    const spent = (expenses ?? []).reduce((s: number, e: any) => s + (e.amount || 0), 0);

    await supabase
      .from("budgets")
      .update({ spent, updated_by: (await getCurrentUserId().catch(() => null)) ?? undefined })
      .eq("id", budget.id);
  }
}

// ---------- BILLS ----------
export async function listBills() {
  const { data, error } = await supabase
    .from("bills")
    .select("id, title, amount, due_day, share_a, share_b, paid_by_label, notes, created_at")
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
  notes?: string;
}) {
  const data = z.object({
    title: z.string().trim().min(1).max(120).default("New bill"),
    amount: z.number().min(0).max(1e9).default(0),
    dueDay: z.number().int().min(1).max(31).default(1),
    shareA: z.number().min(0).max(100).default(50),
    shareB: z.number().min(0).max(100).default(50),
    paidByLabel: z.string().trim().min(1).max(60).default("Both"),
    notes: z.string().trim().max(500).optional(),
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
    notes: data.notes ?? null,
  } as any).select("id").single();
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
  notes?: string;
}) {
  const data = z.object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(120).optional(),
    amount: z.number().min(0).max(1e9).optional(),
    dueDay: z.number().int().min(1).max(31).optional(),
    shareA: z.number().min(0).max(100).optional(),
    shareB: z.number().min(0).max(100).optional(),
    paidByLabel: z.string().trim().min(1).max(60).optional(),
    notes: z.string().trim().max(500).optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId };
  if (data.title !== undefined) patch.title = data.title;
  if (data.amount !== undefined) patch.amount = data.amount;
  if (data.dueDay !== undefined) patch.due_day = data.dueDay;
  if (data.shareA !== undefined) patch.share_a = data.shareA / 100;
  if (data.shareB !== undefined) patch.share_b = data.shareB / 100;
  if (data.paidByLabel !== undefined) patch.paid_by_label = data.paidByLabel;
  if (data.notes !== undefined) patch.notes = data.notes;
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
  const patch: any = {};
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
    .select("id, category, subcategory, planned, spent, period, created_at")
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
    subcategory: z.string().trim().max(120).optional(),
    planned: z.number().min(0).max(1e9),
    period: z.enum(["monthly", "yearly"]).default("monthly"),
  }).parse(input);
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: existing, error: selErr } = await supabase
    .from("budgets").select("id")
    .eq("couple_id", coupleId).eq("category", data.category).eq("subcategory", data.subcategory ?? null as unknown as string).eq("period", data.period)
    .maybeSingle();
  if (selErr) throw new Error(selErr.message);
  if (existing) {
    const { error } = await supabase.from("budgets")
      .update({ planned: data.planned, updated_by: userId }).eq("id", existing.id);
    if (error) throw new Error(error.message);
    syncBudgetAfterExpense(coupleId, data.category, data.subcategory ?? null, toLocalDate(new Date())).catch(() => {});
    return { id: existing.id };
  }
  const { data: row, error } = await supabase.from("budgets")
    .insert({ couple_id: coupleId, created_by: userId, category: data.category, subcategory: data.subcategory ?? null, planned: data.planned, period: data.period })
    .select("id").single();
  if (error) throw new Error(error.message);
  return { id: row.id };
}

export async function createBudget(input?: {
  category?: string;
  subcategory?: string;
  planned?: number;
  spent?: number;
  period?: "monthly" | "yearly";
}) {
  const data = z.object({
    category: z.string().trim().min(1).max(120).default("New category"),
    subcategory: z.string().trim().max(120).optional(),
    planned: z.number().min(0).max(1e9).default(0),
    spent: z.number().min(0).max(1e9).default(0),
    period: z.enum(["monthly", "yearly"]).default("monthly"),
  }).parse(input ?? {});
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase.from("budgets").insert({
    couple_id: coupleId, created_by: userId,
    category: data.category, subcategory: data.subcategory ?? null, planned: data.planned, spent: data.spent, period: data.period,
  }).select("id").single();
  if (error) throw new Error(error.message);
  return { id: row.id };
}

export async function updateBudget(input: {
  id: string;
  category?: string;
  subcategory?: string;
  planned?: number;
  spent?: number;
  period?: "monthly" | "yearly";
}) {
  const data = z.object({
    id: z.string().uuid(),
    category: z.string().trim().min(1).max(120).optional(),
    subcategory: z.string().trim().max(120).optional(),
    planned: z.number().min(0).max(1e9).optional(),
    spent: z.number().min(0).max(1e9).optional(),
    period: z.enum(["monthly", "yearly"]).optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId };
  if (data.category !== undefined) patch.category = data.category;
  if (data.subcategory !== undefined) patch.subcategory = data.subcategory;
  if (data.planned !== undefined) patch.planned = data.planned;
  if (data.spent !== undefined) patch.spent = data.spent;
  if (data.period !== undefined) patch.period = data.period;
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

// ---------- EMERGENCY STATEMENT ----------
export async function getEmergencyStatement(input: { accountId: string }) {
  const data = z.object({ accountId: z.string().uuid() }).parse(input);
  const { data: expenses, error } = await supabase
    .from("expenses")
    .select("id, item_name, category, amount, paid_by_label, notes, spent_on, is_income, created_at")
    .eq("emergency_account_id", data.accountId)
    .order("spent_on", { ascending: false });
  if (error) throw new Error(error.message);
  return { transactions: expenses ?? [] };
}

// ---------- EMERGENCY ACCOUNTS ----------
export async function listEmergencyAccounts() {
  const { data, error } = await supabase
    .from("emergency_accounts")
    .select("id, owner_label, bank_name, account_id, goal_name, goal_amount, current_balance, details, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return { accounts: data ?? [] };
}

export async function createEmergencyAccount(input: {
  ownerLabel?: string;
  bankName?: string;
  accountId?: string;
  goalName?: string;
  goalAmount?: number;
  currentBalance?: number;
  details?: string;
}) {
  const data = z.object({
    ownerLabel: z.string().trim().min(1).max(60).default("Both"),
    bankName: z.string().trim().min(1).max(120).default("Bank"),
    accountId: z.string().trim().max(60).optional(),
    goalName: z.string().trim().max(200).optional(),
    goalAmount: z.number().min(0).max(1e9).default(0),
    currentBalance: z.number().min(0).max(1e9).default(0),
    details: z.string().trim().max(500).optional(),
  }).parse(input ?? {});
  const userId = await getCurrentUserId();
  const coupleId = await getCoupleId(userId);
  const { data: row, error } = await supabase.from("emergency_accounts").insert({
    couple_id: coupleId,
    created_by: userId,
    owner_label: data.ownerLabel,
    bank_name: data.bankName,
    account_id: data.accountId ?? null,
    goal_name: data.goalName ?? null,
    goal_amount: data.goalAmount,
    current_balance: data.currentBalance,
    details: data.details ?? null,
  } as any).select("id").single();
  if (error) throw new Error(error.message);
  return { id: row.id };
}

export async function updateEmergencyAccount(input: {
  id: string;
  ownerLabel?: string;
  bankName?: string;
  accountId?: string;
  goalName?: string;
  goalAmount?: number;
  currentBalance?: number;
  details?: string;
}) {
  const data = z.object({
    id: z.string().uuid(),
    ownerLabel: z.string().trim().min(1).max(60).optional(),
    bankName: z.string().trim().min(1).max(120).optional(),
    accountId: z.string().trim().max(60).optional(),
    goalName: z.string().trim().max(200).optional(),
    goalAmount: z.number().min(0).max(1e9).optional(),
    currentBalance: z.number().min(0).max(1e9).optional(),
    details: z.string().trim().max(500).optional(),
  }).parse(input);
  const userId = await getCurrentUserId();
  const patch: any = { updated_by: userId };
  if (data.ownerLabel !== undefined) patch.owner_label = data.ownerLabel;
  if (data.bankName !== undefined) patch.bank_name = data.bankName;
  if (data.accountId !== undefined) patch.account_id = data.accountId;
  if (data.goalName !== undefined) patch.goal_name = data.goalName;
  if (data.goalAmount !== undefined) patch.goal_amount = data.goalAmount;
  if (data.currentBalance !== undefined) patch.current_balance = data.currentBalance;
  if (data.details !== undefined) patch.details = data.details;
  const { error } = await supabase.from("emergency_accounts").update(patch).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteEmergencyAccount(input: { id: string }) {
  const data = idSchema.parse(input);
  const { error } = await supabase.from("emergency_accounts").delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}
