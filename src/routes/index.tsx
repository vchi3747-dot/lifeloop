import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { format } from "date-fns";
import { LayoutDashboard, ListChecks, AlarmClock, Heart, CalendarDays, Bell, X, Wallet, MessageCircle, Trash2, ChevronDown } from "lucide-react";
import { HamburgerMenu } from "@/components/HamburgerMenu";
import { useApp, useCurrencySymbol } from "@/lib/app-store";
import { getMe } from "@/lib/couple.functions";
import { ChatPanel } from "@/components/ChatPanel";
import { AddTaskDialog, type NewTask } from "@/components/AddTaskDialog";
import { AddWishDialog, type NewWish } from "@/components/AddWishDialog";
import { AddReminderDialog, type NewReminder } from "@/components/AddReminderDialog";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { listTasks, createTask, toggleTask, deleteTask as deleteTaskFn } from "@/lib/tasks.functions";
import { listReminders, createReminder, toggleReminder, deleteReminder as deleteReminderFn } from "@/lib/reminders.functions";
import { listWishes, createWish, updateWish, deleteWish as deleteWishFn } from "@/lib/wishes.functions";
import {
  listExpenses, createExpense, updateExpense as updateExpenseFn, deleteExpense as deleteExpenseFn,
  listBills, createBill, updateBill as updateBillFn, deleteBill as deleteBillFn,
  listBudgets, createBudget, updateBudget as updateBudgetFn, deleteBudget as deleteBudgetFn,
  listEmergency, createEmergency, updateEmergency as updateEmergencyFn, deleteEmergency as deleteEmergencyFn,
  listEmis, createEmi, updateEmi as updateEmiFn, deleteEmi as deleteEmiFn,
  listSettlements, createSettlement, deleteSettlement as deleteSettlementFn,
} from "@/lib/money.functions";
import { listCategories } from "@/lib/categories.functions";
import { AddExpenseDialog, type NewExpense } from "@/components/AddExpenseDialog";
import { AddBillDialog, type NewBill } from "@/components/AddBillDialog";
import { SettleBillDialog, type NewSettlement } from "@/components/SettleBillDialog";
import { AddSavingsDialog, type NewSavings } from "@/components/AddSavingsDialog";
import { AddEmiDialog, type NewEmi } from "@/components/AddEmiDialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { TimelinePanel } from "@/components/TimelinePanel";
import { CalendarPanel, type CalEvent } from "@/components/CalendarPanel";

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
type NotifEntity = "task" | "wish" | "reminder" | "message" | "other";
type Notif = { id: string; actor: string; text: string; at: string; entity?: NotifEntity };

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

const initialPartnerMessages: { id: string; from: string; preview: string; time: string }[] = [];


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

type TabId = "timeline" | "tasks" | "reminders" | "wishlist" | "money" | "calendar" | "chat";

