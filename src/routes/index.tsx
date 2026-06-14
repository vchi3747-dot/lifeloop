import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useRef, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { LayoutDashboard, Heart, Wallet, MessageCircle, Trash2, ChevronDown, User, Pencil, Plus, ArrowRightLeft } from "lucide-react";
import { useApp, useCurrencySymbol } from "@/lib/app-store";
import { toTitleCase, toLocalDate } from "@/lib/utils";
import { getMe } from "@/lib/couple.functions";
import { ChatPanel } from "@/components/ChatPanel";
import { AddTaskDialog, type NewTask } from "@/components/AddTaskDialog";
import { AddWishDialog, type NewWish } from "@/components/AddWishDialog";
import { AddReminderDialog, type NewReminder } from "@/components/AddReminderDialog";
  const revertEmiPayment = async (id: string) => {
  };
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { listTasks, createTask, toggleTask, deleteTask as deleteTaskFn } from "@/lib/tasks.functions";
import { listReminders, createReminder, toggleReminder, deleteReminder as deleteReminderFn } from "@/lib/reminders.functions";
import { listWishes, createWish, updateWish, deleteWish as deleteWishFn } from "@/lib/wishes.functions";
import {
  listExpenses, createExpense, updateExpense as updateExpenseFn, deleteExpense as deleteExpenseFn,
  listBills, createBill, updateBill as updateBillFn, deleteBill as deleteBillFn,
  listBudgets, createBudget, updateBudget as updateBudgetFn, deleteBudget as deleteBudgetFn,
  listEmis, createEmi, updateEmi as updateEmiFn, deleteEmi as deleteEmiFn,
  listSettlements, createSettlement, updateSettlement as updateSettlementFn, deleteSettlement as deleteSettlementFn,
  listEmergencyAccounts, createEmergencyAccount, updateEmergencyAccount as updateEmergencyAccountFn, deleteEmergencyAccount as deleteEmergencyAccountFn, getEmergencyStatement,
} from "@/lib/money.functions";
import { listCategories } from "@/lib/categories.functions";
import { CategoriesDialog } from "@/components/CategoriesDialog";
import { AddExpenseDialog, type NewExpense } from "@/components/AddExpenseDialog";
import { AddBillDialog, type NewBill, type BillEditData } from "@/components/AddBillDialog";
import { SettleBillDialog, type NewSettlement, type SettlementEditData } from "@/components/SettleBillDialog";

import { BudgetEditDialog, type BudgetEditData } from "@/components/BudgetEditDialog";
import { AddEmiDialog, type NewEmi, type EmiEditData } from "@/components/AddEmiDialog";
import { EmergencyAccounts, type EmergencyAccount } from "@/components/EmergencyAccounts";
import { TransferDialog } from "@/components/TransferDialog";
import { EmergencyStatementDialog } from "@/components/EmergencyStatementDialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { TimelinePanel } from "@/components/TimelinePanel";
import { CalendarPanel, type CalEvent } from "@/components/CalendarPanel";
import { HomePanel } from "@/components/HomePanel";
import { LifePanel } from "@/components/LifePanel";
import { ProfilePanel } from "@/components/ProfilePanel";
import { listImportantDates } from "@/lib/dates.functions";
import { getCoupleSeen } from "@/lib/chat.functions";
import { useSwipeSubTabs } from "@/hooks/use-swipe-sub-tabs";
import type { ImportantDate } from "@/components/ImportantDatesSection";

function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const d = new Date(iso); d.setHours(0,0,0,0);
  const t = new Date(); t.setHours(0,0,0,0);
  return Math.round((d.getTime() - t.getTime()) / 86400000);
}
function isoInDays(n: number) {
  const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() + n);
  return d.toISOString();
}

type Priority = "Low" | "Medium" | "High";
type Task = { id: string; title: string; owner: string; details: string; priority: Priority; dueDate: string | null; done: boolean; addedBy: string };
type Wish = { id: string; title: string; details: string; priority: Priority; dueDate: string | null; isProduct: boolean; financesArranged: boolean; price: number; saved: number; done: boolean; addedBy: string };
type Reminder = { id: string; title: string; dueDate: string; leadDays: number; done: boolean; addedBy: string };
const initialTasks: Task[] = [
  { id: "anniversary-dinner", title: "Confirm anniversary dinner", owner: "Partner", priority: "High", details: "Call the restaurant, confirm the terrace table, and arrange the taxi.", dueDate: isoInDays(0), done: false, addedBy: "Sarah" },
  { id: "home-insurance", title: "Renew home insurance", owner: "Both", priority: "Medium", details: "Compare renewal quote with last year and approve the annual payment.", dueDate: isoInDays(4), done: false, addedBy: "Adam" },
  { id: "maya-gift", title: "Pick birthday gift for Maya", owner: "You", priority: "Low", details: "Shortlist two meaningful options and order before shipping cut-off.", dueDate: isoInDays(9), done: false, addedBy: "Sarah" },
];


const initialDates = [
  { id: "lake-weekend", day: "12", month: "Nov", title: "Lake weekend", location: "North cabin", note: "Cabin, groceries, playlist", dueInDays: 7 },
  { id: "parents-dinner", day: "18", month: "Nov", title: "Parents dinner", location: "Mum and Dad's", note: "Bring dessert", dueInDays: 13 },
  { id: "visa-reminder", day: "02", month: "Dec", title: "Visa reminder", location: "Online portal", note: "Upload documents", dueInDays: 27 },
];

const initialOverview = {
  today: "Today · Thursday, 14 Nov",
  todayFocus: "Anniversary dinner tonight at 19:30.",
  specialDay: "5th anniversary",
  specialDayNote: "Five years since the first dinner at the lake.",
};

const initialWishes: Wish[] = [
  { id: "oak-chairs", title: "Oak dining chairs", details: "Six matching chairs with warm timber finish.", priority: "High", dueDate: null, isProduct: true, financesArranged: false, price: 1200, saved: 816, done: false, addedBy: "Sarah" },
  { id: "lisbon-weekend", title: "Weekend in Lisbon", details: "Three-night spring escape with a food tour.", priority: "Medium", dueDate: isoInDays(120), isProduct: false, financesArranged: true, price: 0, saved: 0, done: false, addedBy: "Adam" },
  { id: "espresso-machine", title: "New espresso machine", details: "Compact model, quiet grinder, easy maintenance.", priority: "Low", dueDate: null, isProduct: true, financesArranged: false, price: 800, saved: 96, done: false, addedBy: "Sarah" },
];
const initialNotes = [
  { id: "quiet-sunday", title: "Quiet Sunday", detail: "Protect next Sunday afternoon — no errands, no visitors." },
  { id: "school-decision", title: "School decision", detail: "Talk through the school decision after dinner, not in passing." },
];

const initialExpenses = [
  { id: "exp-rent", category: "Rent", amount: 1800, paidBy: "Adam", note: "Apartment lease" },
  { id: "exp-grocery", category: "Groceries", amount: 420, paidBy: "Sarah", note: "Weekly shop" },
  { id: "exp-utilities", category: "Utilities", amount: 180, paidBy: "Both", note: "Power + internet" },
];

const initialBills = [
  { id: "bill-rent", title: "Rent", amount: 1800, sarahShare: 50, adamShare: 50, dueDay: "1st" },
  { id: "bill-internet", title: "Internet", amount: 60, sarahShare: 50, adamShare: 50, dueDay: "5th" },
  { id: "bill-streaming", title: "Streaming bundle", amount: 35, sarahShare: 60, adamShare: 40, dueDay: "12th" },
];

const initialBudgets = [
  { id: "bud-food", category: "Food & dining", planned: 700, spent: 480 },
  { id: "bud-travel", category: "Travel", planned: 400, spent: 120 },
  { id: "bud-home", category: "Home", planned: 300, spent: 215 },
];

const initialEmergency = [
  { id: "em-sarah", holder: "Sarah", amount: 4200, target: 6000, note: "High-yield savings" },
  { id: "em-adam", holder: "Adam", amount: 3650, target: 6000, note: "Money market account" },
];

const initialEmis = [
  { id: "emi-car", title: "Car loan", monthly: 320, remaining: 18, nextDue: "20 Nov", owner: "Adam" },
  { id: "emi-laptop", title: "Laptop EMI", monthly: 95, remaining: 6, nextDue: "08 Nov", owner: "Sarah" },
];

type TabId = "home" | "chat" | "life" | "money" | "profile";

const tabs: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "home", label: "Home", icon: LayoutDashboard },
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "life", label: "Life", icon: Heart },
  { id: "money", label: "Money", icon: Wallet },
  { id: "profile", label: "Profile", icon: User },
];


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Couple Copilot — Private Life Dashboard" },
      {
        name: "description",
        content: "A secure shared command center for couples to track tasks, dates, wishes, notes, and everything important between them.",
      },
      { property: "og:title", content: "Couple Copilot — Private Life Dashboard" },
      {
        property: "og:description",
        content: "A secure shared command center for the important things between two partners.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [overview, setOverview] = useState(initialOverview);
  const cur = useCurrencySymbol();
  const { auth, isReady } = useApp();
  const getMeFn = useServerFn(getMe);
  const { data: me } = useQuery({ queryKey: ["me"], queryFn: () => getMeFn(), enabled: isReady && !!auth.user });
  const myName = toTitleCase(me?.profile?.name) || "You";
  const hasPartnerName = !!(me?.partner?.name?.trim() || me?.profile?.partner_name?.trim());
  const partnerName = toTitleCase(me?.partner?.name || me?.profile?.partner_name) || "Partner";
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [lifeTargetSubTab, setLifeTargetSubTab] = useState<string | null>(null);
  type MoneySection = "overview" | "expenses" | "bills" | "budget" | "emi" | "emergency";
  const [moneySection, setMoneySection] = useState<MoneySection>("overview");
  const qc = useQueryClient();
  const listTasksFn = useServerFn(listTasks);
  const createTaskFn = useServerFn(createTask);
  const toggleTaskFn = useServerFn(toggleTask);
  const deleteTaskFn2 = useServerFn(deleteTaskFn);
  const coupleId = me?.couple?.id;
  const { data: tasksData } = useQuery({
    queryKey: ["tasks", coupleId],
    queryFn: () => listTasksFn(),
    enabled: !!coupleId,
  });
  const tasks: Task[] = useMemo(() => {
    const rows = tasksData?.tasks ?? [];
    return rows.map((r: any): Task => ({
      id: r.id,
      title: r.title,
      details: r.details ?? "",
      priority: (r.priority as Priority) ?? "Medium",
      owner: r.owner_label ?? "Both",
      dueDate: r.due_date ? new Date(r.due_date).toISOString() : null,
      done: !!r.done,
      addedBy: r.created_by === auth.user?.id ? myName : partnerName,
    }));
  }, [tasksData, auth.user?.id, myName, partnerName]);

  // Realtime sync for tasks
  useEffect(() => {
    if (!coupleId) return;
    const channel = supabase
      .channel(`tasks:${coupleId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `couple_id=eq.${coupleId}` },
        () => qc.invalidateQueries({ queryKey: ["tasks", coupleId] }),
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [coupleId, qc]);
  const [dates, setDates] = useState(initialDates);
  const listWishesFn = useServerFn(listWishes);
  const createWishFn = useServerFn(createWish);
  const updateWishFn = useServerFn(updateWish);
  const deleteWishFn2 = useServerFn(deleteWishFn);
  const { data: wishesData } = useQuery({
    queryKey: ["wishes", coupleId],
    queryFn: () => listWishesFn(),
    enabled: !!coupleId,
  });
  const wishes: Wish[] = useMemo(() => {
    const rows = wishesData?.wishes ?? [];
    return rows.map((r: any): Wish => ({
      id: r.id,
      title: r.title,
      details: r.details ?? "",
      priority: (r.priority as Priority) ?? "Medium",
      dueDate: r.due_date ? new Date(r.due_date).toISOString() : null,
      isProduct: !!r.is_product,
      financesArranged: !!r.finances_arranged,
      price: Number(r.price ?? 0),
      saved: Number(r.saved ?? 0),
      done: !!r.done,
      addedBy: r.created_by === auth.user?.id ? myName : partnerName,
    }));
  }, [wishesData, auth.user?.id, myName, partnerName]);

  useEffect(() => {
    if (!coupleId) return;
    const ch = supabase.channel(`wishes:${coupleId}`).on(
      "postgres_changes",
      { event: "*", schema: "public", table: "wishlist_items", filter: `couple_id=eq.${coupleId}` },
      () => qc.invalidateQueries({ queryKey: ["wishes", coupleId] }),
    ).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [coupleId, qc]);
  const [notes, setNotes] = useState(initialNotes);

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      const da = daysUntil(a.dueDate); const db = daysUntil(b.dueDate);
      if (da === null && db === null) return 0;
      if (da === null) return 1;
      if (db === null) return -1;
      return da - db;
    });
  }, [tasks]);



  const updateOverview = (field: keyof typeof initialOverview, value: string) => {
    setOverview((current) => ({ ...current, [field]: value }));
  };

  const updateDate = (id: string, field: "day" | "month" | "title" | "location" | "note" | "dueInDays", value: string) => {
    setDates((current) => current.map((date) => (date.id === id ? { ...date, [field]: field === "dueInDays" ? Number(value) || 0 : value } : date)));
  };

  const updateNote = (id: string, field: "title" | "detail", value: string) => {
    setNotes((current) => current.map((note) => (note.id === id ? { ...note, [field]: value } : note)));
  };

  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [wishDialogOpen, setWishDialogOpen] = useState(false);
  const [reminderDialogOpen, setReminderDialogOpen] = useState(false);
  const [prefillDate, setPrefillDate] = useState<Date | null>(null);

  const listRemindersFn = useServerFn(listReminders);
  const createReminderFn = useServerFn(createReminder);
  const toggleReminderFn = useServerFn(toggleReminder);
  const deleteReminderFn2 = useServerFn(deleteReminderFn);
  const { data: remindersData } = useQuery({
    queryKey: ["reminders", coupleId],
    queryFn: () => listRemindersFn(),
    enabled: !!coupleId,
  });
  const reminders: Reminder[] = useMemo(() => {
    const rows = remindersData?.reminders ?? [];
    return rows.map((r: any): Reminder => ({
      id: r.id,
      title: r.title,
      dueDate: new Date(r.due_date).toISOString(),
      leadDays: r.lead_days ?? 1,
      done: !!r.done,
      addedBy: r.created_by === auth.user?.id ? myName : partnerName,
    }));
  }, [remindersData, auth.user?.id, myName, partnerName]);

  useEffect(() => {
    if (!coupleId) return;
    const ch = supabase.channel(`reminders:${coupleId}`).on(
      "postgres_changes",
      { event: "*", schema: "public", table: "reminders", filter: `couple_id=eq.${coupleId}` },
      () => qc.invalidateQueries({ queryKey: ["reminders", coupleId] }),
    ).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [coupleId, qc]);



  const addTask = async (t: NewTask) => {
    try {
      await createTaskFn({
        title: t.title,
        details: t.details || null,
        priority: t.priority,
        ownerLabel: t.owner,
        dueDate: t.dueDate,
      });
      qc.invalidateQueries({ queryKey: ["tasks", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to add task");
    }
  };
  const toggleTaskDone = async (id: string) => {
    const current = tasks.find((x) => x.id === id);
    if (!current) return;
    try {
      await toggleTaskFn({ id, done: !current.done });
      qc.invalidateQueries({ queryKey: ["tasks", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update task");
    }
  };
  const deleteTask = async (id: string) => {
    try {
      await deleteTaskFn2({ id });
      qc.invalidateQueries({ queryKey: ["tasks", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete task");
    }
  };
  const addDate = () => { setDates((current) => [...current, { id: `date-${Date.now()}`, day: "01", month: "Jan", title: "New date", location: "Set location", note: "Add details", dueInDays: 7 }]); };
  const deleteDate = (id: string) => setDates((current) => current.filter((date) => date.id !== id));
  const addWish = async (w: NewWish) => {
    try {
      await createWishFn({
        title: w.title,
        details: w.details || null,
        priority: w.priority,
        dueDate: w.dueDate,
        isProduct: w.isProduct,
        financesArranged: w.financesArranged,
        price: w.price,
        saved: w.saved,
      });
      qc.invalidateQueries({ queryKey: ["wishes", coupleId] });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to add wish"); }
  };
  const toggleWishDone = async (id: string) => {
    const current = wishes.find((x) => x.id === id); if (!current) return;
    try { await updateWishFn({ id, done: !current.done }); qc.invalidateQueries({ queryKey: ["wishes", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to update wish"); }
  };
  const deleteWish = async (id: string) => {
    try { await deleteWishFn2({ id }); qc.invalidateQueries({ queryKey: ["wishes", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to delete wish"); }
  };
  const updateWishSaved = async (id: string, value: string) => {
    const saved = Number(value) || 0;
    try { await updateWishFn({ id, saved }); qc.invalidateQueries({ queryKey: ["wishes", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to update wish"); }
  };
  const toggleWishFinances = async (id: string) => {
    const current = wishes.find((x) => x.id === id); if (!current) return;
    try { await updateWishFn({ id, financesArranged: !current.financesArranged }); qc.invalidateQueries({ queryKey: ["wishes", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to update wish"); }
  };
  const addReminder = async (r: NewReminder) => {
    try { await createReminderFn({ title: r.title, dueDate: r.dueDate, leadDays: r.leadDays }); qc.invalidateQueries({ queryKey: ["reminders", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to add reminder"); }
  };
  const toggleReminderDone = async (id: string) => {
    const current = reminders.find((x) => x.id === id); if (!current) return;
    try { await toggleReminderFn({ id, done: !current.done }); qc.invalidateQueries({ queryKey: ["reminders", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to update reminder"); }
  };
  const deleteReminder = async (id: string) => {
    try { await deleteReminderFn2({ id }); qc.invalidateQueries({ queryKey: ["reminders", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to delete reminder"); }
  };
  const addNote = () => { setNotes((current) => [...current, { id: `note-${Date.now()}`, title: "New note", detail: "Add conversation detail" }]); };
  const deleteNote = (id: string) => setNotes((current) => current.filter((note) => note.id !== id));

  // ---------- MONEY: backend-backed ----------
  const listExpensesFn = useServerFn(listExpenses);
  const createExpenseFn = useServerFn(createExpense);
  const updateExpenseSrv = useServerFn(updateExpenseFn);
  const deleteExpenseSrv = useServerFn(deleteExpenseFn);
  const listBillsFn = useServerFn(listBills);
  const createBillFn = useServerFn(createBill);
  const updateBillSrv = useServerFn(updateBillFn);
  const deleteBillSrv = useServerFn(deleteBillFn);
  const listBudgetsFn = useServerFn(listBudgets);
  const createBudgetFn = useServerFn(createBudget);
  const updateBudgetSrv = useServerFn(updateBudgetFn);
  const deleteBudgetSrv = useServerFn(deleteBudgetFn);

  const listEmisFn = useServerFn(listEmis);
  const createEmiFn = useServerFn(createEmi);
  const updateEmiSrv = useServerFn(updateEmiFn);
  const deleteEmiSrv = useServerFn(deleteEmiFn);
  const listSettlementsFn = useServerFn(listSettlements);
  const createSettlementFn = useServerFn(createSettlement);
  const updateSettlementSrv = useServerFn(updateSettlementFn);
  const deleteSettlementSrv = useServerFn(deleteSettlementFn);
  const listEmergencyAccountsFn = useServerFn(listEmergencyAccounts);
  const createEmergencyAccountFn = useServerFn(createEmergencyAccount);
  const updateEmergencyAccountSrv = useServerFn(updateEmergencyAccountFn);
  const deleteEmergencyAccountSrv = useServerFn(deleteEmergencyAccountFn);
  const getEmergencyStatementFn = useServerFn(getEmergencyStatement);

  const { data: expensesData } = useQuery({ queryKey: ["expenses", coupleId], queryFn: () => listExpensesFn(), enabled: !!coupleId });
  const { data: billsData } = useQuery({ queryKey: ["bills", coupleId], queryFn: () => listBillsFn(), enabled: !!coupleId });
  const { data: budgetsData } = useQuery({ queryKey: ["budgets", coupleId], queryFn: () => listBudgetsFn(), enabled: !!coupleId });

  const { data: emisData } = useQuery({ queryKey: ["emis", coupleId], queryFn: () => listEmisFn(), enabled: !!coupleId });
  const { data: settlementsData } = useQuery({ queryKey: ["settlements", coupleId], queryFn: () => listSettlementsFn(), enabled: !!coupleId });
  const { data: emergencyAccountsData } = useQuery({ queryKey: ["emergency-accounts", coupleId], queryFn: () => listEmergencyAccountsFn(), enabled: !!coupleId });

  const expenses = useMemo(() => (expensesData?.expenses ?? []).map((r: any) => ({
    id: r.id, itemName: r.item_name ?? "", category: r.category ?? "", amount: Number(r.amount) || 0,
    paidBy: r.paid_by_label ?? "Both", note: r.notes ?? "", spentOn: r.spent_on as string,
    isIncome: !!r.is_income, subcategory: r.subcategory ?? null as string | null,
  })), [expensesData]);
  const listCategoriesFn = useServerFn(listCategories);
  const { data: categoriesData } = useQuery({ queryKey: ["categories", coupleId], queryFn: () => listCategoriesFn(), enabled: !!coupleId });
  const categoryNames = useMemo(() => (categoriesData?.categories ?? []).map((c: any) => c.name as string), [categoriesData]);
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [expenseEditData, setExpenseEditData] = useState<NewExpense | null>(null);
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [statementDialogOpen, setStatementDialogOpen] = useState(false);  const [statementAccount, setStatementAccount] = useState<EmergencyAccount | null>(null);

  const { data: statementData } = useQuery({
    queryKey: ["emergency-statement", statementAccount?.id],
    queryFn: () => getEmergencyStatementFn({ accountId: statementAccount!.id }),
    enabled: !!statementAccount,
  });
  const statementTransactions = useMemo(() => (statementData?.transactions ?? []), [statementData]);

  const onViewStatement = (acc: EmergencyAccount) => {
    setStatementAccount(acc);
    setStatementDialogOpen(true);
  };

  const [billDialogOpen, setBillDialogOpen] = useState(false);
  const [settleDialogOpen, setSettleDialogOpen] = useState(false);
  const [emiDialogOpen, setEmiDialogOpen] = useState(false);
  const [budgetEditDialogOpen, setBudgetEditDialogOpen] = useState(false);
  const [budgetEditItem, setBudgetEditItem] = useState<BudgetEditData | null>(null);
  const [billEditData, setBillEditData] = useState<BillEditData | null>(null);
  const [settlementEditData, setSettlementEditData] = useState<SettlementEditData | null>(null);
  const [emiEditData, setEmiEditData] = useState<EmiEditData | null>(null);
  const [expensesView, setExpensesView] = useState<"month" | "year">("month");
  const bills = useMemo(() => (billsData?.bills ?? []).map((r: any) => ({
    id: r.id, title: r.title ?? "", amount: Number(r.amount) || 0,
    sarahShare: Math.round((Number(r.share_a) || 0) * 100),
    adamShare: Math.round((Number(r.share_b) || 0) * 100),
    dueDay: r.due_day != null ? String(r.due_day) : "1",
    paidBy: r.paid_by_label ?? "Both",
    createdAt: r.created_at as string,
    notes: r.notes ?? "",
  })), [billsData]);
  const budgets = useMemo(() => (budgetsData?.budgets ?? []).map((r: any) => ({
    id: r.id, category: r.category ?? "", planned: Number(r.planned) || 0, spent: Number(r.spent) || 0, period: r.period ?? "monthly", subcategory: r.subcategory ?? null,
  })), [budgetsData]);

  const settlements = useMemo(() => (settlementsData?.settlements ?? []).map((r: any) => ({
    id: r.id, fromLabel: r.from_label, toLabel: r.to_label,
    amount: Number(r.amount) || 0, settledOn: r.settled_on as string, note: r.note ?? "",
  })), [settlementsData]);
  const emis = useMemo(() => (emisData?.emis ?? []).map((r: any) => ({
    id: r.id, title: r.title ?? "", monthly: Number(r.monthly) || 0,
    remaining: Number(r.remaining_months) || 0,
    totalMonths: Math.max(Number(r.total_months) || 0, Number(r.remaining_months) || 0),
    nextDue: r.next_due ?? "",
    owner: r.owner_label ?? "Both",
    frequency: r.frequency ?? "monthly",
  })), [emisData]);

  useEffect(() => {
    if (!coupleId) return;
    const tables: { table: string; key: string }[] = [
      { table: "expenses", key: "expenses" },
      { table: "bills", key: "bills" },
      { table: "budgets", key: "budgets" },

      { table: "emis", key: "emis" },
    ];
    const channels = tables.map((t) =>
      supabase.channel(`${t.table}:${coupleId}`).on(
        "postgres_changes",
        { event: "*", schema: "public", table: t.table, filter: `couple_id=eq.${coupleId}` },
        () => qc.invalidateQueries({ queryKey: [t.key, coupleId] }),
      ).subscribe(),
    );
    return () => { channels.forEach((ch) => supabase.removeChannel(ch)); };
  }, [coupleId, qc]);

  const onErr = (e: unknown, msg: string) => toast.error(e instanceof Error ? e.message : msg);

  const updateExpense = async (id: string, field: "category" | "amount" | "paidBy" | "note", value: string) => {
    const patch: any = { id };
    if (field === "amount") patch.amount = Number(value) || 0;
    else if (field === "category") patch.category = value;
    else if (field === "paidBy") patch.paidByLabel = value;
    else patch.notes = value;
    try { await updateExpenseSrv(patch); qc.invalidateQueries({ queryKey: ["expenses", coupleId] }); }
    catch (e) { onErr(e, "Failed to update expense"); }
  };
  const addExpense = async (e: NewExpense) => {
    try {
      if (e.id) {
        await updateExpenseSrv({ id: e.id, itemName: e.itemName, category: e.category, subcategory: e.subcategory || undefined, amount: e.amount, paidByLabel: e.paidBy, notes: e.notes || undefined, isIncome: e.isIncome });
        toast.success("Expense updated");
      } else {
        await createExpenseFn({ itemName: e.itemName, category: e.category, subcategory: e.subcategory || undefined, amount: e.amount, paidByLabel: e.paidBy, notes: e.notes || undefined, spentOn: e.spentOn, isIncome: e.isIncome });
        toast.success("Expense added");
      }
      qc.invalidateQueries({ queryKey: ["expenses", coupleId] });
      setExpenseEditData(null);
    } catch (err) { onErr(err, "Failed to save expense"); }
  };
  const deleteExpense = async (id: string) => {
    try { await deleteExpenseSrv({ id }); qc.invalidateQueries({ queryKey: ["expenses", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete expense"); }
  };

  const updateBill = async (id: string, field: "title" | "amount" | "sarahShare" | "adamShare" | "dueDay", value: string) => {
    const patch: any = { id };
    if (field === "title") patch.title = value;
    else if (field === "amount") patch.amount = Number(value) || 0;
    else if (field === "sarahShare") patch.shareA = Math.max(0, Math.min(100, Number(value) || 0));
    else if (field === "adamShare") patch.shareB = Math.max(0, Math.min(100, Number(value) || 0));
    else {
      const n = parseInt(String(value).replace(/\D/g, ""), 10);
      patch.dueDay = Number.isFinite(n) ? Math.max(1, Math.min(31, n)) : 1;
    }
    try { await updateBillSrv(patch); qc.invalidateQueries({ queryKey: ["bills", coupleId] }); }
    catch (e) { onErr(e, "Failed to update bill"); }
  };
  const addBill = async (b: NewBill & { id?: string }) => {
    try {
      if (b.id) {
        await updateBillSrv({ id: b.id, title: b.title, amount: b.amount, shareA: b.shareA, shareB: b.shareB, paidByLabel: b.paidBy, notes: b.notes || undefined });
        toast.success("Bill updated");
      } else {
        await createBillFn({ title: b.title, amount: b.amount, shareA: b.shareA, shareB: b.shareB, paidByLabel: b.paidBy, notes: b.notes || undefined });
        toast.success("Bill added");
      }
      qc.invalidateQueries({ queryKey: ["bills", coupleId] });
      setBillEditData(null);
    } catch (e) { onErr(e, "Failed to save bill"); }
  };
  const addSettlement = async (s: NewSettlement & { id?: string }) => {
    try {
      if (s.id) {
        await updateSettlementSrv({ id: s.id, fromLabel: s.fromLabel, toLabel: s.toLabel, amount: s.amount, settledOn: s.settledOn, note: s.note || undefined });
        toast.success("Settlement updated");
      } else {
        await createSettlementFn({ fromLabel: s.fromLabel, toLabel: s.toLabel, amount: s.amount, settledOn: s.settledOn, note: s.note || undefined });
        toast.success("Settlement recorded");
      }
      qc.invalidateQueries({ queryKey: ["settlements", coupleId] });
      setSettlementEditData(null);
    } catch (e) { onErr(e, "Failed to save settlement"); }
  };
  const deleteSettlement = async (id: string) => {
    try { await deleteSettlementSrv({ id }); qc.invalidateQueries({ queryKey: ["settlements", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete settlement"); }
  };
  const deleteBill = async (id: string) => {
    try { await deleteBillSrv({ id }); qc.invalidateQueries({ queryKey: ["bills", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete bill"); }
  };

  const [budgetView, setBudgetView] = useState<"month" | "year">("month");
  const [categoriesDialogOpen, setCategoriesDialogOpen] = useState(false);
  const [openBudgetCat, setOpenBudgetCat] = useState<string | null>(null);
  const addBudget = async (category?: string, period?: "monthly" | "yearly") => {
    try { await createBudgetFn({ category: category || undefined, period: period ?? (budgetView === "year" ? "yearly" : "monthly") }); qc.invalidateQueries({ queryKey: ["budgets", coupleId] }); }
    catch (e) { onErr(e, "Failed to add budget"); }
  };
  const deleteBudget = async (id: string) => {
    try { await deleteBudgetSrv({ id }); qc.invalidateQueries({ queryKey: ["budgets", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete budget"); }
  };
  
  const saveBudgetItem = async (data: { id: string; category?: string; subcategory?: string; planned?: number; period?: string }) => {
    try { await updateBudgetSrv({ ...data, period: data.period as "monthly" | "yearly" | undefined }); qc.invalidateQueries({ queryKey: ["budgets", coupleId] }); toast.success("Budget updated"); }
    catch (e) { onErr(e, "Failed to update budget"); }
  };



  const addEmi = async (e: NewEmi & { id?: string }) => {
    try {
      if (e.id) {
        await updateEmiSrv({ id: e.id, title: e.title, monthly: e.monthly, remainingMonths: e.remainingMonths, nextDue: e.nextDue, ownerLabel: e.ownerLabel, frequency: e.frequency });
        toast.success("EMI updated");
      } else {
        await createEmiFn({ title: e.title, monthly: e.monthly, remainingMonths: e.remainingMonths, nextDue: e.nextDue, ownerLabel: e.ownerLabel, frequency: e.frequency });
        toast.success("EMI added");
      }
      qc.invalidateQueries({ queryKey: ["emis", coupleId] });
      setEmiEditData(null);
    } catch (err) { onErr(err, "Failed to save EMI"); }
  };
  const payEmiThisTerm = async (id: string) => {
    const emi = emis.find((x) => x.id === id); if (!emi) return;
    const next = emi.nextDue ? new Date(emi.nextDue) : new Date();
    next.setMonth(next.getMonth() + 1);
    const remaining = Math.max(0, emi.remaining - 1);
    try {
      await createExpenseFn({ itemName: emi.title + " EMI", category: "Loans", amount: emi.monthly, paidByLabel: emi.owner, spentOn: toLocalDate(new Date()), isIncome: false });
      await updateEmiSrv({ id, remainingMonths: remaining, nextDue: toLocalDate(next) });
      qc.invalidateQueries({ queryKey: ["emis", coupleId] });
      qc.invalidateQueries({ queryKey: ["expenses", coupleId] });
      toast.success("Marked paid for this term");
    } catch (e) { onErr(e, "Failed to update EMI"); }
  };
  const revertEmiPayment = async (id: string) => {
    const emi = emis.find((x) => x.id === id); if (!emi) return;
    const next = emi.nextDue ? new Date(emi.nextDue) : new Date();
    next.setMonth(next.getMonth() - 1);
    const remaining = emi.remaining + 1;
    try {
      await updateEmiSrv({ id, remainingMonths: remaining, nextDue: toLocalDate(next) });
      qc.invalidateQueries({ queryKey: ["emis", coupleId] });
      toast.success("Payment reverted");
    } catch (e) { onErr(e, "Failed to revert payment"); }
  };
  const deleteEmi = async (id: string) => {
    try { await deleteEmiSrv({ id }); qc.invalidateQueries({ queryKey: ["emis", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete EMI"); }
  };

  // Emergency accounts
  const emergencyAccounts: EmergencyAccount[] = useMemo(() => (emergencyAccountsData?.accounts ?? []), [emergencyAccountsData]);

  const addEmergencyAccount = async (a: {
    ownerLabel: string;
    bankName: string;
    accountId?: string;
    goalName?: string;
    goalAmount?: number;
    currentBalance?: number;
    details?: string;
  }) => {
    try {
      await createEmergencyAccountFn(a);
      qc.invalidateQueries({ queryKey: ["emergency-accounts", coupleId] });
      toast.success("Emergency account added");
    } catch (e) { onErr(e, "Failed to add account"); }
  };

  const updateEmergencyAccount = async (a: {
    id: string;
    ownerLabel?: string;
    bankName?: string;
    accountId?: string;
    goalName?: string;
    goalAmount?: number;
    currentBalance?: number;
    details?: string;
  }) => {
    try {
      await updateEmergencyAccountSrv(a);
      qc.invalidateQueries({ queryKey: ["emergency-accounts", coupleId] });
      toast.success("Account updated");
    } catch (e) { onErr(e, "Failed to update account"); }
  };

  const deleteEmergencyAccount = async (id: string) => {
    try { await deleteEmergencyAccountSrv({ id }); qc.invalidateQueries({ queryKey: ["emergency-accounts", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete account"); }
  };

  const addFundsToEmergency = async (accountId: string, amount: number, note?: string) => {
    const acc = emergencyAccounts.find((a) => a.id === accountId);
    if (!acc) return;
    const newBalance = acc.current_balance + amount;
    try {
      await updateEmergencyAccountSrv({ id: accountId, currentBalance: newBalance, details: note || undefined });
      qc.invalidateQueries({ queryKey: ["emergency-accounts", coupleId] });
      toast.success(`${cur}${amount} added to ${acc.bank_name}`);
    } catch (e) { onErr(e, "Failed to add funds"); }
  };

  const takeFundsFromEmergency = async (accountId: string, amount: number, note?: string) => {
    const acc = emergencyAccounts.find((a) => a.id === accountId);
    if (!acc) return;
    const newBalance = Math.max(0, acc.current_balance - amount);
    try {
      await updateEmergencyAccountSrv({ id: accountId, currentBalance: newBalance, details: note || undefined });
      qc.invalidateQueries({ queryKey: ["emergency-accounts", coupleId] });
      toast.success(`${cur}${amount} taken from ${acc.bank_name}`);
    } catch (e) { onErr(e, "Failed to take funds"); }
  };

  const transferFunds = async (data: {
    mode: "toEmergency" | "fromEmergency";
    amount: number;
    emergencyAccountId: string;
    note?: string;
  }) => {
    const acc = emergencyAccounts.find((a) => a.id === data.emergencyAccountId);
    if (!acc) return;
    try {
      if (data.mode === "toEmergency") {
        // Expense → Emergency: create expense + add to account
        await createExpenseFn({
          itemName: `Transfer to ${acc.bank_name}`,
          category: "Transfer",
          amount: data.amount,
          paidByLabel: myName,
          notes: data.note,
          spentOn: toLocalDate(new Date()),
          isIncome: false,
          emergencyAccountId: data.emergencyAccountId,
        });
        await updateEmergencyAccountSrv({
          id: data.emergencyAccountId,
          currentBalance: acc.current_balance + data.amount,
        });
        toast.success(`${cur}${data.amount} transferred to ${acc.bank_name}`);
      } else {
        // Emergency → Expense: create income + deduct from account
        await createExpenseFn({
          itemName: `Withdrawal from ${acc.bank_name}`,
          category: "Transfer",
          amount: data.amount,
          paidByLabel: myName,
          notes: data.note,
          spentOn: toLocalDate(new Date()),
          isIncome: true,
          emergencyAccountId: data.emergencyAccountId,
        });
        await updateEmergencyAccountSrv({
          id: data.emergencyAccountId,
          currentBalance: Math.max(0, acc.current_balance - data.amount),
        });
        toast.success(`${cur}${data.amount} withdrawn from ${acc.bank_name}`);
      }
      qc.invalidateQueries({ queryKey: ["expenses", coupleId] });
      qc.invalidateQueries({ queryKey: ["emergency-accounts", coupleId] });
    } catch (e) { onErr(e, "Failed to transfer funds"); }
  };

  // Realtime sync for emergency accounts
  useEffect(() => {
    if (!coupleId) return;
    const ch = supabase.channel(`emergency-accounts:${coupleId}`).on(
      "postgres_changes",
      { event: "*", schema: "public", table: "emergency_accounts", filter: `couple_id=eq.${coupleId}` },
      () => qc.invalidateQueries({ queryKey: ["emergency-accounts", coupleId] }),
    ).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [coupleId, qc]);

  const { data: importantDatesData } = useQuery({
    queryKey: ["important-dates", coupleId],
    queryFn: () => listImportantDates(),
    enabled: !!coupleId,
  });
  const importantDates: ImportantDate[] = useMemo(() => (importantDatesData?.dates ?? []), [importantDatesData]);

  // Virtual dates computed from couple/partner profile (not stored as rows)
  const virtualDates = useMemo(() => {
    const vd: { id: string; title: string; date: string; category: string }[] = [];
    if (me?.couple?.relation_started_on) {
      vd.push({
        id: "__anniversary__",
        title: "Together since",
        date: me.couple.relation_started_on,
        category: "Relationship",
      });
    }
    if (me?.profile?.dob) {
      vd.push({
        id: "__my_birthday__",
        title: `${myName}'s Birthday`,
        date: me.profile.dob,
        category: "Birthday",
      });
    }
    const pdb = (me?.partner as any)?.dob;
    if (pdb) {
      vd.push({
        id: "__partner_birthday__",
        title: `${partnerName}'s Birthday`,
        date: pdb,
        category: "Birthday",
      });
    }
    return vd;
  }, [me?.couple?.relation_started_on, me?.profile?.dob, (me?.partner as any)?.dob, myName, partnerName]);

  // Partner availability (last_seen)
  const getCoupleSeenFn = useServerFn(getCoupleSeen);
  const { data: seenData } = useQuery({
    queryKey: ["chat-seen", coupleId],
    queryFn: () => getCoupleSeenFn(),
    enabled: !!coupleId,
    refetchInterval: 30000,
  });
  const partnerSeenAt = useMemo(() => {
    const row = (seenData?.members ?? []).find((m: any) => m.user_id !== auth.user?.id);
    return row?.last_seen_at ?? null;
  }, [seenData, auth.user?.id]);
  const partnerIsOnline = partnerSeenAt && (Date.now() - new Date(partnerSeenAt).getTime()) < 120000;
  const partnerStatusLabel = (me?.partner as any)?.chat_status ?? null;
  const partnerSeenLabel = useMemo(() => {
    if (partnerIsOnline) return null;
    if (!partnerSeenAt) return null;
    const diff = Math.max(0, Date.now() - new Date(partnerSeenAt).getTime());
    const m = Math.floor(diff / 60000);
    if (m < 1) return "just now";
    if (m === 1) return "1 min ago";
    if (m < 60) return `${m} min ago`;
    const h = Math.floor(m / 60);
    if (h === 1) return "1 hr ago";
    if (h < 24) return `${h} hrs ago`;
    return new Date(partnerSeenAt).toLocaleDateString();
  }, [partnerSeenAt, partnerIsOnline]);


  const netBreakdown = useMemo(() => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();
    const monthlyIncome = expenses
      .filter((e: any) => e.isIncome && e.spentOn)
      .filter((e: any) => { const d = new Date(e.spentOn); return d.getFullYear() === curYear && d.getMonth() === curMonth; })
      .reduce((s: number, e: any) => s + e.amount, 0);
    const monthlyExpense = expenses
      .filter((e: any) => !e.isIncome && e.spentOn)
      .filter((e: any) => { const d = new Date(e.spentOn); return d.getFullYear() === curYear && d.getMonth() === curMonth; })
      .reduce((s: number, e: any) => s + e.amount, 0);
    const billsTotal = bills.reduce((s: number, b: any) => s + b.amount, 0);
    const emisTotal = emis.reduce((s: number, e: any) => s + e.monthly, 0);
    return { monthlyIncome, monthlyExpense, billsTotal, emisTotal, net: monthlyIncome - monthlyExpense - billsTotal - emisTotal };
  }, [expenses, bills, emis]);

  const moneyNavRef = useRef<HTMLDivElement>(null);

  // Auto-scroll nav so the active money tab is always visible
  useEffect(() => {
    if (!moneyNavRef.current) return;
    const btn = moneyNavRef.current.querySelector(`[data-tab-id="${moneySection}"]`) as HTMLElement | null;
    if (btn) {
      btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [moneySection]);

  const moneySwipe = useSwipeSubTabs({
    tabs: ["overview", "expenses", "bills", "budget", "emi", "emergency"] as const,
    activeTab: moneySection,
    onTabChange: (t) => setMoneySection(t as MoneySection),
  });


  return (
    <main className="flex h-screen flex-col overflow-hidden bg-background text-foreground console-grid pb-0">
      <section className={`mx-auto flex w-full max-w-7xl min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 py-5 pb-[max(5rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:py-8 md:pb-5 ${activeTab === "chat" ? "pb-[max(4rem,env(safe-area-inset-bottom))] md:pb-5" : ""}`}>
        <header className="sticky top-0 z-20 -mx-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 rise-in flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-4xl font-light tracking-normal text-foreground sm:text-5xl lg:text-6xl font-['Dancing_Script']">
                {hasPartnerName ? (
                  <>
                    {myName} <img src="/logo.png" alt="" className="inline-block h-8 w-8 object-contain -translate-y-1 sm:h-10 sm:w-10 lg:h-12 lg:w-12" /> {partnerName}
                    {coupleId && (
                      <span className="ml-3 inline-flex items-center gap-1.5 align-middle text-xs font-sans">
                        {partnerIsOnline ? (
                          <>
                            <span className="relative flex h-2 w-2">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                            </span>
                            <span className="text-emerald-500 font-semibold uppercase tracking-wider">Online</span>
                          </>
                        ) : partnerSeenLabel ? (
                          <>
                            <span className="h-2 w-2 rounded-full bg-muted-foreground/50" />
                            <span className="text-muted-foreground">{partnerSeenLabel}</span>
                          </>
                        ) : partnerStatusLabel ? (
                          <>
                            <span className="h-2 w-2 rounded-full bg-ambient/60" />
                            <span className="text-ambient font-semibold uppercase tracking-wider">{partnerStatusLabel}</span>
                          </>
                        ) : null}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    {myName}{" "}
                    <Link
                      to="/settings"
                      className="text-base font-medium text-ambient underline-offset-4 hover:underline sm:text-lg"
                    >
                      Link your partner to unlock full name
                    </Link>
                  </>
                )}
              </h1>


            </div>
          </div>
        </header>


        <nav className="rise-in sticky top-16 z-20 hidden rounded-2xl border border-border bg-console/85 p-2 shadow-console backdrop-blur md:block" aria-label="Dashboard navigation" style={{ animationDelay: "40ms" }}>
          <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tabs.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-pressed={active}
                  className={`relative shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition-colors focus:outline-none focus:ring-2 focus:ring-ring sm:px-4 ${
                    active
                      ? "border-ambient/50 bg-ambient-dim text-ambient shadow-glow"
                      : "border-transparent text-muted-foreground hover:border-ambient/35 hover:bg-ambient-dim hover:text-ambient"
                  }`}
                >
                  {item.label}
                </button>
              );

            })}
          </div>
        </nav>

        <div className={`flex flex-col gap-4 ${activeTab === "chat" || activeTab === "money" || activeTab === "life" ? "flex-1 min-h-0" : ""}`}>

          {activeTab === "home" && (
            <HomePanel
              myName={myName}
              partnerName={partnerName}
              coupleId={coupleId}
              myId={auth.user?.id}
              streak={(() => {
                const startDate = me?.couple?.relation_started_on ?? me?.couple?.created_at;
                if (!startDate) return 1;
                const d = new Date(startDate);
                const now = new Date();
                return Math.max(1, Math.round((now.getTime() - d.getTime()) / 86400000));
              })()}
              virtualDates={(() => {
                const vd: { id: string; title: string; date: string; category: string }[] = [];
                if (me?.couple?.relation_started_on) {
                  vd.push({
                    id: "__anniversary__",
                    title: "Together since",
                    date: me.couple.relation_started_on,
                    category: "Relationship",
                  });
                }
                if (me?.profile?.dob) {
                  vd.push({
                    id: "__my_birthday__",
                    title: `${myName}'s Birthday`,
                    date: me.profile.dob,
                    category: "Birthday",
                  });
                }
                const pdb = (me?.partner as any)?.dob;
                if (pdb) {
                  vd.push({
                    id: "__partner_birthday__",
                    title: `${partnerName}'s Birthday`,
                    date: pdb,
                    category: "Birthday",
                  });
                }
                return vd;
              })()}
              onOpenAddTask={() => setTaskDialogOpen(true)}
              onOpenAddReminder={() => setReminderDialogOpen(true)}
              onOpenAddWish={() => setWishDialogOpen(true)}
              onOpenAddExpense={() => setExpenseDialogOpen(true)}
              onNavigate={(tab, subTab) => { setActiveTab(tab as TabId); if (subTab) setLifeTargetSubTab(subTab); }}
            />
          )}

          {activeTab === "chat" && (
            <ChatPanel
              myId={auth.user?.id}
              myName={myName}
              partnerName={partnerName}
              coupleId={me?.couple?.id}
              active={me?.couple?.status === "active"}
              myStatus={me?.profile?.chat_status ?? null}
              partnerStatus={(me?.partner as any)?.chat_status ?? null}
            />
          )}

          {activeTab === "life" && (
            <LifePanel
              targetSubTab={lifeTargetSubTab}
              onClearTargetSubTab={() => setLifeTargetSubTab(null)}
              myName={myName}
              partnerName={partnerName}
              coupleId={coupleId}
              myId={auth.user?.id}
              partnerId={me?.partner?.id}
              cur={cur}
              tasks={tasks}
              wishes={wishes}
              reminders={reminders}
              emis={emis}
              bills={bills}
              importantDates={importantDates}
              virtualDates={(() => {
                const vd: { id: string; title: string; date: string; category: string }[] = [];
                if (me?.couple?.relation_started_on) {
                  vd.push({
                    id: "__anniversary__",
                    title: "Together since",
                    date: me.couple.relation_started_on,
                    category: "Relationship",
                  });
                }
                if (me?.profile?.dob) {
                  vd.push({
                    id: "__my_birthday__",
                    title: `${myName}'s Birthday`,
                    date: me.profile.dob,
                    category: "Birthday",
                  });
                }
                const pdb = (me?.partner as any)?.dob;
                if (pdb) {
                  vd.push({
                    id: "__partner_birthday__",
                    title: `${partnerName}'s Birthday`,
                    date: pdb,
                    category: "Birthday",
                  });
                }
                return vd;
              })()}
              onToggleTask={toggleTaskDone}
              onDeleteTask={deleteTask}
              onToggleReminder={toggleReminderDone}
              onDeleteReminder={deleteReminder}
              onToggleWish={toggleWishDone}
              onDeleteWish={deleteWish}
              onToggleWishFinances={toggleWishFinances}
              onUpdateWishSaved={updateWishSaved}
              onOpenAddTask={() => { setPrefillDate(null); setTaskDialogOpen(true); }}
              onOpenAddReminder={() => { setPrefillDate(null); setReminderDialogOpen(true); }}
              onOpenAddWish={() => setWishDialogOpen(true)}
              onOpenAddTaskWithDate={(date) => { setPrefillDate(date); setTaskDialogOpen(true); }}
              onOpenAddReminderWithDate={(date) => { setPrefillDate(date); setReminderDialogOpen(true); }}
            />
          )}

          {activeTab === "profile" && (
            <ProfilePanel />
          )}

          {activeTab === "money" && (
            <div id="money" className="rise-in flex flex-1 flex-col min-h-0 overflow-y-auto gap-4 touch-pan-y" style={{ animationDelay: "200ms" }} {...moneySwipe.handlers}>
              {/* Floating nav like LifePanel */}
              <nav className="shrink-0 sticky top-0 z-10 rounded-2xl border border-border bg-console/85 p-1.5 shadow-console backdrop-blur">
                <div ref={moneyNavRef} className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {([
                    { id: "overview", label: "Overview" },
                    { id: "expenses", label: "Expenses" },
                    { id: "bills", label: "Split" },
                    { id: "budget", label: "Budget" },

                    { id: "emi", label: "EMIs" },
                    { id: "emergency", label: "Emergency" },
                  ] as { id: MoneySection; label: string }[]).map((s) => {
                    const active = moneySection === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setMoneySection(s.id)}
                        data-tab-id={s.id}
                        className={`relative shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] transition-colors focus:outline-none focus:ring-2 focus:ring-ring sm:px-4 ${
                          active
                            ? "border-ambient/50 bg-ambient-dim text-ambient shadow-glow"
                            : "border-transparent text-muted-foreground hover:border-ambient/35 hover:bg-ambient-dim hover:text-ambient"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </nav>

              {/* Content card */}
              <div className="rounded-2xl bg-console p-1 shadow-console">
                <div
                  key={`money-content-${moneySwipe.animKey}`}
                  className={`h-full rounded-xl border border-border bg-panel p-4 sm:p-6 ${moneySwipe.animClass}`}
                  style={moneySwipe.isDragging ? { transform: `translateX(${moneySwipe.translateX}px)`, transition: "none" } : { transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)" }}
                  onAnimationEnd={moneySwipe.clearAnim}
                >
              {moneySection === "overview" && (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                  <MoneyStat label="Net" value={`${cur}${netBreakdown.net.toFixed(0)}`} hint={`Income ${cur}${netBreakdown.monthlyIncome.toFixed(0)} · Out ${cur}${(netBreakdown.monthlyExpense + netBreakdown.billsTotal + netBreakdown.emisTotal).toFixed(0)}`} onClick={() => setMoneySection("expenses")} />
                  <MoneyStat
                    label="Budget used"
                    value={`${(() => {
                      const totalPlanned = budgets.reduce((s, b) => {
                        const multiplier = b.period === "yearly" ? 1 / 12 : 1;
                        return s + b.planned * multiplier;
                      }, 0);
                      const totalSpent = expenses
                        .filter((e: any) => !e.isIncome && e.spentOn)
                        .reduce((s: number, e: any) => {
                          const d = new Date(e.spentOn);
                          const isCurrent = d.getFullYear() === new Date().getFullYear() && d.getMonth() === new Date().getMonth();
                          return s + (isCurrent ? e.amount : 0);
                        }, 0);
                      return totalPlanned > 0 ? Math.round((totalSpent / totalPlanned) * 100) : 0;
                    })()}%`}
                    hint={`${budgets.length} budgets set`}
                    onClick={() => setMoneySection("budget")}
                  />

                  <MoneyStat
                    label="EMI tracker"
                    value={emis.length > 0
                      ? `${emis.filter(e => e.remaining <= 0).length}/${emis.length} done`
                      : "0/0"}
                    hint={emis.length > 0
                      ? emis.map(e => `${e.totalMonths - e.remaining}/${e.totalMonths}`).join(" · ")
                      : "No loans"}
                    onClick={() => setMoneySection("emi")}
                  />
                  {(() => {
                    let b = 0;
                    for (const item of bills) {
                      const aS = (item.amount * item.sarahShare) / 100;
                      const bS = (item.amount * item.adamShare) / 100;
                      if (item.paidBy === myName) b += bS;
                      else if (item.paidBy === partnerName) b -= aS;
                    }
                    for (const s of settlements) {
                      if (s.fromLabel === partnerName && s.toLabel === myName) b -= s.amount;
                      else if (s.fromLabel === myName && s.toLabel === partnerName) b += s.amount;
                    }
                    const abs = Math.abs(b);
                    const settled = abs < 0.01;
                    const pos = b > 0;
                    return (
                      <button
                        type="button"
                        onClick={() => setMoneySection("bills")}
                        className="rounded-xl border border-border bg-background/40 p-3 text-left transition-colors hover:border-ambient/45 hover:bg-ambient-dim cursor-pointer"
                      >
                        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Split</p>
                        {settled ? (
                          <p className="mt-1 text-xl font-light tabular-nums text-muted-foreground">All settled</p>
                        ) : pos ? (
                          <>
                            <p className="mt-1 text-xl font-light tabular-nums text-emerald-500">{cur}{abs.toFixed(0)}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{partnerName} owes {myName}</p>
                          </>
                        ) : (
                          <>
                            <p className="mt-1 text-xl font-light tabular-nums text-destructive">{cur}{abs.toFixed(0)}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{myName} owes {partnerName}</p>
                          </>
                        )}
                      </button>
                    );
                  })()}
                </div>
              )}

              {moneySection === "expenses" && (
                <ExpensesView
                  expenses={expenses}
                  budgets={budgets}
                  view={expensesView}
                  setView={setExpensesView}
                  cur={cur}
                  onAdd={() => setExpenseDialogOpen(true)}
                  onEditExpense={(e) => { setExpenseEditData({ id: e.id, itemName: e.itemName, amount: e.amount, category: e.category, paidBy: e.paidBy, notes: e.note, spentOn: e.spentOn, isIncome: e.isIncome, subcategory: e.subcategory ?? undefined }); setExpenseDialogOpen(true); }}
                  onTransfer={emergencyAccounts.length > 0 ? () => setTransferDialogOpen(true) : undefined}
                />
              )}

              {moneySection === "bills" && (() => {
                // Compute who owes whom: each bill contributes (amount * shareB/100) owed by partner to whoever paid.
                // Simplified: treat "paidBy" as either myName, partnerName, or "Both" (split as-paid → no debt).
                let balance = 0; // positive => partnerName owes myName, negative => reverse
                for (const b of bills) {
                  const aShare = (b.amount * b.sarahShare) / 100; // myName's share
                  const bShare = (b.amount * b.adamShare) / 100; // partnerName's share
                  if (b.paidBy === myName) balance += bShare;
                  else if (b.paidBy === partnerName) balance -= aShare;
                  // "Both" → no debt
                }
                for (const s of settlements) {
                  if (s.fromLabel === partnerName && s.toLabel === myName) balance -= s.amount;
                  else if (s.fromLabel === myName && s.toLabel === partnerName) balance += s.amount;
                }
                const abs = Math.abs(balance);
                const settled = abs < 0.01;
                const combinedActivity = [
                  ...bills.map(b => ({ kind: "bill" as const, ...b, sortDate: b.createdAt ? new Date(b.createdAt).getTime() : 0 })),
                  ...settlements.map(s => ({ kind: "settlement" as const, ...s, sortDate: s.settledOn ? new Date(s.settledOn).getTime() : 0 })),
                ].sort((a, b) => b.sortDate - a.sortDate);
                return (
                  <div className="rounded-xl border border-border bg-background/30 p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Bill split</h3>
                        <p className={`mt-1 text-sm tabular-nums ${settled ? "text-muted-foreground" : "text-ambient"}`}>
                          {settled ? "All settled" :
                            balance > 0
                              ? <>{partnerName} owes {myName} <span className="font-semibold">{cur}{abs.toFixed(2)}</span></>
                              : <>{myName} owes {partnerName} <span className="font-semibold">{cur}{abs.toFixed(2)}</span></>}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setSettleDialogOpen(true)} className="rounded-md border border-border bg-background/40 px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:text-ambient">Settle up</button>
                        <button type="button" onClick={() => setBillDialogOpen(true)} className="rounded-md border border-ambient/35 bg-ambient-dim px-2.5 py-1 text-xs font-semibold text-ambient hover:bg-ambient/15">Add bill</button>
                      </div>
                    </div>
                    <div className="space-y-0">
                      {combinedActivity.length === 0 ? (
                        <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                          {settled ? "All square. No bills pending — go grab a coffee together ☕" : "No bills yet."}
                        </p>
                      ) : (
                        <div className="space-y-0">
                          {(() => {
                            // Group by month
                            const groups = new Map<string, typeof combinedActivity>();
                            for (const item of combinedActivity) {
                              const d = new Date(item.sortDate);
                              const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`;
                              if (!groups.has(key)) groups.set(key, []);
                              groups.get(key)!.push(item);
                            }
                            const sortedGroups = Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
                            return sortedGroups.map(([key, items]) => {
                              const [y, m] = key.split("-").map(Number);
                              const label = new Date(y, m, 1).toLocaleString(undefined, { month: "short", year: "numeric" });
                              const monthTotal = items.reduce((s, i) => s + i.amount, 0);
                              return (
                                <div key={key} className="pt-2 first:pt-0">
                                  <div className="mb-2 flex items-center justify-between px-0.5">
                                    <p className="text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
                                    <p className="text-[0.6rem] text-muted-foreground tabular-nums">{cur}{monthTotal.toFixed(2)}</p>
                                  </div>
                                  <div className="space-y-2">
                                    {items.map((item) =>
                                      item.kind === "bill" ? (
                                        <button
                                          key={item.id}
                                          type="button"
                                          onClick={() => {
                                            setBillEditData({ id: item.id, title: item.title, amount: item.amount, shareA: item.sarahShare, shareB: item.adamShare, paidBy: item.paidBy, notes: item.notes });
                                            setBillDialogOpen(true);
                                          }}
                                          className="w-full text-left rounded-lg border border-border bg-background/35 p-2.5 cursor-pointer hover:border-ambient/45 hover:bg-ambient-dim/10 transition-colors"
                                        >
                                          <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                              <p className="text-sm text-panel-foreground truncate">{item.title}</p>
                                              <p className="text-[0.7rem] text-muted-foreground">Paid by {item.paidBy}</p>
                                              <p className="text-[0.6rem] text-muted-foreground tabular-nums mt-0.5">{new Date(item.createdAt).toLocaleDateString(undefined, { day: "2-digit", month: "short" })} · {cur}{item.amount.toFixed(2)}</p>
                                            </div>
                                            {(() => {
                                              const myShare = (item.amount * item.sarahShare) / 100;
                                              const partnerShare = (item.amount * item.adamShare) / 100;
                                              if (item.paidBy === myName) {
                                                return <div className="flex flex-col items-end shrink-0"><span className="text-sm font-semibold tabular-nums text-emerald-500">+{cur}{partnerShare.toFixed(2)}</span><span className="text-[0.6rem] uppercase tracking-widest text-emerald-500/70">You lent</span></div>;
                                              } else if (item.paidBy === partnerName) {
                                                return <div className="flex flex-col items-end shrink-0"><span className="text-sm font-semibold tabular-nums text-destructive">-{cur}{myShare.toFixed(2)}</span><span className="text-[0.6rem] uppercase tracking-widest text-destructive/70">You borrowed</span></div>;
                                              }
                                              return <span className="text-sm tabular-nums text-muted-foreground shrink-0">{cur}{item.amount.toFixed(2)}</span>;
                                            })()}
                                          </div>
                                        </button>
                                      ) : (
                                        <button
                                          key={item.id}
                                          type="button"
                                          onClick={() => {
                                            setSettlementEditData({ id: item.id, fromLabel: item.fromLabel, toLabel: item.toLabel, amount: item.amount, settledOn: item.settledOn, note: item.note });
                                            setSettleDialogOpen(true);
                                          }}
                                          className="w-full text-left flex items-center gap-3 rounded-lg border border-border/60 bg-background/35 py-1.5 cursor-pointer hover:border-ambient/45 hover:bg-ambient-dim/10 transition-colors overflow-hidden"
                                        >
                                          <div className={`w-1 self-stretch shrink-0 ${item.fromLabel === myName ? 'bg-emerald-500/60' : 'bg-destructive/60'}`} />
                                          <div className="flex items-center gap-1.5 min-w-0 flex-1 py-0.5">
                                            <span className="text-[0.6rem] text-muted-foreground tabular-nums">{new Date(item.settledOn).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}</span>
                                            <span className="flex-1 truncate text-panel-foreground text-xs">{item.fromLabel} → {item.toLabel}</span>
                                          </div>
                                          {(() => {
                                            if (item.fromLabel === myName) {
                                              return <div className="flex flex-col items-end shrink-0 pr-2"><span className="font-semibold tabular-nums text-emerald-500">+{cur}{item.amount.toFixed(2)}</span><span className="text-[0.55rem] uppercase tracking-widest text-emerald-500/70">You paid</span></div>;
                                            } else if (item.fromLabel === partnerName) {
                                              return <div className="flex flex-col items-end shrink-0 pr-2"><span className="font-semibold tabular-nums text-destructive">-{cur}{item.amount.toFixed(2)}</span><span className="text-[0.55rem] uppercase tracking-widest text-destructive/70">You received</span></div>;
                                            }
                                            return <span className="font-semibold tabular-nums text-muted-foreground pr-2">{cur}{item.amount.toFixed(2)}</span>;
                                          })()}
                                        </button>
                                      )
                                    )}
                                  </div>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {moneySection === "budget" && (
                <div className="rounded-xl border border-border bg-background/30 px-3 py-2">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-1.5">
                    <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Budget planner</h3>
                    <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                      <div className="flex rounded-full border border-border bg-background/40 p-0.5 text-xs">
                        {(["month", "year"] as const).map((v) => (
                          <button key={v} type="button" onClick={() => setBudgetView(v)}
                            className={`rounded-full px-3 py-1 font-semibold uppercase tracking-widest ${budgetView === v ? "bg-ambient-dim text-ambient" : "text-muted-foreground"}`}>
                            {v}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setCategoriesDialogOpen(true)}
                        className="rounded-md border border-ambient/35 bg-ambient-dim px-2.5 py-1.5 text-xs font-semibold text-ambient hover:bg-ambient/15"
                      >
                        Manage categories
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {(() => {
                      if (budgets.length === 0 && categoryNames.length === 0) {
                        return (
                          <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                            No categories yet. Create one in Expenses or use Manage categories to add them.
                          </p>
                        );
                      }
                      const isYear = budgetView === "year";
                      const now = new Date();
                      const curYear = now.getFullYear();
                      const curMonth = now.getMonth();
                      const getExpenseSpent = (cat: string) =>
                        expenses
                          .filter((e: any) => {
                            if (e.category !== cat || e.isIncome) return false;
                            if (!e.spentOn) return false;
                            const d = new Date(e.spentOn);
                            if (isYear) return d.getFullYear() === curYear;
                            return d.getFullYear() === curYear && d.getMonth() === curMonth;
                          })
                          .reduce((s: number, e: any) => s + e.amount, 0);
                      const processed = budgets.map((b: any) => {
                        const multiplier = isYear
                          ? (b.period === "yearly" ? 1 : 12)
                          : (b.period === "yearly" ? 1/12 : 1);
                        return {
                          ...b,
                          plannedAdj: b.planned * multiplier,
                        };
                      });
                      const totalPlanned = (() => {
                        const g = new Map<string, any[]>();
                        for (const b of processed) {
                          if (!g.has(b.category)) g.set(b.category, []);
                          g.get(b.category)!.push(b);
                        }
                        let t = 0;
                        for (const [, rows] of g) {
                          const nsr = rows.filter((r: any) => !r.subcategory);
                          const sr = rows.filter((r: any) => r.subcategory);
                          t += nsr.length > 0
                            ? nsr.reduce((s: number, r: any) => s + r.plannedAdj, 0)
                            : sr.reduce((s: number, r: any) => s + r.plannedAdj, 0);
                        }
                        return t;
                      })();
                      const totalSpent = expenses
                        .filter((e: any) => {
                          if (!e.spentOn || e.isIncome) return false;
                          const d = new Date(e.spentOn);
                          if (isYear) return d.getFullYear() === curYear;
                          return d.getFullYear() === curYear && d.getMonth() === curMonth;
                        })
                        .reduce((s: number, e: any) => s + e.amount, 0);
                      const totalPct = totalPlanned > 0 ? Math.min(100, Math.round((totalSpent / totalPlanned) * 100)) : 0;
                      const totalOver = totalSpent > totalPlanned;
                      const grouped = new Map<string, any[]>();
                      for (const b of processed) {
                        if (!grouped.has(b.category)) grouped.set(b.category, []);
                        grouped.get(b.category)!.push(b);
                      }
                      // Add any category from the user's list that doesn't have a budget yet
                      for (const cat of categoryNames) {
                        if (!grouped.has(cat)) grouped.set(cat, []);
                      }
                      return (
                        <>
                          {/* Top-level summary */}
                          <div className="mb-3 rounded-lg border border-border bg-background/35 p-3">
                            <div className="flex items-center justify-between mb-1">
                              <div>
                                <p className="text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground">
                                  {isYear ? "Annual budget" : "Monthly budget"}
                                </p>
                                <p className="text-xl font-light tabular-nums text-ambient">{cur}{totalPlanned.toFixed(0)}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-[0.6rem] uppercase tracking-widest text-muted-foreground">Spent</p>
                                <p className={`text-base font-semibold tabular-nums ${totalOver ? "text-destructive" : "text-ambient"}`}>{cur}{totalSpent.toFixed(0)}</p>
                              </div>
                            </div>
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background">
                              <div className={`h-full rounded-full ${totalOver ? "bg-destructive" : "bg-ambient shadow-glow"}`} style={{ width: `${Math.min(100, totalPct)}%` }} />
                            </div>
                            <p className="mt-1 text-[0.65rem] text-muted-foreground tabular-nums">
                              {totalPct}% used · {cur}{Math.max(0, totalPlanned - totalSpent)} left
                            </p>
                          </div>
                          {/* Category cards */}
                          {Array.from(grouped.entries()).map(([cat, rows]: [string, any[]]) => {
                            const subRows = rows.filter((r: any) => r.subcategory);
                            const nonSubRows = rows.filter((r: any) => !r.subcategory);
                            const catPlanned = nonSubRows.length > 0
                              ? nonSubRows.reduce((s: number, r: any) => s + r.plannedAdj, 0)
                              : subRows.reduce((s: number, r: any) => s + r.plannedAdj, 0);
                            const catSpent = getExpenseSpent(cat);
                            const catPct = catPlanned > 0 ? Math.min(100, Math.round((catSpent / catPlanned) * 100)) : catSpent > 0 ? 100 : 0;
                            const catOver = catSpent > catPlanned;
                            const hasBudgetRows = rows.length > 0;
                            // Effective planned: explicit or auto-calculated from the other period
                            const explicitMonthlyRaw = nonSubRows
                              .filter((r: any) => r.period === "monthly")
                              .reduce((s: number, r: any) => s + r.planned, 0);
                            const explicitYearlyRaw = nonSubRows
                              .filter((r: any) => r.period === "yearly")
                              .reduce((s: number, r: any) => s + r.planned, 0);
                            const effectiveMonthlyPlanned = explicitMonthlyRaw || (explicitYearlyRaw / 12);
                            const effectiveYearlyPlanned = explicitYearlyRaw || (explicitMonthlyRaw * 12);
                            const hasMonthly = !!explicitMonthlyRaw;
                            const hasYearly = !!explicitYearlyRaw;
                            // Separate spends for each period
                            const monthSpentForCat = expenses
                              .filter((e: any) => e.category === cat && !e.isIncome && e.spentOn)
                              .filter((e: any) => { const d = new Date(e.spentOn); return d.getFullYear() === curYear && d.getMonth() === curMonth; })
                              .reduce((s: number, e: any) => s + e.amount, 0);
                            const yearSpentForCat = expenses
                              .filter((e: any) => e.category === cat && !e.isIncome && e.spentOn)
                              .filter((e: any) => { const d = new Date(e.spentOn); return d.getFullYear() === curYear; })
                              .reduce((s: number, e: any) => s + e.amount, 0);
                            return (
                              <Collapsible key={cat} open={openBudgetCat === cat} onOpenChange={(v) => setOpenBudgetCat(v ? cat : null)} className="rounded-lg border border-border bg-background/35">
                                <CollapsibleTrigger
                                  type="button"
                                  className="flex w-full items-center gap-2 p-2 text-left transition-colors hover:bg-ambient-dim/20 focus:outline-none [&[data-state=open]>svg]:rotate-180"
                                >
                                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200" />
                                  <div className="flex-1 min-w-0">
                                    {hasBudgetRows ? (
                                      <>
                                        <div className="flex items-start justify-between gap-1">
                                          <span className="text-sm font-semibold text-panel-foreground truncate">{cat}</span>
                                          {nonSubRows.length === 1 && (
                                            <div className="flex items-center gap-0.5 shrink-0">
                                              <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); setBudgetEditItem({ id: nonSubRows[0].id, category: nonSubRows[0].category, subcategory: null, planned: nonSubRows[0].planned, period: nonSubRows[0].period, isSubcategory: false }); setBudgetEditDialogOpen(true); }}
                                                className="rounded p-0.5 text-muted-foreground hover:text-ambient transition-colors"
                                                aria-label="Edit limit"
                                              >
                                                <Pencil className="h-3 w-3" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); (async () => { try { await createBudgetFn({ category: cat, subcategory: "New", period: budgetView === "year" ? "yearly" : "monthly" }); qc.invalidateQueries({ queryKey: ["budgets", coupleId] }); } catch (e) { onErr(e, "Failed to add subcategory"); } })(); }}
                                                className="rounded p-0.5 text-muted-foreground hover:text-ambient transition-colors"
                                                aria-label="Add subcategory"
                                              >
                                                <Plus className="h-3 w-3" />
                                              </button>
                                              <ConfirmDelete
                                                onConfirm={() => deleteBudget(nonSubRows[0].id)}
                                                title={`Delete budget for "${cat}"?`}
                                                description="This will remove the budget limit and all subcategories."
                                                trigger={
                                                  <button
                                                    type="button"
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="rounded p-0.5 text-muted-foreground hover:text-destructive transition-colors"
                                                    aria-label="Delete budget category"
                                                  >
                                                    <Trash2 className="h-3 w-3" />
                                                  </button>
                                                }
                                              />
                                            </div>
                                          )}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[0.55rem] tabular-nums text-muted-foreground">
                                          <span>Plan <span className="text-xs font-medium">{cur}{catPlanned.toFixed(0)}</span></span>
                                          <span className={catOver ? "text-destructive" : "text-ambient"}>Spent <span className="text-xs font-medium">{cur}{catSpent.toFixed(0)}</span></span>
                                        </div>
                                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-background">
                                          <div className={`h-full rounded-full ${catOver ? "bg-destructive" : "bg-ambient shadow-glow"}`} style={{ width: `${catPct}%` }} />
                                        </div>
                                        <p className="mt-0.5 text-[0.65rem] text-muted-foreground tabular-nums">{catPct}% used · {cur}{Math.max(0, catPlanned - catSpent)} left</p>
                                      </>
                                    ) : (
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-sm font-semibold text-panel-foreground truncate">{cat}</span>
                                          <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); addBudget(cat); }}
                                            className="rounded-md border border-dashed border-border px-2 py-1 text-[0.65rem] font-semibold text-muted-foreground hover:text-ambient hover:border-ambient/35 shrink-0"
                                          >
                                            + Set budget
                                          </button>
                                        </div>
                                        {catSpent > 0 && (
                                          <>
                                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-background">
                                              <div className="h-full rounded-full bg-amber-500" style={{ width: "100%" }} />
                                            </div>
                                            <p className="mt-0.5 text-[0.65rem] text-muted-foreground tabular-nums">
                                              {cur}{catSpent.toFixed(0)} spent · no limit set
                                            </p>
                                          </>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                  <div className="space-y-1 border-t border-border/50 px-2 pb-2 pt-1.5">
{/* Period budget row — show monthly in month view, yearly in year view */}
{nonSubRows.length > 0 && (function renderPeriodRow() {
  const isMonthView = budgetView === "month";
  const label = isMonthView ? "Monthly" : "Yearly";
  const plannedRaw = isMonthView ? explicitMonthlyRaw : explicitYearlyRaw;
  const plannedEff = isMonthView ? effectiveMonthlyPlanned : effectiveYearlyPlanned;
  const spend = isMonthView ? monthSpentForCat : yearSpentForCat;
  const hasExplicit = isMonthView ? hasMonthly : hasYearly;
  const isAuto = !hasExplicit && (isMonthView ? hasYearly : hasMonthly);
  const source = isMonthView ? "yearly" : "monthly";
  const pct = plannedEff > 0 ? Math.min(100, Math.round((spend / plannedEff) * 100)) : spend > 0 ? 100 : 0;
  const over = spend > plannedEff;
  return (
    <div className="flex items-start gap-1 rounded-md border border-border/50 bg-background/20 p-1.5">
      {isAuto ? (
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-xs font-medium text-panel-foreground truncate">{label}</span>
            <span className="rounded-sm border border-dashed border-muted-foreground/30 px-1 py-0 text-[0.5rem] uppercase tracking-wider text-muted-foreground">from {source}</span>
            <span className="text-[0.55rem] tabular-nums text-muted-foreground">Plan <span className="text-xs font-medium">{cur}{plannedEff.toFixed(0)}</span></span>
            <span className={`text-[0.55rem] tabular-nums font-medium ${over ? "text-destructive" : "text-ambient"}`}>Spent <span className="text-xs font-medium">{cur}{spend.toFixed(0)}</span></span>
          </div>
          {plannedEff > 0 && (
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-background">
              <div className={`h-full rounded-full ${over ? "bg-destructive" : "bg-ambient"}`} style={{ width: `${pct}%` }} />
            </div>
          )}
          <button type="button" onClick={(e) => { e.stopPropagation(); const period = isMonthView ? "monthly" : "yearly"; if (isMonthView ? hasMonthly : hasYearly) { const b = nonSubRows.find((r: any) => r.period === period); if (b) { setBudgetEditItem({ id: b.id, category: b.category, subcategory: null, planned: b.planned, period: b.period, isSubcategory: false }); setBudgetEditDialogOpen(true); } } else { addBudget(cat, period); } }} className="mt-1 rounded-md border border-dashed border-border px-1.5 py-0.5 text-[0.55rem] font-semibold text-muted-foreground hover:text-ambient hover:border-ambient/35">
            Set explicit {label.toLowerCase()} budget
          </button>
        </div>
      ) : (
        <>
          <button type="button" onClick={(e) => { e.stopPropagation(); const period = isMonthView ? "monthly" : "yearly"; const b = nonSubRows.find((r: any) => r.period === period); if (b) { setBudgetEditItem({ id: b.id, category: b.category, subcategory: null, planned: b.planned, period: b.period, isSubcategory: false }); setBudgetEditDialogOpen(true); } }} className="flex-1 min-w-0 text-left transition-colors hover:bg-ambient-dim/20 rounded p-1 -ml-1 focus:outline-none">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-medium text-panel-foreground truncate">{label}</span>
              <span className="text-[0.55rem] tabular-nums text-muted-foreground">Plan <span className="text-xs font-medium">{cur}{plannedEff.toFixed(0)}</span></span>
              <span className={`text-[0.55rem] tabular-nums font-medium ${over ? "text-destructive" : "text-ambient"}`}>Spent <span className="text-xs font-medium">{cur}{spend.toFixed(0)}</span></span>
            </div>
            {plannedEff > 0 && (
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-background">
                <div className={`h-full rounded-full ${over ? "bg-destructive" : "bg-ambient"}`} style={{ width: `${pct}%` }} />
              </div>
            )}
          </button>
          {hasExplicit && <DeleteButton onConfirm={() => { const period = isMonthView ? "monthly" : "yearly"; const b = nonSubRows.find((r: any) => r.period === period); if (b) deleteBudget(b.id); }} label={`Delete ${label.toLowerCase()} budget`} />}
        </>
      )}
    </div>
  );
})()}
                                    {/* Subcategories */}
                                    {subRows.length > 0 && (
                                      <div className="space-y-1 pt-2">
                                        <p className="px-1 text-[0.55rem] font-semibold uppercase tracking-widest text-muted-foreground">Subcategories</p>
                                        {subRows.map((b: any) => {
                                          const subSpent = expenses
                                            .filter((e: any) => {
                                              if (e.category !== cat || e.isIncome) return false;
                                              if (b.subcategory && e.subcategory !== b.subcategory) return false;
                                              if (!e.spentOn) return false;
                                              const d = new Date(e.spentOn);
                                              if (isYear) return d.getFullYear() === curYear;
                                              return d.getFullYear() === curYear && d.getMonth() === curMonth;
                                            })
                                            .reduce((s: number, e: any) => s + e.amount, 0);
                                          const pct = b.plannedAdj > 0 ? Math.min(100, Math.round((subSpent / b.plannedAdj) * 100)) : subSpent > 0 ? 100 : 0;
                                          const over = subSpent > b.plannedAdj;
                                          return (
                                            <div key={b.id} className="flex items-start gap-1 rounded-md border border-border/50 bg-background/20 p-1.5">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setBudgetEditItem({ id: b.id, category: b.category, subcategory: b.subcategory, planned: b.planned, period: b.period, isSubcategory: true });
                                                  setBudgetEditDialogOpen(true);
                                                }}
                                                className="flex-1 min-w-0 text-left transition-colors hover:bg-ambient-dim/20 rounded p-1 -ml-1 focus:outline-none"
                                              >
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                                  <span className="text-xs font-medium text-panel-foreground truncate">{b.subcategory}</span>
                                                  <span className="text-[0.55rem] tabular-nums text-muted-foreground">Plan <span className="text-xs font-medium">{cur}{b.plannedAdj.toFixed(0)}</span></span>
                                                  <span className={`text-[0.55rem] tabular-nums font-medium ${over ? "text-destructive" : "text-ambient"}`}>Spent <span className="text-xs font-medium">{cur}{subSpent.toFixed(0)}</span></span>
                                                </div>
                                                {b.plannedAdj > 0 && (
                                                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-background">
                                                    <div className={`h-full rounded-full ${over ? "bg-destructive" : "bg-ambient"}`} style={{ width: `${pct}%` }} />
                                                  </div>
                                                )}
                                              </button>
                                              <DeleteButton onConfirm={() => deleteBudget(b.id)} label="Delete subcategory" />
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                    {/* Add subcategory button */}
                                    {nonSubRows.length > 0 && (
                                      <div className="pt-1">
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); (async () => { try { await createBudgetFn({ category: cat, subcategory: "New", period: budgetView === "year" ? "yearly" : "monthly" }); qc.invalidateQueries({ queryKey: ["budgets", coupleId] }); } catch (e) { onErr(e, "Failed to add subcategory"); } })(); }}
                                          className="rounded-md border border-dashed border-border px-2 py-1 text-[0.55rem] font-semibold text-muted-foreground hover:text-ambient hover:border-ambient/35"
                                        >
                                          + Add subcategory
                                        </button>
                                      </div>
                                    )}
                                  </div>
                            </CollapsibleContent>
                              </Collapsible>
                            );
                          })}
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}



              {moneySection === "emergency" && (
                <EmergencyAccounts
                  accounts={emergencyAccounts}
                  cur={cur}
                  myName={myName}
                  partnerName={partnerName}
                  onAddAccount={addEmergencyAccount}
                  onUpdateAccount={updateEmergencyAccount}
                  onDeleteAccount={deleteEmergencyAccount}
                  onAddFunds={addFundsToEmergency}
                  onTakeFunds={takeFundsFromEmergency}
                  onViewStatement={onViewStatement}
                />
              )}

              {moneySection === "emi" && (() => {
                const activeEmis = emis.filter((e) => e.remaining > 0);
                const completedEmis = emis.filter((e) => e.remaining <= 0);
                const renderEmi = (e: typeof emis[number]) => {
                  const dueDays = e.nextDue ? daysUntil(e.nextDue) : null;
                  const dueSoon = dueDays !== null && dueDays >= 0 && dueDays <= 5;
                  const overdue = dueDays !== null && dueDays < 0;
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => {
                        setEmiEditData({ id: e.id, title: e.title, monthly: e.monthly, remainingMonths: e.remaining, nextDue: e.nextDue || null, ownerLabel: e.owner, frequency: e.frequency });
                        setEmiDialogOpen(true);
                      }}
                      className="w-full text-left rounded-lg border border-border bg-background/35 p-2.5 cursor-pointer hover:border-ambient/45 hover:bg-ambient-dim/10 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-panel-foreground truncate">{e.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{e.frequency === "monthly" ? "Monthly" : e.frequency} · {e.owner}</p>
                        </div>
                        <div className="flex flex-col items-end shrink-0">
                          <span className="text-sm font-semibold tabular-nums text-ambient">{cur}{e.monthly.toFixed(2)}</span>
                          <span className="text-[0.6rem] uppercase tracking-widest text-muted-foreground/70">{e.remaining} mo left</span>
                        </div>
                      </div>
                      {e.remaining > 0 && (
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs tabular-nums text-muted-foreground">
                            <span>Next: {e.nextDue || "Not set"}</span>
                            {dueDays !== null && (
                              <span className={`${overdue ? "text-destructive" : dueSoon ? "text-ambient" : ""}`}>
                                · {overdue ? `${Math.abs(dueDays)}d overdue` : dueDays === 0 ? "Due today" : `${dueDays}d to go`}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(ev) => { ev.stopPropagation(); payEmiThisTerm(e.id); }}
                            className="rounded-md border border-ambient/35 bg-ambient-dim px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-widest text-ambient hover:bg-ambient/15"
                          >
                            Paid this term
                          </button>
                        </div>
                      )}
                      {e.remaining <= 0 && (
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <p className="text-[0.65rem] text-muted-foreground tabular-nums">Completed — {e.totalMonths} payments</p>
                          <button
                            type="button"
                            onClick={(ev) => { ev.stopPropagation(); revertEmiPayment(e.id); }}
                            className="rounded-md border border-border bg-background/40 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground hover:text-ambient"
                          >
                            Revert
                          </button>
                        </div>
                      )}
                    </button>
                  );
                };
                return (
                  <div className="rounded-xl border border-border bg-background/30 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">EMI tracker</h3>
                      <button type="button" onClick={() => setEmiDialogOpen(true)} className="rounded-md border border-ambient/35 bg-ambient-dim px-2.5 py-1 text-xs font-semibold text-ambient hover:bg-ambient/15">Add</button>
                    </div>
                    {activeEmis.length === 0 && completedEmis.length === 0 && (
                      <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">No EMIs yet. Tap Add to track a loan.</p>
                    )}
                    <div className="grid gap-2 md:grid-cols-2">
                      {activeEmis.map(renderEmi)}
                    </div>
                    {completedEmis.length > 0 && (
                      <Accordion type="single" collapsible className="mt-4">
                        <AccordionItem value="completed-emis" className="border-border">
                          <AccordionTrigger className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                            Completed EMIs ({completedEmis.length})
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="grid gap-2 md:grid-cols-2 pt-2">
                              {completedEmis.map(renderEmi)}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    )}
                  </div>
                );
              })()}
            </div>
                </div>
              </div>
            )}






        </div>
      </section>

      <nav
        aria-label="Bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-console/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-console backdrop-blur md:hidden"
      >
        <ul className="mx-auto flex w-full items-stretch justify-between gap-0.5">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <li key={item.id} className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-pressed={active}
                  className={`relative flex w-full flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1.5 text-[0.55rem] font-semibold uppercase tracking-[0.1em] transition-colors focus:outline-none focus:ring-2 focus:ring-ring ${
                    active ? "bg-ambient-dim text-ambient" : "text-muted-foreground hover:bg-ambient-dim hover:text-ambient"
                  }`}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="block w-full truncate text-center">{item.label}</span>
                </button>


              </li>
            );
          })}

        </ul>
      </nav>
      <AddTaskDialog open={taskDialogOpen} onOpenChange={(v) => { setTaskDialogOpen(v); if (!v) setPrefillDate(null); }} onAdd={addTask} myName={myName} partnerName={partnerName} initialDate={prefillDate} />
      <AddWishDialog open={wishDialogOpen} onOpenChange={setWishDialogOpen} onAdd={addWish} />
      <AddReminderDialog open={reminderDialogOpen} onOpenChange={(v) => { setReminderDialogOpen(v); if (!v) setPrefillDate(null); }} onAdd={addReminder} initialDate={prefillDate} />
      <AddExpenseDialog open={expenseDialogOpen} onOpenChange={(v) => { setExpenseDialogOpen(v); if (!v) setExpenseEditData(null); }} onAdd={addExpense} myName={myName} partnerName={partnerName} categories={categoryNames.length ? categoryNames : ["Other"]} subcategories={(() => { const s = new Set<string>(); budgets.filter(b => b.subcategory).forEach(b => s.add(b.subcategory!)); return Array.from(s).sort(); })()} editData={expenseEditData} onDelete={deleteExpense} cur={cur} />
      <TransferDialog
        open={transferDialogOpen}
        onOpenChange={setTransferDialogOpen}
        emergencyAccounts={emergencyAccounts}
        cur={cur}
        myName={myName}
        onTransfer={transferFunds}
      />
      <AddBillDialog open={billDialogOpen} onOpenChange={(v) => { setBillDialogOpen(v); if (!v) setBillEditData(null); }} onAdd={addBill} myName={myName} partnerName={partnerName} editData={billEditData} onDelete={deleteBill} cur={cur} />
      <SettleBillDialog open={settleDialogOpen} onOpenChange={(v) => { setSettleDialogOpen(v); if (!v) setSettlementEditData(null); }} onAdd={addSettlement} myName={myName} partnerName={partnerName} editData={settlementEditData} onDelete={deleteSettlement} cur={cur} />

      <AddEmiDialog open={emiDialogOpen} onOpenChange={(v) => { setEmiDialogOpen(v); if (!v) setEmiEditData(null); }} onAdd={addEmi} editData={emiEditData} onDelete={deleteEmi} myName={myName} partnerName={partnerName} cur={cur} />
          
          <BudgetEditDialog
        open={budgetEditDialogOpen}
        onOpenChange={setBudgetEditDialogOpen}
        editData={budgetEditItem}
        onSave={saveBudgetItem}
        onDelete={deleteBudget}
        categories={categoryNames}
      />
      <EmergencyStatementDialog
        open={statementDialogOpen}
        onOpenChange={(v) => { setStatementDialogOpen(v); if (!v) setStatementAccount(null); }}
        account={statementAccount}
        transactions={statementTransactions}
        cur={cur}
      />
      <CategoriesDialog open={categoriesDialogOpen} onOpenChange={setCategoriesDialogOpen} coupleId={coupleId} />
    </main>
  );
}

function MoneyStat({ label, value, hint, onClick }: { label: string; value: string; hint?: string; onClick?: () => void }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={`rounded-xl border border-border bg-background/40 p-3 text-left transition-colors ${onClick ? "hover:border-ambient/45 hover:bg-ambient-dim cursor-pointer" : ""}`}
    >
      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-light tabular-nums text-ambient">{value}</p>
      {hint && <p className="mt-0.5 text-[0.65rem] text-muted-foreground">{hint}</p>}
    </Tag>
  );
}

function Status({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <p className="text-[0.65rem] font-medium uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={highlight ? "text-ambient" : "text-foreground"}>{value}</p>
    </div>
  );
}

function EditableText({ value, onChange, className, ariaLabel }: { value: string; onChange: (value: string) => void; className?: string; ariaLabel: string }) {
  return (
    <input
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`w-full min-w-0 rounded-md border border-transparent bg-transparent px-1 py-0.5 transition-colors hover:border-border hover:bg-background/30 focus:border-ambient/45 focus:bg-background/45 focus:outline-none focus:ring-2 focus:ring-ring ${className ?? ""}`}
    />
  );
}

function EditableTextarea({ value, onChange, className, ariaLabel }: { value: string; onChange: (value: string) => void; className?: string; ariaLabel: string }) {
  return (
    <textarea
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      rows={2}
      className={`w-full resize-none rounded-md border border-transparent bg-transparent px-1 py-0.5 transition-colors hover:border-border hover:bg-background/30 focus:border-ambient/45 focus:bg-background/45 focus:outline-none focus:ring-2 focus:ring-ring ${className ?? ""}`}
    />
  );
}

function EditableDetail({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
      <EditableText value={value} onChange={onChange} className="mt-1 text-base text-foreground" ariaLabel={`Edit ${label.toLowerCase()}`} />
    </div>
  );
}

function DeleteButton({ onConfirm, label, itemName }: { onConfirm: () => void; label: string; itemName?: string }) {
  return (
    <ConfirmDelete
      onConfirm={onConfirm}
      title={itemName ? `Delete "${itemName}"?` : "Delete this item?"}
      description="This action cannot be undone."
      trigger={
        <button
          type="button"
          aria-label={label}
          className="shrink-0 inline-flex items-center gap-1 rounded-md border border-border bg-background/35 px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-destructive/45 hover:text-destructive focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      }
    />
  );
}

function PriorityBadge({ p }: { p: "Low" | "Medium" | "High" }) {
  const cls = p === "High"
    ? "border-destructive/45 text-destructive"
    : p === "Medium"
      ? "border-ambient/45 text-ambient"
      : "border-border text-muted-foreground";
  return <span className={`rounded-full border px-2 py-0.5 text-[0.6rem] uppercase tracking-widest ${cls}`}>{p}</span>;
}

function CompletedRow({
  title,
  addedBy,
  onToggle,
  onDelete,
  deleteLabel,
  children,
}: {
  title: string;
  addedBy: string;
  onToggle: () => void;
  onDelete: () => void;
  deleteLabel: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-lg border border-border/60 bg-background/20">
      <div className="flex items-center gap-3 p-2">
        <Checkbox checked onCheckedChange={onToggle} aria-label="Reopen item" />
        <p className="flex-1 text-sm text-muted-foreground line-through">{title}</p>
        <CollapsibleTrigger
          type="button"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-panel-hover hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          aria-label={open ? "Collapse details" : "Expand details"}
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </CollapsibleTrigger>
        <DeleteButton onConfirm={onDelete} label={deleteLabel} itemName={title} />
      </div>
      <CollapsibleContent>
        <div className="space-y-1 border-t border-border/50 px-3 py-2">
          {children}
          <p className="pt-1 text-right text-[0.7rem] text-muted-foreground">Added by {addedBy}</p>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}


type ExpenseRow = { id: string; itemName: string; category: string; amount: number; paidBy: string; note: string; spentOn: string; isIncome: boolean; subcategory: string | null };
type BudgetRow = { id: string; category: string; planned: number; spent: number; period: string; subcategory: string | null };

function ExpensesView({
  expenses, budgets, view, setView, cur, onAdd, onEditExpense, onTransfer,
}: {
  expenses: ExpenseRow[];
  budgets: (BudgetRow & { period?: string })[];
  view: "month" | "year";
  setView: (v: "month" | "year") => void;
  cur: string;
  onAdd: () => void;
  onEditExpense: (e: ExpenseRow) => void;
  onTransfer?: () => void;
}) {
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const inPeriod = (iso: string) => {
    if (!iso) return false;
    const d = new Date(iso);
    if (view === "year") return d.getFullYear() === curYear;
    return d.getFullYear() === curYear && d.getMonth() === curMonth;
  };
  const periodLabel = view === "year" ? `${curYear}` : new Date(curYear, curMonth, 1).toLocaleString(undefined, { month: "long", year: "numeric" });
  const currentExpenses = expenses.filter((e) => inPeriod(e.spentOn));
  const totalIncome = currentExpenses.filter((e) => e.isIncome).reduce((s, e) => s + e.amount, 0);
  const totalExpenses = currentExpenses.filter((e) => !e.isIncome).reduce((s, e) => s + e.amount, 0);
  const netTotal = totalIncome - totalExpenses;
  const pct = totalIncome > 0 ? Math.min(100, Math.round((totalExpenses / totalIncome) * 100)) : 0;
  const barColor = pct < 60 ? "bg-emerald-500" : pct <= 100 ? "bg-amber-500" : "bg-destructive";
  const planned = (budgets as any[]).reduce((s, b) => {
    const multiplier = view === "year" && b.period !== "yearly" ? 12 : view === "month" && b.period === "yearly" ? 1/12 : 1;
    return s + (b.planned || 0) * multiplier;
  }, 0);

  // Past archive (skip current period). For both modes, group by month label.
  const pastByMonth = new Map<string, ExpenseRow[]>();
  for (const e of expenses) {
    if (!e.spentOn) continue;
    const d = new Date(e.spentOn);
    const isCurMonth = d.getFullYear() === curYear && d.getMonth() === curMonth;
    if (view === "month" && isCurMonth) continue;
    if (view === "year" && d.getFullYear() === curYear) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`;
    if (!pastByMonth.has(key)) pastByMonth.set(key, []);
    pastByMonth.get(key)!.push(e);
  }
  const pastKeys = Array.from(pastByMonth.keys()).sort().reverse();

  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? currentExpenses : currentExpenses.slice(0, 8);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-background/30 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Net in {periodLabel}</p>
            <p className={`text-2xl font-light tabular-nums ${netTotal >= 0 ? "text-emerald-500" : "text-destructive"}`}>{netTotal >= 0 ? "+" : "-"}{cur}{Math.abs(netTotal).toFixed(2)}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-full border border-border bg-background/40 p-0.5 text-xs">
              {(["month", "year"] as const).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)}
                  className={`rounded-full px-3 py-1 font-semibold uppercase tracking-widest ${view === v ? "bg-ambient-dim text-ambient" : "text-muted-foreground"}`}>
                  {v}
                </button>
              ))}
            </div>
            <button type="button" onClick={onAdd} className="rounded-md border border-ambient/35 bg-ambient-dim px-3 py-1.5 text-xs font-semibold text-ambient hover:bg-ambient/15">+ Add</button>
            {onTransfer && (
              <button type="button" onClick={onTransfer} className="rounded-md border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-500 hover:bg-amber-500/20 flex items-center gap-1">
                <ArrowRightLeft className="h-3 w-3" />
                Transfer
              </button>
            )}
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-background">
          <div className={`h-full ${barColor} transition-all`} style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
        <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">
          {planned > 0 ? <>{cur}{totalExpenses.toFixed(0)} expenses · {cur}{totalIncome.toFixed(0)} income · {pct}% of income</> : <>No {view === "year" ? "annual" : "monthly"} budget set — plan one from the menu</>}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-background/30 p-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">{periodLabel}</h3>
        {currentExpenses.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">No expenses yet for this {view}.</p>
        ) : (
          <div className="space-y-3">
            {(() => {
              // Group visible expenses by date
              const grouped = new Map<string, ExpenseRow[]>();
              for (const e of visible) {
                if (!e.spentOn) continue;
                const d = new Date(e.spentOn);
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                if (!grouped.has(key)) grouped.set(key, []);
                grouped.get(key)!.push(e);
              }
              const sortedKeys = Array.from(grouped.keys()).sort().reverse();
              return sortedKeys.map((key) => {
                const items = grouped.get(key)!;
                const d = new Date(key + "T00:00:00");
                const dateLabel = d.toLocaleDateString(undefined, { weekday: "short", day: "2-digit", month: "short" });
                const dayTotal = items.reduce((s, e) => s + e.amount, 0);
                const isToday = key === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`;
                return (
                  <div key={key}>
                    <div className="mb-1.5 flex items-center justify-between px-0.5">
                      <p className={`text-[0.6rem] font-semibold uppercase tracking-widest ${isToday ? "text-ambient" : "text-muted-foreground"}`}>{isToday ? "Today" : dateLabel}</p>
                      <p className="text-[0.6rem] text-muted-foreground tabular-nums">{cur}{dayTotal.toFixed(2)}</p>
                    </div>
                    <div className="space-y-1.5">
                      {items.map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => onEditExpense(e)}
                          className="w-full text-left flex flex-col gap-1 rounded-lg border border-border bg-background/35 p-2.5 cursor-pointer hover:border-ambient/45 hover:bg-ambient-dim/10 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="truncate text-xs font-medium text-panel-foreground">{e.itemName || "Expense"}</span>
                              {e.note && <span className="text-[0.6rem] text-muted-foreground hidden sm:inline">· {e.note}</span>}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`text-sm font-semibold tabular-nums ${e.isIncome ? "text-emerald-500" : "text-destructive"}`}>{e.isIncome ? "+" : "−"}{cur}{e.amount.toFixed(2)}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full border border-border bg-background/60 px-2 py-0.5 text-[0.65rem] uppercase tracking-widest text-muted-foreground">{e.category}</span>
                            <span className="text-xs text-muted-foreground">{e.paidBy}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              });
            })()}
            {currentExpenses.length > 8 && (
              <button type="button" onClick={() => setShowAll((v) => !v)} className="w-full rounded-md border border-border bg-background/40 py-1.5 text-xs font-semibold text-muted-foreground hover:text-ambient">
                {showAll ? "Show less" : `Show ${currentExpenses.length - 8} more`}
              </button>
            )}
          </div>
        )}
      </div>

      {pastKeys.length > 0 && (
        <div className="rounded-xl border border-border bg-background/30 p-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Archive</h3>
          <Accordion type="multiple" className="space-y-1">
            {pastKeys.map((k) => {
              const rows = pastByMonth.get(k)!;
              const [y, m] = k.split("-").map(Number);
              const label = new Date(y, m, 1).toLocaleString(undefined, { month: "short", year: "numeric" });
              const monthTotal = rows.reduce((s, r) => s + r.amount, 0);
              return (
                <AccordionItem key={k} value={k} className="rounded-md border border-border bg-background/35 px-3">
                  <AccordionTrigger className="py-2 text-sm">
                    <span className="flex w-full items-center justify-between pr-2">
                      <span>{label}</span>
                      <span className="text-xs tabular-nums text-ambient">{cur}{monthTotal.toFixed(2)}</span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <ArchiveMonthList rows={rows} cur={cur} onEditExpense={onEditExpense} />
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>
      )}
    </div>
  );
}

function ArchiveMonthList({ rows, cur, onEditExpense }: { rows: ExpenseRow[]; cur: string; onEditExpense: (e: ExpenseRow) => void }) {
  const [open, setOpen] = useState(false);
  const visible = open ? rows : rows.slice(0, 8);
  return (
    <div className="space-y-1.5 pb-2">
      {visible.map((e) => (
        <button
          key={e.id}
          type="button"
          onClick={() => onEditExpense(e)}
          className="w-full text-left flex flex-col gap-0.5 rounded-md border border-border bg-background/40 p-2 text-xs cursor-pointer hover:border-ambient/45 hover:bg-ambient-dim/10 transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-muted-foreground tabular-nums shrink-0">{new Date(e.spentOn).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}</span>
              <span className="truncate font-medium text-panel-foreground">{e.itemName || "Expense"}</span>
              {e.note && <span className="text-[0.6rem] text-muted-foreground hidden sm:inline">· {e.note}</span>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={`font-semibold tabular-nums ${e.isIncome ? "text-emerald-500" : "text-destructive"}`}>{e.isIncome ? "+" : "−"}{cur}{e.amount.toFixed(2)}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <span>{e.category}</span>
            <span className="text-muted-foreground/50">·</span>
            <span>{e.paidBy}</span>
          </div>
        </button>
      ))}
      {rows.length > 8 && (
        <button type="button" onClick={() => setOpen((v) => !v)} className="w-full rounded-md border border-border bg-background/40 py-1 text-[0.7rem] font-semibold text-muted-foreground hover:text-ambient">
          {open ? "Show less" : `Show ${rows.length - 8} more`}
        </button>
      )}
    </div>
  );
}