const tabs: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "timeline", label: "Timeline", icon: LayoutDashboard },
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "tasks", label: "Tasks", icon: ListChecks },
  { id: "reminders", label: "Reminders", icon: AlarmClock },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "money", label: "Money", icon: Wallet },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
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
  const myName = me?.profile?.name?.trim() || "You";
  const hasPartnerName = !!(me?.partner?.name?.trim() || me?.profile?.partner_name?.trim());
  const partnerName = (me?.partner?.name?.trim() || me?.profile?.partner_name?.trim() || "Partner");
  const [activeTab, setActiveTab] = useState<TabId>("timeline");
  type MoneySection = "overview" | "expenses" | "bills" | "budget" | "emergency" | "emi";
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
  const [partnerMessages, setPartnerMessages] = useState(initialPartnerMessages);
  const [notifOpen, setNotifOpen] = useState(false);
  const markMessageRead = (id: string) => setPartnerMessages((current) => current.filter((m) => m.id !== id));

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
  const [notifications, setNotifications] = useState<Notif[]>([]);

  const pushNotif = (text: string) => {
    setNotifications((cur) => [
      { id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, actor: myName, text, at: new Date().toISOString() },
      ...cur,
    ].slice(0, 50));
  };

  // Realtime: stream couple notifications (e.g. partner's task changes) into the bell
  useEffect(() => {
    if (!coupleId) return;
    const channel = supabase
      .channel(`notifs:${coupleId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `couple_id=eq.${coupleId}` },
        (payload) => {
          const row = payload.new as { id: string; actor_id: string; message: string | null; created_at: string; entity?: string };
          const actor = row.actor_id === auth.user?.id ? myName : partnerName;
          const entity = (row.entity as NotifEntity | undefined) ?? "other";
          setNotifications((cur) => {
            if (cur.some((n) => n.id === row.id)) return cur;
            return [{ id: row.id, actor, text: row.message ?? "updated something", at: row.created_at, entity }, ...cur].slice(0, 50);
          });
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [coupleId, auth.user?.id, myName, partnerName]);

  // Chat unread indicator: count partner messages received while not viewing chat
  const [chatUnread, setChatUnread] = useState(0);
  useEffect(() => {
    if (!coupleId || !auth.user?.id) return;
    const ch = supabase
      .channel(`chat-unread:${coupleId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `couple_id=eq.${coupleId}` },
        (payload) => {
          const row = payload.new as { sender_id: string };
          if (row.sender_id === auth.user?.id) return;
          setChatUnread((c) => c + 1);
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [coupleId, auth.user?.id]);

  // Reset chat unread when user opens chat tab
  useEffect(() => {
    if (activeTab === "chat") setChatUnread(0);
  }, [activeTab]);


  const dismissNotif = (id: string) => setNotifications((cur) => cur.filter((n) => n.id !== id));
  const clearAllNotifs = () => setNotifications([]);


  const addTask = async (t: NewTask) => {
    try {
      await createTaskFn({ data: {
        title: t.title,
        details: t.details || null,
        priority: t.priority,
        ownerLabel: t.owner,
        dueDate: t.dueDate,
      } });
      qc.invalidateQueries({ queryKey: ["tasks", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to add task");
    }
  };
  const toggleTaskDone = async (id: string) => {
    const current = tasks.find((x) => x.id === id);
    if (!current) return;
    try {
      await toggleTaskFn({ data: { id, done: !current.done } });
      qc.invalidateQueries({ queryKey: ["tasks", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update task");
    }
  };
  const deleteTask = async (id: string) => {
    try {
      await deleteTaskFn2({ data: { id } });
      qc.invalidateQueries({ queryKey: ["tasks", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete task");
    }
  };
  const addDate = () => { setDates((current) => [...current, { id: `date-${Date.now()}`, day: "01", month: "Jan", title: "New date", location: "Set location", note: "Add details", dueInDays: 7 }]); pushNotif("added a calendar entry"); };
  const deleteDate = (id: string) => setDates((current) => current.filter((date) => date.id !== id));
  const addWish = async (w: NewWish) => {
    try {
      await createWishFn({ data: {
        title: w.title,
        details: w.details || null,
        priority: w.priority,
        dueDate: w.dueDate,
        isProduct: w.isProduct,
        financesArranged: w.financesArranged,
        price: w.price,
        saved: w.saved,
      } });
      qc.invalidateQueries({ queryKey: ["wishes", coupleId] });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to add wish"); }
  };
  const toggleWishDone = async (id: string) => {
    const current = wishes.find((x) => x.id === id); if (!current) return;
    try { await updateWishFn({ data: { id, done: !current.done } }); qc.invalidateQueries({ queryKey: ["wishes", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to update wish"); }
  };
  const deleteWish = async (id: string) => {
    try { await deleteWishFn2({ data: { id } }); qc.invalidateQueries({ queryKey: ["wishes", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to delete wish"); }
  };
  const updateWishSaved = async (id: string, value: string) => {
    const saved = Number(value) || 0;
    try { await updateWishFn({ data: { id, saved } }); qc.invalidateQueries({ queryKey: ["wishes", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to update wish"); }
  };
  const toggleWishFinances = async (id: string) => {
    const current = wishes.find((x) => x.id === id); if (!current) return;
    try { await updateWishFn({ data: { id, financesArranged: !current.financesArranged } }); qc.invalidateQueries({ queryKey: ["wishes", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to update wish"); }
  };
  const addReminder = async (r: NewReminder) => {
    try { await createReminderFn({ data: { title: r.title, dueDate: r.dueDate, leadDays: r.leadDays } }); qc.invalidateQueries({ queryKey: ["reminders", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to add reminder"); }
  };
  const toggleReminderDone = async (id: string) => {
    const current = reminders.find((x) => x.id === id); if (!current) return;
    try { await toggleReminderFn({ data: { id, done: !current.done } }); qc.invalidateQueries({ queryKey: ["reminders", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to update reminder"); }
  };
  const deleteReminder = async (id: string) => {
    try { await deleteReminderFn2({ data: { id } }); qc.invalidateQueries({ queryKey: ["reminders", coupleId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed to delete reminder"); }
  };
  const addNote = () => { setNotes((current) => [...current, { id: `note-${Date.now()}`, title: "New note", detail: "Add conversation detail" }]); pushNotif("added a vault note"); };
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
  const listEmergencyFn = useServerFn(listEmergency);
  const createEmergencyFn = useServerFn(createEmergency);
  const updateEmergencySrv = useServerFn(updateEmergencyFn);
  const deleteEmergencySrv = useServerFn(deleteEmergencyFn);
  const listEmisFn = useServerFn(listEmis);
  const createEmiFn = useServerFn(createEmi);
  const updateEmiSrv = useServerFn(updateEmiFn);
  const deleteEmiSrv = useServerFn(deleteEmiFn);
  const listSettlementsFn = useServerFn(listSettlements);
  const createSettlementFn = useServerFn(createSettlement);
  const deleteSettlementSrv = useServerFn(deleteSettlementFn);

  const { data: expensesData } = useQuery({ queryKey: ["expenses", coupleId], queryFn: () => listExpensesFn(), enabled: !!coupleId });
  const { data: billsData } = useQuery({ queryKey: ["bills", coupleId], queryFn: () => listBillsFn(), enabled: !!coupleId });
  const { data: budgetsData } = useQuery({ queryKey: ["budgets", coupleId], queryFn: () => listBudgetsFn(), enabled: !!coupleId });
  const { data: emergencyData } = useQuery({ queryKey: ["emergency", coupleId], queryFn: () => listEmergencyFn(), enabled: !!coupleId });
  const { data: emisData } = useQuery({ queryKey: ["emis", coupleId], queryFn: () => listEmisFn(), enabled: !!coupleId });
  const { data: settlementsData } = useQuery({ queryKey: ["settlements", coupleId], queryFn: () => listSettlementsFn(), enabled: !!coupleId });

  const expenses = useMemo(() => (expensesData?.expenses ?? []).map((r: any) => ({
    id: r.id, itemName: r.item_name ?? "", category: r.category ?? "", amount: Number(r.amount) || 0,
    paidBy: r.paid_by_label ?? "Both", note: r.notes ?? "", spentOn: r.spent_on as string,
  })), [expensesData]);
  const listCategoriesFn = useServerFn(listCategories);
  const { data: categoriesData } = useQuery({ queryKey: ["categories", coupleId], queryFn: () => listCategoriesFn(), enabled: !!coupleId });
  const categoryNames = useMemo(() => (categoriesData?.categories ?? []).map((c: any) => c.name as string), [categoriesData]);
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [billDialogOpen, setBillDialogOpen] = useState(false);
  const [settleDialogOpen, setSettleDialogOpen] = useState(false);
  const [savingsDialogOpen, setSavingsDialogOpen] = useState(false);
  const [emiDialogOpen, setEmiDialogOpen] = useState(false);
  const [expensesView, setExpensesView] = useState<"month" | "year">("month");
  const bills = useMemo(() => (billsData?.bills ?? []).map((r: any) => ({
    id: r.id, title: r.title ?? "", amount: Number(r.amount) || 0,
    sarahShare: Math.round((Number(r.share_a) || 0) * 100),
    adamShare: Math.round((Number(r.share_b) || 0) * 100),
    dueDay: r.due_day != null ? String(r.due_day) : "1",
    paidBy: r.paid_by_label ?? "Both",
  })), [billsData]);
  const budgets = useMemo(() => (budgetsData?.budgets ?? []).map((r: any) => ({
    id: r.id, category: r.category ?? "", planned: Number(r.planned) || 0, spent: Number(r.spent) || 0,
  })), [budgetsData]);
  const emergency = useMemo(() => (emergencyData?.emergency ?? []).map((r: any) => ({
    id: r.id,
    kind: (r.kind ?? "savings") as "savings" | "insurance",
    holder: r.holder_label ?? "",
    amount: Number(r.amount) || 0,
    target: Number(r.target) || 0,
    note: r.note ?? "",
    whereHeld: r.where_held ?? "",
    withdrawDays: r.withdraw_days != null ? Number(r.withdraw_days) : null,
    claimDate: r.claim_date ?? null,
    policyNumber: r.policy_number ?? "",
  })), [emergencyData]);
  const settlements = useMemo(() => (settlementsData?.settlements ?? []).map((r: any) => ({
    id: r.id, fromLabel: r.from_label, toLabel: r.to_label,
    amount: Number(r.amount) || 0, settledOn: r.settled_on as string, note: r.note ?? "",
  })), [settlementsData]);
  const emis = useMemo(() => (emisData?.emis ?? []).map((r: any) => ({
    id: r.id, title: r.title ?? "", monthly: Number(r.monthly) || 0,
    remaining: Number(r.remaining_months) || 0,
    nextDue: r.next_due ?? "",
    owner: r.owner_label ?? "Both",
  })), [emisData]);

  useEffect(() => {
    if (!coupleId) return;
    const tables: { table: string; key: string }[] = [
      { table: "expenses", key: "expenses" },
      { table: "bills", key: "bills" },
      { table: "budgets", key: "budgets" },
      { table: "emergency_funds", key: "emergency" },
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
    try { await updateExpenseSrv({ data: patch }); qc.invalidateQueries({ queryKey: ["expenses", coupleId] }); }
    catch (e) { onErr(e, "Failed to update expense"); }
  };
  const addExpense = async (e: NewExpense) => {
    try {
      await createExpenseFn({ data: { itemName: e.itemName, category: e.category, amount: e.amount, paidByLabel: e.paidBy, notes: e.notes || undefined, spentOn: e.spentOn } });
      qc.invalidateQueries({ queryKey: ["expenses", coupleId] });
      toast.success("Expense added");
    } catch (err) { onErr(err, "Failed to add expense"); }
  };
  const deleteExpense = async (id: string) => {
    try { await deleteExpenseSrv({ data: { id } }); qc.invalidateQueries({ queryKey: ["expenses", coupleId] }); }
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
    try { await updateBillSrv({ data: patch }); qc.invalidateQueries({ queryKey: ["bills", coupleId] }); }
    catch (e) { onErr(e, "Failed to update bill"); }
  };
  const addBill = async (b: NewBill) => {
    try {
      await createBillFn({ data: { title: b.title, amount: b.amount, shareA: b.shareA, shareB: b.shareB, paidByLabel: b.paidBy } });
      qc.invalidateQueries({ queryKey: ["bills", coupleId] });
      toast.success("Bill added");
    } catch (e) { onErr(e, "Failed to add bill"); }
  };
  const addSettlement = async (s: NewSettlement) => {
    try {
      await createSettlementFn({ data: { fromLabel: s.fromLabel, toLabel: s.toLabel, amount: s.amount, settledOn: s.settledOn, note: s.note || undefined } });
      qc.invalidateQueries({ queryKey: ["settlements", coupleId] });
      toast.success("Settlement recorded");
    } catch (e) { onErr(e, "Failed to record settlement"); }
  };
  const deleteSettlement = async (id: string) => {
    try { await deleteSettlementSrv({ data: { id } }); qc.invalidateQueries({ queryKey: ["settlements", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete settlement"); }
  };
  const deleteBill = async (id: string) => {
    try { await deleteBillSrv({ data: { id } }); qc.invalidateQueries({ queryKey: ["bills", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete bill"); }
  };

  const updateBudget = async (id: string, field: "category" | "planned" | "spent", value: string) => {
    const patch: any = { id };
    if (field === "category") patch.category = value;
    else patch[field] = Number(value) || 0;
    try { await updateBudgetSrv({ data: patch }); qc.invalidateQueries({ queryKey: ["budgets", coupleId] }); }
    catch (e) { onErr(e, "Failed to update budget"); }
  };
  const addBudget = async () => {
    try { await createBudgetFn({ data: {} }); qc.invalidateQueries({ queryKey: ["budgets", coupleId] }); }
    catch (e) { onErr(e, "Failed to add budget"); }
  };
  const deleteBudget = async (id: string) => {
    try { await deleteBudgetSrv({ data: { id } }); qc.invalidateQueries({ queryKey: ["budgets", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete budget"); }
  };

  const updateEmergency = async (id: string, field: "holder" | "amount" | "target" | "note", value: string) => {
    const patch: any = { id };
    if (field === "holder") patch.holderLabel = value;
    else if (field === "note") patch.note = value;
    else patch[field] = Number(value) || 0;
    try { await updateEmergencySrv({ data: patch }); qc.invalidateQueries({ queryKey: ["emergency", coupleId] }); }
    catch (e) { onErr(e, "Failed to update emergency fund"); }
  };
  const addEmergency = async (s: NewSavings) => {
    try {
      await createEmergencyFn({ data: {
        kind: s.kind, holderLabel: s.holderLabel, amount: s.amount, target: s.target,
        whereHeld: s.whereHeld || undefined,
        withdrawDays: s.withdrawDays,
        claimDate: s.claimDate ?? null,
        policyNumber: s.policyNumber || undefined,
        note: s.note || undefined,
      } });
      qc.invalidateQueries({ queryKey: ["emergency", coupleId] });
      toast.success(`${s.kind === "insurance" ? "Insurance" : "Savings"} added`);
    } catch (e) { onErr(e, "Failed to add"); }
  };
  const deleteEmergency = async (id: string) => {
    try { await deleteEmergencySrv({ data: { id } }); qc.invalidateQueries({ queryKey: ["emergency", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete emergency fund"); }
  };

  const updateEmi = async (id: string, field: "title" | "monthly" | "remaining" | "nextDue" | "owner", value: string) => {
    const patch: any = { id };
    if (field === "title") patch.title = value;
    else if (field === "monthly") patch.monthly = Number(value) || 0;
    else if (field === "remaining") patch.remainingMonths = Math.max(0, Math.floor(Number(value) || 0));
    else if (field === "nextDue") patch.nextDue = value || null;
    else patch.ownerLabel = value;
    try { await updateEmiSrv({ data: patch }); qc.invalidateQueries({ queryKey: ["emis", coupleId] }); }
    catch (e) { onErr(e, "Failed to update EMI"); }
  };
  const addEmi = async (e: NewEmi) => {
    try {
      await createEmiFn({ data: { title: e.title, monthly: e.monthly, remainingMonths: e.remainingMonths, nextDue: e.nextDue, ownerLabel: e.ownerLabel } });
      qc.invalidateQueries({ queryKey: ["emis", coupleId] });
      toast.success("EMI added");
    } catch (err) { onErr(err, "Failed to add EMI"); }
  };
  const payEmiThisTerm = async (id: string) => {
    const emi = emis.find((x) => x.id === id); if (!emi) return;
    const next = emi.nextDue ? new Date(emi.nextDue) : new Date();
    next.setMonth(next.getMonth() + 1);
    const remaining = Math.max(0, emi.remaining - 1);
    try {
      await updateEmiSrv({ data: { id, remainingMonths: remaining, nextDue: next.toISOString().slice(0,10) } });
      qc.invalidateQueries({ queryKey: ["emis", coupleId] });
      toast.success("Marked paid for this term");
    } catch (e) { onErr(e, "Failed to update EMI"); }
  };
  const deleteEmi = async (id: string) => {
    try { await deleteEmiSrv({ data: { id } }); qc.invalidateQueries({ queryKey: ["emis", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete EMI"); }
  };

  const monthlyTotal = expenses.reduce((s, e) => s + e.amount, 0) + bills.reduce((s, b) => s + b.amount, 0) + emis.reduce((s, e) => s + e.monthly, 0);
  const emergencyTotal = emergency.reduce((s, e) => s + e.amount, 0);

  const upcomingReminders = useMemo(() => {
    return reminders
      .filter((r) => !r.done)
      .map((r) => ({ id: r.id, type: "Reminder" as const, title: r.title, dueInDays: daysUntil(r.dueDate) ?? 0, leadTime: r.leadDays }))
      .filter((r) => r.dueInDays <= (r.leadTime ?? 0));
  }, [reminders]);



  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground console-grid pb-24 md:pb-0">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <header className="rise-in flex flex-col gap-5 border-b border-border pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-4xl font-light tracking-normal text-foreground sm:text-5xl lg:text-6xl">
                {hasPartnerName ? (
                  <>{myName} & {partnerName}</>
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

              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-expanded={notifOpen}
                aria-label="Toggle notifications"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-console/70 text-foreground transition-colors hover:border-ambient/45 hover:text-ambient focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <Bell className="h-5 w-5" />
                {(() => {
                  const partnerNotifs = notifications.filter((n) => n.actor !== myName).length;
                  const total = partnerMessages.length + upcomingReminders.length + partnerNotifs;
                  return total > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ambient px-1 text-[0.65rem] font-semibold text-background shadow-glow animate-pulse">
                      {total}
                    </span>
                  ) : null;
                })()}
              </button>
              <HamburgerMenu coupleId={coupleId} />
            </div>
          </div>
        </header>

        {notifOpen && (
          <NotificationsPanel
            onClose={() => setNotifOpen(false)}
            messages={partnerMessages}
            reminders={upcomingReminders}
            onMarkRead={markMessageRead}
            notifications={notifications}
            myName={myName}
            onNavigate={(tab) => { setActiveTab(tab); setNotifOpen(false); }}
            onDismiss={dismissNotif}
            onClearAll={clearAllNotifs}
          />
        )}


        <nav className="rise-in sticky top-3 z-20 hidden rounded-2xl border border-border bg-console/85 p-2 shadow-console backdrop-blur md:block" aria-label="Dashboard navigation" style={{ animationDelay: "40ms" }}>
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
                  {item.id === "chat" && chatUnread > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-ambient shadow-glow" />
                  )}
                </button>
              );

            })}
          </div>
        </nav>

        <div className="flex flex-col gap-4">

          {activeTab === "chat" && (
            <ChatPanel
              myId={auth.user?.id}
              myName={myName}
              partnerName={partnerName}
              coupleId={me?.couple?.id}
              active={me?.couple?.status === "active"}
            />
          )}

          {activeTab === "timeline" && (
            <TimelinePanel coupleId={coupleId} myId={auth.user?.id} myName={myName} partnerName={partnerName} />
          )}


          {activeTab === "tasks" && (<section id="tasks" className="scroll-mt-28 rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "130ms" }}>
            <div className="h-full rounded-xl border border-border bg-panel p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Action matrix</h2>
                <button type="button" onClick={() => setTaskDialogOpen(true)} className="rounded-md border border-ambient/35 bg-ambient-dim px-3 py-1.5 text-xs font-semibold text-ambient transition-colors hover:bg-ambient/15 focus:outline-none focus:ring-2 focus:ring-ring">Add</button>
              </div>
              <div className="flex flex-col gap-3">
                {sortedTasks.filter((t) => !t.done).map((task) => {
                  const d = daysUntil(task.dueDate);
                  const urgent = d !== null && d <= 1;
                  return (
                    <div key={task.id} className="group flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors hover:bg-panel-hover">
                      <Checkbox checked={task.done} onCheckedChange={() => toggleTaskDone(task.id)} className="mt-1" aria-label="Mark task done" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="block text-sm text-panel-foreground">{task.title}</p>
                          <PriorityBadge p={task.priority} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">Owner: {task.owner}</p>
                        {task.details && <p className="mt-2 text-xs text-muted-foreground">{task.details}</p>}
                        {task.dueDate ? (
                          <p className={`mt-1 text-xs tabular-nums ${urgent ? "text-ambient" : "text-muted-foreground"}`}>
                            Due {format(new Date(task.dueDate), "PPP")} · {d === 0 ? "today" : d === 1 ? "tomorrow" : d! < 0 ? `${Math.abs(d!)} day(s) overdue` : `${d} days left`}
                          </p>
                        ) : (
                          <p className="mt-1 text-xs text-muted-foreground">No due date</p>
                        )}
                        <p className="mt-2 text-right text-[0.7rem] text-muted-foreground">Added by {task.addedBy}</p>
                      </div>
                      <DeleteButton onConfirm={() => deleteTask(task.id)} label="Delete task" itemName={task.title} />
                    </div>
                  );
                })}
                {sortedTasks.filter((t) => !t.done).length === 0 && <p className="text-sm text-muted-foreground">No open tasks. Tap Add to create one.</p>}
              </div>

              {tasks.some((t) => t.done) && (
                <div className="mt-6 border-t border-border pt-4">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Completed tasks</h3>
                  <div className="flex flex-col gap-2">
                    {tasks.filter((t) => t.done).map((task) => (
                      <CompletedRow
                        key={task.id}
                        title={task.title}
                        addedBy={task.addedBy}
                        onToggle={() => toggleTaskDone(task.id)}
                        onDelete={() => deleteTask(task.id)}
                        deleteLabel="Delete task"
                      >
                        {task.details && <p className="text-xs text-muted-foreground">{task.details}</p>}
                        <p className="text-xs text-muted-foreground">Owner: {task.owner} · Priority: {task.priority}</p>
                        {task.dueDate && <p className="text-xs text-muted-foreground">Was due {format(new Date(task.dueDate), "PPP")}</p>}
                      </CompletedRow>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>)}


          {activeTab === "reminders" && (<section id="reminders" className="scroll-mt-28 rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "160ms" }}>
            <div className="h-full rounded-xl border border-border bg-panel p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Reminder queue</h2>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setReminderDialogOpen(true)} className="rounded-md border border-ambient/35 bg-ambient-dim px-3 py-1.5 text-xs font-semibold text-ambient transition-colors hover:bg-ambient/15 focus:outline-none focus:ring-2 focus:ring-ring">Add</button>
                </div>
              </div>
              <div className="space-y-3">
                {reminders.filter((r) => !r.done).map((r) => {
                  const d = daysUntil(r.dueDate);
                  const urgent = d !== null && d <= (r.leadDays ?? 0);
                  return (
                    <div key={r.id} className="flex items-start gap-3 rounded-lg border border-border bg-background/35 p-3">
                      <Checkbox checked={r.done} onCheckedChange={() => toggleReminderDone(r.id)} className="mt-1" aria-label="Mark reminder done" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-panel-foreground">{r.title}</p>
                        <p className={`mt-1 text-xs tabular-nums ${urgent ? "text-ambient" : "text-muted-foreground"}`}>
                          Due {format(new Date(r.dueDate), "PPP")} · {d === 0 ? "today" : d! < 0 ? `${Math.abs(d!)} day(s) overdue` : `${d} days left`} · alert {r.leadDays}d before
                        </p>
                        <p className="mt-2 text-right text-[0.7rem] text-muted-foreground">Added by {r.addedBy}</p>
                      </div>
                      <DeleteButton onConfirm={() => deleteReminder(r.id)} label="Delete reminder" itemName={r.title} />
                    </div>
                  );
                })}
                {reminders.filter((r) => !r.done).length === 0 && (
                  <p className="text-sm text-muted-foreground">No reminders yet. Tap Add to create one.</p>
                )}
              </div>

              {reminders.some((r) => r.done) && (
                <div className="mt-6 border-t border-border pt-4">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Completed reminders</h3>
                  <div className="flex flex-col gap-2">
                    {reminders.filter((r) => r.done).map((r) => (
                      <CompletedRow
                        key={r.id}
                        title={r.title}
                        addedBy={r.addedBy}
                        onToggle={() => toggleReminderDone(r.id)}
                        onDelete={() => deleteReminder(r.id)}
                        deleteLabel="Delete reminder"
                      >
                        <p className="text-xs text-muted-foreground">Was due {format(new Date(r.dueDate), "PPP")} · alert {r.leadDays}d before</p>
                      </CompletedRow>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>)}


          {activeTab === "wishlist" && (<section id="wishlist" className="scroll-mt-28 rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "180ms" }}>
            <div className="h-full rounded-xl border border-border bg-panel p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Shared wishlist</h2>
                <button type="button" onClick={() => setWishDialogOpen(true)} className="rounded-md border border-ambient/35 bg-ambient-dim px-3 py-1.5 text-xs font-semibold text-ambient transition-colors hover:bg-ambient/15 focus:outline-none focus:ring-2 focus:ring-ring">Add</button>
              </div>
              <div className="mt-1 grid gap-3">
                {wishes.filter((w) => !w.done).map((wish) => {
                  const d = daysUntil(wish.dueDate);
                  const pct = wish.isProduct && !wish.financesArranged && wish.price > 0
                    ? Math.min(100, Math.round((wish.saved / wish.price) * 100))
                    : null;
                  return (
                    <article key={wish.id} className="rounded-lg border border-border bg-background/35 p-3">
                      <div className="flex items-start gap-3">
                        <Checkbox checked={wish.done} onCheckedChange={() => toggleWishDone(wish.id)} className="mt-1" aria-label="Mark wish fulfilled" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm text-panel-foreground">{wish.title}</p>
                            <PriorityBadge p={wish.priority} />
                          </div>
                          {wish.details && <p className="text-xs text-muted-foreground">{wish.details}</p>}
                          {wish.dueDate && (
                            <p className="text-xs text-muted-foreground tabular-nums">
                              Due {format(new Date(wish.dueDate), "PPP")} · {d === 0 ? "today" : d! < 0 ? `${Math.abs(d!)} day(s) overdue` : `${d} days left`}
                            </p>
                          )}
                          {wish.isProduct && (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Product · {cur}{wish.price}</span>
                                <button type="button" onClick={() => toggleWishFinances(wish.id)} className={`rounded-full border px-2 py-0.5 text-[0.65rem] uppercase tracking-widest transition-colors ${wish.financesArranged ? "border-ambient/45 bg-ambient-dim text-ambient" : "border-border text-muted-foreground hover:border-ambient/35"}`}>
                                  {wish.financesArranged ? "Finances arranged" : "Not arranged"}
                                </button>
                              </div>
                              {!wish.financesArranged && wish.price > 0 && (
                                <>
                                  <div className="h-2 overflow-hidden rounded-full bg-background">
                                    <div className="h-full rounded-full bg-ambient shadow-glow" style={{ width: `${pct}%` }} />
                                  </div>
                                  <div className="flex items-center justify-between text-[0.7rem] text-muted-foreground tabular-nums">
                                    <span>{cur}{wish.saved} saved · {pct}%</span>
                                    <label className="flex items-center gap-1">Saved
                                      <input type="number" value={wish.saved} onChange={(e) => updateWishSaved(wish.id, e.target.value)} className="w-20 rounded-md border border-border bg-background/40 px-1 py-0.5 text-right text-foreground focus:outline-none focus:ring-2 focus:ring-ring" aria-label="Edit saved amount" />
                                    </label>
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                          <p className="pt-1 text-right text-[0.7rem] text-muted-foreground">Added by {wish.addedBy}</p>
                        </div>
                        <DeleteButton onConfirm={() => deleteWish(wish.id)} label="Delete wishlist item" itemName={wish.title} />
                      </div>
                    </article>
                  );
                })}
                {wishes.filter((w) => !w.done).length === 0 && <p className="text-sm text-muted-foreground">No active wishes. Tap Add to create one.</p>}
              </div>

              {wishes.some((w) => w.done) && (
                <div className="mt-6 border-t border-border pt-4">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Fulfilled wishes</h3>
                  <div className="flex flex-col gap-2">
                    {wishes.filter((w) => w.done).map((w) => (
                      <CompletedRow
                        key={w.id}
                        title={w.title}
                        addedBy={w.addedBy}
                        onToggle={() => toggleWishDone(w.id)}
                        onDelete={() => deleteWish(w.id)}
                        deleteLabel="Delete wishlist item"
                      >
                        {w.details && <p className="text-xs text-muted-foreground">{w.details}</p>}
                        <p className="text-xs text-muted-foreground">Priority: {w.priority}{w.isProduct ? ` · ${cur}${w.price}` : ""}</p>
                        {w.dueDate && <p className="text-xs text-muted-foreground">Was due {format(new Date(w.dueDate), "PPP")}</p>}
                      </CompletedRow>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>)}



          {activeTab === "money" && (<section id="money" className="scroll-mt-28 rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "200ms" }}>
            <div className="h-full rounded-xl border border-border bg-panel p-4 sm:p-6">
              <div className="mb-4 flex flex-col gap-1">
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Money manager</h2>
                <p className="text-xs text-muted-foreground">
                  Monthly outflow <span className="text-ambient tabular-nums">{cur}{monthlyTotal}</span> · Emergency reserve <span className="text-ambient tabular-nums">{cur}{emergencyTotal}</span>
                </p>
              </div>

              {/* Section pills */}
              <div className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {([
                  { id: "overview", label: "Overview" },
                  { id: "expenses", label: "Expenses" },
                  { id: "bills", label: "Bills" },
                  { id: "budget", label: "Budget" },
                  { id: "emergency", label: "Emergency" },
                  { id: "emi", label: "EMIs" },
                ] as { id: MoneySection; label: string }[]).map((s) => {
                  const active = moneySection === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setMoneySection(s.id)}
                      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors focus:outline-none focus:ring-2 focus:ring-ring ${
                        active
                          ? "border-ambient/45 bg-ambient-dim text-ambient"
                          : "border-border bg-background/30 text-muted-foreground hover:text-ambient"
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>

              {moneySection === "overview" && (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                  <MoneyStat label="Monthly out" value={`${cur}${monthlyTotal}`} hint={`${expenses.length + bills.length + emis.length} items`} onClick={() => setMoneySection("expenses")} />
                  <MoneyStat label="Bills" value={`${cur}${bills.reduce((s, b) => s + b.amount, 0)}`} hint={`${bills.length} active`} onClick={() => setMoneySection("bills")} />
                  <MoneyStat
                    label="Budget used"
                    value={`${(() => {
                      const planned = budgets.reduce((s, b) => s + b.planned, 0);
                      const spent = budgets.reduce((s, b) => s + b.spent, 0);
                      return planned ? Math.round((spent / planned) * 100) : 0;
                    })()}%`}
                    hint={`${budgets.length} categories`}
                    onClick={() => setMoneySection("budget")}
                  />
                  <MoneyStat
                    label="Emergency"
                    value={`${cur}${emergencyTotal}`}
                    hint={`of ${cur}${emergency.reduce((s, e) => s + e.target, 0)} goal`}
                    onClick={() => setMoneySection("emergency")}
                  />
                  <MoneyStat
                    label="EMI / month"
                    value={`${cur}${emis.reduce((s, e) => s + e.monthly, 0)}`}
                    hint={`${emis.length} loans`}
                    onClick={() => setMoneySection("emi")}
                  />
                  <MoneyStat
                    label="Per partner"
                    value={`${cur}${Math.round(monthlyTotal / 2)}`}
                    hint="50/50 split avg"
                  />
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
                  onDelete={deleteExpense}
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
                    <div className="space-y-2">
                      {bills.length === 0 && settled && (
                        <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                          All square. No bills pending — go grab a coffee together ☕
                        </p>
                      )}
                      {bills.length === 0 && !settled && (
                        <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">No bills yet.</p>
                      )}
                      {bills.map((b) => (
                        <div key={b.id} className="rounded-lg border border-border bg-background/35 p-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm text-panel-foreground truncate">{b.title}</p>
                              <p className="text-[0.7rem] text-muted-foreground">Paid by {b.paidBy}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold tabular-nums text-ambient">{cur}{b.amount.toFixed(2)}</span>
                              <DeleteButton onConfirm={() => deleteBill(b.id)} label="Delete bill" />
                            </div>
                          </div>
                          <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">{myName} {cur}{((b.amount * b.sarahShare) / 100).toFixed(2)} ({b.sarahShare}%) · {partnerName} {cur}{((b.amount * b.adamShare) / 100).toFixed(2)} ({b.adamShare}%)</p>
                        </div>
                      ))}
                    </div>
                    {settlements.length > 0 && (
                      <div className="mt-4">
                        <h4 className="mb-2 text-[0.7rem] font-semibold uppercase tracking-widest text-muted-foreground">Settlements</h4>
                        <div className="space-y-1">
                          {settlements.slice(0, 8).map((s) => (
                            <div key={s.id} className="flex items-center justify-between gap-2 rounded-md border border-border bg-background/35 px-2.5 py-1.5 text-xs">
                              <span className="text-muted-foreground tabular-nums">{new Date(s.settledOn).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}</span>
                              <span className="flex-1 truncate text-panel-foreground">{s.fromLabel} → {s.toLabel}{s.note ? ` · ${s.note}` : ""}</span>
                              <span className="font-semibold tabular-nums text-ambient">{cur}{s.amount.toFixed(2)}</span>
                              <DeleteButton onConfirm={() => deleteSettlement(s.id)} label="Delete settlement" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {moneySection === "budget" && (
                <div className="rounded-xl border border-border bg-background/30 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Budget planner</h3>
                    <button type="button" onClick={addBudget} className="rounded-md border border-ambient/35 bg-ambient-dim px-2.5 py-1 text-xs font-semibold text-ambient hover:bg-ambient/15">Add</button>
                  </div>
                  <div className="space-y-2">
                    {budgets.map((b) => {
                      const pct = b.planned > 0 ? Math.min(100, Math.round((b.spent / b.planned) * 100)) : 0;
                      const over = b.spent > b.planned;
                      return (
                        <div key={b.id} className="rounded-lg border border-border bg-background/35 p-2">
                          <div className="grid grid-cols-[1.2fr_0.7fr_0.7fr_auto] gap-2">
                            <EditableText value={b.category} onChange={(v) => updateBudget(b.id, "category", v)} className="text-sm text-panel-foreground" ariaLabel="Edit budget category" />
                            <EditableText value={String(b.planned)} onChange={(v) => updateBudget(b.id, "planned", v)} className="text-sm tabular-nums" ariaLabel="Planned" />
                            <EditableText value={String(b.spent)} onChange={(v) => updateBudget(b.id, "spent", v)} className={`text-sm tabular-nums ${over ? "text-destructive" : "text-ambient"}`} ariaLabel="Spent" />
                            <DeleteButton onConfirm={() => deleteBudget(b.id)} label="Delete budget" />
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background">
                            <div className={`h-full ${over ? "bg-destructive" : "bg-ambient shadow-glow"}`} style={{ width: `${pct}%` }} />
                          </div>
                          <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">{pct}% used · {cur}{Math.max(0, b.planned - b.spent)} left</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {moneySection === "emergency" && (
                <div className="rounded-xl border border-border bg-background/30 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Emergency funds</h3>
                    <button type="button" onClick={() => setSavingsDialogOpen(true)} className="rounded-md border border-ambient/35 bg-ambient-dim px-2.5 py-1 text-xs font-semibold text-ambient hover:bg-ambient/15">Add</button>
                  </div>
                  <div className="space-y-2">
                    {emergency.map((e) => {
                      const pct = e.target > 0 ? Math.min(100, Math.round((e.amount / e.target) * 100)) : 0;
                      return (
                        <div key={e.id} className="rounded-lg border border-border bg-background/35 p-2">
                          <div className="grid grid-cols-[1fr_0.8fr_0.8fr_auto] gap-2">
                            <EditableText value={e.holder} onChange={(v) => updateEmergency(e.id, "holder", v)} className="text-sm text-panel-foreground" ariaLabel="Holder" />
                            <EditableText value={String(e.amount)} onChange={(v) => updateEmergency(e.id, "amount", v)} className="text-sm tabular-nums text-ambient" ariaLabel="Amount" />
                            <EditableText value={String(e.target)} onChange={(v) => updateEmergency(e.id, "target", v)} className="text-sm tabular-nums text-muted-foreground" ariaLabel="Target" />
                            <DeleteButton onConfirm={() => deleteEmergency(e.id)} label="Delete emergency fund" />
                          </div>
                          <EditableText value={e.note} onChange={(v) => updateEmergency(e.id, "note", v)} className="mt-1 text-xs text-muted-foreground" ariaLabel="Note" />
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background">
                            <div className="h-full bg-ambient shadow-glow" style={{ width: `${pct}%` }} />
                          </div>
                          <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">{pct}% of target</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {moneySection === "emi" && (() => {
                const activeEmis = emis.filter((e) => e.remaining > 0);
                const completedEmis = emis.filter((e) => e.remaining <= 0);
                const renderEmi = (e: typeof emis[number]) => {
                  const dueDays = e.nextDue ? daysUntil(e.nextDue) : null;
                  const dueSoon = dueDays !== null && dueDays >= 0 && dueDays <= 5;
                  const overdue = dueDays !== null && dueDays < 0;
                  return (
                    <div key={e.id} className="rounded-lg border border-border bg-background/35 p-2">
                      <div className="grid grid-cols-[1.2fr_0.7fr_auto] gap-2">
                        <EditableText value={e.title} onChange={(v) => updateEmi(e.id, "title", v)} className="text-sm text-panel-foreground" ariaLabel="EMI title" />
                        <EditableText value={String(e.monthly)} onChange={(v) => updateEmi(e.id, "monthly", v)} className="text-sm tabular-nums text-ambient" ariaLabel="Monthly amount" />
                        <DeleteButton onConfirm={() => deleteEmi(e.id)} label="Delete EMI" />
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                        <label className="flex flex-col">Owner
                          <EditableText value={e.owner} onChange={(v) => updateEmi(e.id, "owner", v)} className="text-xs" ariaLabel="EMI owner" />
                        </label>
                        <label className="flex flex-col">Months left
                          <EditableText value={String(e.remaining)} onChange={(v) => updateEmi(e.id, "remaining", v)} className="text-xs tabular-nums" ariaLabel="Months remaining" />
                        </label>
                        <label className="flex flex-col">Next due
                          <EditableText value={e.nextDue} onChange={(v) => updateEmi(e.id, "nextDue", v)} className={`text-xs ${overdue ? "text-destructive" : dueSoon ? "text-ambient" : ""}`} ariaLabel="Next due" />
                        </label>
                      </div>
                      {e.remaining > 0 && (
                        <div className="mt-2 flex items-center justify-between gap-2">
                          {dueDays !== null && (
                            <span className={`text-[0.65rem] uppercase tracking-widest ${overdue ? "text-destructive" : dueSoon ? "text-ambient" : "text-muted-foreground"}`}>
                              {overdue ? `${Math.abs(dueDays)}d overdue` : dueDays === 0 ? "Due today" : `${dueDays}d to go`}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => payEmiThisTerm(e.id)}
                            className="ml-auto rounded-md border border-ambient/35 bg-ambient-dim px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-widest text-ambient hover:bg-ambient/15"
                          >
                            Paid this term
                          </button>
                        </div>
                      )}
                    </div>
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
          </section>)}





          {activeTab === "calendar" && (<section id="calendar" className="scroll-mt-28 rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "260ms" }}>
            <div className="rounded-xl border border-border bg-panel p-6">
              <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Calendar radar</h2>
                <button type="button" onClick={addDate} className="rounded-md border border-ambient/35 bg-ambient-dim px-3 py-1.5 text-xs font-semibold text-ambient transition-colors hover:bg-ambient/15 focus:outline-none focus:ring-2 focus:ring-ring">Add</button>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {dates.map((date) => (
                  <article key={date.id} className="flex items-start gap-4 rounded-lg border border-border bg-background/35 p-4 transition-colors hover:bg-panel-hover">
                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg border border-ambient/35 bg-ambient-dim text-ambient">
                      <span className="text-xs font-semibold uppercase tracking-widest">{date.month}</span>
                      <span className="text-2xl font-semibold tabular-nums">{date.day}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 grid max-w-36 grid-cols-[1fr_1.2fr] gap-2">
                        <EditableText value={date.month} onChange={(value: string) => updateDate(date.id, "month", value)} className="text-xs font-semibold uppercase tracking-widest text-muted-foreground" ariaLabel="Edit event month" />
                        <EditableText value={date.day} onChange={(value: string) => updateDate(date.id, "day", value)} className="text-xs font-semibold uppercase tracking-widest text-muted-foreground" ariaLabel="Edit event day" />
                      </div>
                      <EditableText value={date.title} onChange={(value: string) => updateDate(date.id, "title", value)} className="text-lg font-medium text-panel-foreground" ariaLabel="Edit event title" />
                      <EditableText value={date.location} onChange={(value: string) => updateDate(date.id, "location", value)} className="text-sm text-muted-foreground" ariaLabel="Edit event location" />
                      <EditableText value={date.note} onChange={(value: string) => updateDate(date.id, "note", value)} className="text-sm text-muted-foreground" ariaLabel="Edit event note" />
                      <EditableText value={String(date.dueInDays)} onChange={(value: string) => updateDate(date.id, "dueInDays", value)} className="mt-1 max-w-28 text-xs text-muted-foreground" ariaLabel="Edit event days remaining" />
                      
                    </div>
                    <DeleteButton onConfirm={() => deleteDate(date.id)} label="Delete calendar item" />
                  </article>
                ))}
              </div>
            </div>
          </section>)}

        </div>
      </section>

      <nav
        aria-label="Bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-console/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-console backdrop-blur md:hidden"
      >
        <ul className="mx-auto flex max-w-md items-stretch justify-between gap-1 overflow-x-auto">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <li key={item.id} className="flex-1">
                <button
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-pressed={active}
                  className={`relative flex w-full flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.14em] transition-colors focus:outline-none focus:ring-2 focus:ring-ring ${
                    active ? "bg-ambient-dim text-ambient" : "text-muted-foreground hover:bg-ambient-dim hover:text-ambient"
                  }`}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" aria-hidden />
                    {item.id === "chat" && chatUnread > 0 && (
                      <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-ambient shadow-glow" />
                    )}
                  </span>
                  <span>{item.label}</span>
                </button>

              </li>
            );
          })}

        </ul>
      </nav>
      <AddTaskDialog open={taskDialogOpen} onOpenChange={setTaskDialogOpen} onAdd={addTask} myName={myName} partnerName={partnerName} />
      <AddWishDialog open={wishDialogOpen} onOpenChange={setWishDialogOpen} onAdd={addWish} />
      <AddReminderDialog open={reminderDialogOpen} onOpenChange={setReminderDialogOpen} onAdd={addReminder} />
      <AddExpenseDialog open={expenseDialogOpen} onOpenChange={setExpenseDialogOpen} onAdd={addExpense} myName={myName} partnerName={partnerName} categories={categoryNames.length ? categoryNames : ["Other"]} />
      <AddBillDialog open={billDialogOpen} onOpenChange={setBillDialogOpen} onAdd={addBill} myName={myName} partnerName={partnerName} />
      <SettleBillDialog open={settleDialogOpen} onOpenChange={setSettleDialogOpen} onAdd={addSettlement} myName={myName} partnerName={partnerName} />
      <AddSavingsDialog open={savingsDialogOpen} onOpenChange={setSavingsDialogOpen} onAdd={addEmergency} myName={myName} partnerName={partnerName} />
      <AddEmiDialog open={emiDialogOpen} onOpenChange={setEmiDialogOpen} onAdd={addEmi} myName={myName} partnerName={partnerName} />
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


type ReminderItem = { id: string; type: string; title: string; dueInDays: number; leadTime: number | null };
type PartnerMessage = { id: string; from: string; preview: string; time: string };

function NotificationsPanel({
  onClose,
  messages,
  reminders,
  onMarkRead,
  notifications,
  myName,
  onNavigate,
  onDismiss,
  onClearAll,
}: {
  onClose: () => void;
  messages: PartnerMessage[];
  reminders: ReminderItem[];
  onMarkRead: (id: string) => void;
  notifications: Notif[];
  myName: string;
  onNavigate: (tab: TabId) => void;
  onDismiss: (id: string) => void;
  onClearAll: () => void;
}) {
  const partnerUpdates = notifications.filter((n) => n.actor !== myName);
  const yourActivity = notifications.filter((n) => n.actor === myName).slice(0, 5);
  const hasAny = messages.length > 0 || reminders.length > 0 || partnerUpdates.length > 0 || yourActivity.length > 0;
  const entityToTab = (e?: NotifEntity): TabId => {
    if (e === "task") return "tasks";
    if (e === "wish") return "wishlist";
    if (e === "reminder") return "reminders";
    if (e === "message") return "chat";
    return "timeline";
  };
  return (
    <div className="rise-in rounded-2xl border border-border bg-console/95 p-4 shadow-console backdrop-blur sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Inbox</h2>
        <div className="flex items-center gap-2">
          {hasAny && (
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-md border border-border bg-background/35 px-2 py-1 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground transition-colors hover:border-ambient/45 hover:text-ambient focus:outline-none focus:ring-2 focus:ring-ring"
            >
              Clear all
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Close notifications" className="rounded-md p-1 text-muted-foreground hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Unseen from partner</p>
          {messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">No new messages.</p>
          ) : (
            <ul className="space-y-2">
              {messages.map((m) => (
                <li key={m.id} className="flex items-start gap-3 rounded-lg border border-border bg-background/35 p-3">
                  <button
                    type="button"
                    onClick={() => { onMarkRead(m.id); onNavigate("chat"); }}
                    className="min-w-0 flex-1 text-left focus:outline-none"
                  >
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{m.from} · {m.time}</p>
                    <p className="mt-1 text-sm text-foreground">{m.preview}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkRead(m.id)}
                    aria-label="Dismiss"
                    className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Reminders due</p>
          {reminders.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing inside your lead windows.</p>
          ) : (
            <ul className="space-y-2">
              {reminders.map((r) => (
                <li key={r.id} className="rounded-lg border border-border bg-background/35 p-3">
                  <button
                    type="button"
                    onClick={() => onNavigate("reminders")}
                    className="w-full text-left focus:outline-none"
                  >
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{r.type}</p>
                    <p className="mt-1 text-sm text-foreground">{r.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{r.dueInDays === 0 ? "Due today" : `Due in ${r.dueInDays} days`}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Partner updates</p>
          {partnerUpdates.length === 0 ? (
            <p className="text-sm text-muted-foreground">No partner activity yet.</p>
          ) : (
            <ul className="space-y-2">
              {partnerUpdates.slice(0, 10).map((n) => (
                <li key={n.id} className="flex items-start gap-2 rounded-lg border border-border bg-background/35 p-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(entityToTab(n.entity))}
                    className="min-w-0 flex-1 text-left focus:outline-none"
                  >
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{n.actor} · {new Date(n.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                    <p className="mt-1 text-sm text-foreground">{n.text}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismiss(n.id)}
                    aria-label="Dismiss notification"
                    className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {yourActivity.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Your recent activity</p>
            <ul className="space-y-2">
              {yourActivity.map((n) => (
                <li key={n.id} className="flex items-start gap-2 rounded-lg border border-border bg-background/20 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">You · {new Date(n.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                    <p className="mt-1 text-sm text-foreground">{n.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDismiss(n.id)}
                    aria-label="Dismiss notification"
                    className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}


type ExpenseRow = { id: string; category: string; amount: number; paidBy: string; note: string; spentOn: string };
type BudgetRow = { id: string; category: string; planned: number; spent: number; period?: string };

function ExpensesView({
  expenses, budgets, view, setView, cur, onAdd, onDelete,
}: {
  expenses: ExpenseRow[];
  budgets: (BudgetRow & { period?: string })[];
  view: "month" | "year";
  setView: (v: "month" | "year") => void;
  cur: string;
  onAdd: () => void;
  onDelete: (id: string) => void;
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
  const total = currentExpenses.reduce((s, e) => s + e.amount, 0);
  const periodKey = view === "year" ? "yearly" : "monthly";
  const planned = (budgets as any[]).filter((b) => (b.period ?? "monthly") === periodKey).reduce((s, b) => s + (b.planned || 0), 0);
  const pct = planned > 0 ? Math.min(150, Math.round((total / planned) * 100)) : 0;
  const barColor = pct < 70 ? "bg-emerald-500" : pct <= 100 ? "bg-amber-500" : "bg-destructive";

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
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Spent in {periodLabel}</p>
            <p className="text-2xl font-light tabular-nums text-ambient">{cur}{total.toFixed(2)}</p>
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
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-background">
          <div className={`h-full ${barColor} transition-all`} style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
        <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">
          {planned > 0 ? <>{cur}{total.toFixed(0)} of {cur}{planned} planned · {pct}%</> : <>No {periodKey} budget set — plan one from the menu</>}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-background/30 p-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">{periodLabel}</h3>
        {currentExpenses.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">No expenses yet for this {view}.</p>
        ) : (
          <div className="space-y-2">
            {visible.map((e) => (
              <div key={e.id} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 rounded-lg border border-border bg-background/35 p-2.5">
                <div className="text-[0.65rem] uppercase tracking-widest text-muted-foreground tabular-nums">{new Date(e.spentOn).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}</div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-border bg-background/60 px-2 py-0.5 text-[0.65rem] uppercase tracking-widest text-muted-foreground">{e.category}</span>
                    <span className="text-xs text-muted-foreground truncate">{e.paidBy}</span>
                  </div>
                  {e.note && <p className="mt-0.5 truncate text-xs text-muted-foreground">{e.note}</p>}
                </div>
                <div className="text-sm font-semibold tabular-nums text-ambient">{cur}{e.amount.toFixed(2)}</div>
                <DeleteButton onConfirm={() => onDelete(e.id)} label="Delete expense" />
              </div>
            ))}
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
                    <ArchiveMonthList rows={rows} cur={cur} onDelete={onDelete} />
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

function ArchiveMonthList({ rows, cur, onDelete }: { rows: ExpenseRow[]; cur: string; onDelete: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const visible = open ? rows : rows.slice(0, 8);
  return (
    <div className="space-y-1.5 pb-2">
      {visible.map((e) => (
        <div key={e.id} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 rounded-md border border-border bg-background/40 p-2 text-xs">
          <span className="text-muted-foreground tabular-nums">{new Date(e.spentOn).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}</span>
          <span className="truncate"><span className="text-muted-foreground">{e.category}</span> · {e.paidBy}{e.note ? ` · ${e.note}` : ""}</span>
          <span className="font-semibold tabular-nums text-ambient">{cur}{e.amount.toFixed(2)}</span>
          <DeleteButton onConfirm={() => onDelete(e.id)} label="Delete expense" />
        </div>
      ))}
      {rows.length > 8 && (
        <button type="button" onClick={() => setOpen((v) => !v)} className="w-full rounded-md border border-border bg-background/40 py-1 text-[0.7rem] font-semibold text-muted-foreground hover:text-ambient">
          {open ? "Show less" : `Show ${rows.length - 8} more`}
        </button>
      )}
    </div>
  );
}
