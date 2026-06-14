import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import {
  Plus, ListChecks, BellRing, Heart, Wallet,
  Sparkles, CheckCircle2, TrendingUp, Clock, CalendarDays, Flame,
  ArrowRight, LayoutDashboard, Star, Cake, ShoppingCart,
} from "lucide-react";
import { useCurrencySymbol } from "@/lib/app-store";
import { listTasks } from "@/lib/tasks.functions";
import { listReminders } from "@/lib/reminders.functions";
import { listWishes } from "@/lib/wishes.functions";
import { listExpenses, listBills, listBudgets } from "@/lib/money.functions";
import { listHabits } from "@/lib/habits.functions";
import { listImportantDates } from "@/lib/dates.functions";
import { listNotifications } from "@/lib/notifications.functions";
import { listShoppingItems } from "@/lib/shopping.functions";
import { ShoppingListPanel } from "@/components/ShoppingListPanel";
import { supabase } from "@/integrations/supabase/client";


function countdownLabel(dateStr: string): string {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const date = new Date(dateStr + "T00:00:00");
  const diff = Math.round((date.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return "Today 🎉";
  if (diff === 1) return "Tomorrow";
  if (diff < 0) {
    const next = new Date(today.getFullYear(), date.getMonth(), date.getDate());
    if (next <= today) next.setFullYear(next.getFullYear() + 1);
    const nextDiff = Math.round((next.getTime() - today.getTime()) / 86400000);
    return `${nextDiff} Days`;
  }
  return `${diff} Days`;
}

function ImportantDatesCard({ coupleId, onNavigate, virtualDates }: { coupleId: string | undefined; onNavigate: (tab: string) => void; virtualDates: { id: string; title: string; date: string; category: string }[] }) {
  const { data } = useQuery({
    queryKey: ["important-dates", coupleId],
    queryFn: () => listImportantDates(),
    enabled: !!coupleId,
  });
  const sorted = useMemo(() => {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const real = ((data?.dates ?? []) as any[])
      .filter((d: any) => d.active !== false)
      .map((d: any) => {
        const date = new Date(d.date + "T00:00:00");
        const next = date <= now
          ? new Date(now.getFullYear() + 1, date.getMonth(), date.getDate())
          : date;
        return { ...d, nextDate: next };
      });
    const virt = virtualDates.map((d) => {
      const date = new Date(d.date + "T00:00:00");
      const next = date <= now
        ? new Date(now.getFullYear() + 1, date.getMonth(), date.getDate())
        : date;
      return { ...d, nextDate: next, active: true };
    });
    return [...real, ...virt]
      .sort((a: any, b: any) => a.nextDate.getTime() - b.nextDate.getTime())
      .slice(0, 3);
  }, [data, virtualDates]);

  if (sorted.length === 0) return null;

  const iconFor = (cat: string) => {
    const c = cat.toLowerCase();
    if (c.includes("birthday")) return Cake;
    if (c.includes("relationship") || c.includes("anniversary") || c.includes("engagement") || c.includes("wedding") || c.includes("proposal")) return Heart;
    return Star;
  };

  const countdownNumber = (dateStr: string): number => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const date = new Date(dateStr + "T00:00:00");
    const diff = Math.round((date.getTime() - today.getTime()) / 86400000);
    if (diff < 0) {
      const next = new Date(today.getFullYear(), date.getMonth(), date.getDate());
      if (next <= today) next.setFullYear(next.getFullYear() + 1);
      return Math.round((next.getTime() - today.getTime()) / 86400000);
    }
    return diff;
  };

  return (
    <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "185ms" }}>
      <div className="rounded-xl border border-border bg-panel p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            <Heart className="h-3.5 w-3.5 text-ambient" /> Countdowns
          </p>
          <button
            type="button"
            onClick={() => onNavigate("life")}
            className="flex items-center gap-1 rounded-md border border-border bg-background/40 px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground hover:text-ambient"
          >
            View all <ArrowRight className="h-3 w-3" />
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {sorted.map((d: any) => {
            const Icon = iconFor(d.category);
            const cd = countdownNumber(d.date);
            const today = new Date(); today.setHours(0, 0, 0, 0);
            const date = new Date(d.date + "T00:00:00");
            const isToday = date.getTime() === today.getTime();
            const isTomorrow = cd === 1 && !isToday;
            return (
              <div
                key={d.id}
                className={`relative overflow-hidden rounded-xl border ${isToday ? "border-ambient/50 bg-ambient-dim shadow-glow" : "border-border bg-background/35"} p-3 transition-colors hover:border-ambient/45`}
              >
                <div className="flex items-start justify-between">
                  <Icon className={`h-4 w-4 ${isToday ? "text-ambient" : "text-muted-foreground"}`} />
                </div>
                <div className={`mt-3 text-3xl font-bold tabular-nums tracking-tight ${isToday ? "text-ambient" : cd <= 7 ? "text-amber-400" : "text-foreground"}`}>
                  {isToday ? "🎉" : isTomorrow ? "1" : cd}
                </div>
                <p className={`text-[0.55rem] uppercase tracking-widest ${isToday ? "text-ambient" : "text-muted-foreground"}`}>
                  {isToday ? "Today!" : isTomorrow ? "day to go" : `${"days"}`}
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground truncate">{d.title}</p>
                {cd <= 7 && !isToday && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-400/40">
                    <div className="h-full bg-amber-400" style={{ width: `${Math.max(10, 100 - (cd / 7) * 100)}%` }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const d = new Date(iso); d.setHours(0, 0, 0, 0);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - t.getTime()) / 86400000);
}

type Priority = "Low" | "Medium" | "High";
type Task = { id: string; title: string; owner: string; details: string; priority: Priority; dueDate: string | null; done: boolean; addedBy: string };

type HomePanelProps = {
  myName: string;
  partnerName: string;
  coupleId: string | undefined;
  myId: string | undefined;
  streak: number;
  virtualDates: { id: string; title: string; date: string; category: string }[];
  onOpenAddTask: () => void;
  onOpenAddReminder: () => void;
  onOpenAddWish: () => void;
  onOpenAddExpense: () => void;
  onNavigate: (tab: string) => void;
};

export function HomePanel({
  myName, partnerName, coupleId, myId, streak, virtualDates,
  onOpenAddTask, onOpenAddReminder, onOpenAddWish, onOpenAddExpense,
  onNavigate,
}: HomePanelProps) {
  const cur = useCurrencySymbol();

  // Data fetching using existing react-query cache
  const listTasksFn = useServerFn(listTasks);
  const { data: tasksData } = useQuery({
    queryKey: ["tasks", coupleId],
    queryFn: () => listTasksFn(),
    enabled: !!coupleId,
  });
  const tasks: Task[] = useMemo(() => {
    const rows = tasksData?.tasks ?? [];
    return rows.map((r: any): Task => ({
      id: r.id, title: r.title, details: r.details ?? "",
      priority: (r.priority as Priority) ?? "Medium",
      owner: r.owner_label ?? "Both",
      dueDate: r.due_date ? new Date(r.due_date).toISOString() : null,
      done: !!r.done,
      addedBy: r.created_by === myId ? myName : partnerName,
    }));
  }, [tasksData, myId, myName, partnerName]);

  const listRemindersFn = useServerFn(listReminders);
  const { data: remindersData } = useQuery({
    queryKey: ["reminders", coupleId],
    queryFn: () => listRemindersFn(),
    enabled: !!coupleId,
  });
  const reminders = useMemo(() => {
    const rows = remindersData?.reminders ?? [];
    return rows.map((r: any) => ({
      id: r.id, title: r.title,
      dueDate: new Date(r.due_date).toISOString(),
      leadDays: r.lead_days ?? 1, done: !!r.done,
      addedBy: r.created_by === myId ? myName : partnerName,
    }));
  }, [remindersData, myId, myName, partnerName]);

  const listWishesFn = useServerFn(listWishes);
  const { data: wishesData } = useQuery({
    queryKey: ["wishes", coupleId],
    queryFn: () => listWishesFn(),
    enabled: !!coupleId,
  });
  const wishes = useMemo(() => {
    const rows = wishesData?.wishes ?? [];
    return rows.map((r: any) => ({ id: r.id, title: r.title, done: !!r.done }));
  }, [wishesData]);

  const listExpensesFn = useServerFn(listExpenses);
  const { data: expensesData } = useQuery({
    queryKey: ["expenses", coupleId],
    queryFn: () => listExpensesFn(),
    enabled: !!coupleId,
  });
  const expenses = useMemo(() => (expensesData?.expenses ?? []).map((r: any) => ({
    amount: Number(r.amount) || 0,
  })), [expensesData]);

  const listBillsFn = useServerFn(listBills);
  const { data: billsData } = useQuery({
    queryKey: ["bills", coupleId],
    queryFn: () => listBillsFn(),
    enabled: !!coupleId,
  });
  const bills = useMemo(() => (billsData?.bills ?? []).map((r: any) => ({
    amount: Number(r.amount) || 0,
  })), [billsData]);

  const listBudgetsFn = useServerFn(listBudgets);
  const { data: budgetsData } = useQuery({
    queryKey: ["budgets", coupleId],
    queryFn: () => listBudgetsFn(),
    enabled: !!coupleId,
  });
  const budgets = useMemo(() => (budgetsData?.budgets ?? []).map((r: any) => ({
    planned: Number(r.planned) || 0,
    spent: Number(r.spent) || 0,
  })), [budgetsData]);

  // Habits data for streaks
  const { data: habitsData } = useQuery({
    queryKey: ["habits", coupleId],
    queryFn: () => listHabits(),
    enabled: !!coupleId,
    refetchInterval: 30_000,
  });
  const habits = (habitsData?.habits ?? []) as any[];

  // Calculate user streak for a habit
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const streakForUser = (completions: Record<string, string[]> | null, userId: string): number => {
    const dates = completions?.[userId] ?? [];
    if (dates.length === 0) return 0;
    const sorted = [...new Set(dates)].sort().reverse();
    const today = todayStr();
    const startDate = sorted.includes(today) ? today : sorted[0];
    let streak = 0;
    let current = new Date(startDate + "T00:00:00");
    for (let i = 0; i < 365; i++) {
      const ds = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}-${String(current.getDate()).padStart(2, "0")}`;
      if (sorted.includes(ds)) { streak++; current.setDate(current.getDate() - 1); }
      else break;
    }
    return streak;
  };

  // Top 3 streaks
  const topStreaks = useMemo(() => {
    if (!myId) return [];
    return habits
      .map((h: any) => ({
        name: h.name,
        streak: streakForUser(h.completions ?? {}, myId),
      }))
      .filter((h: any) => h.streak > 0)
      .sort((a: any, b: any) => b.streak - a.streak)
      .slice(0, 3);
  }, [habits, myId]);

  // Shopping items for Home preview
  const { data: shoppingData } = useQuery({
    queryKey: ["shopping-items", coupleId],
    queryFn: () => listShoppingItems(),
    enabled: !!coupleId,
  });
  const shoppingItems = useMemo(() => {
    const rows = (shoppingData?.items ?? []) as any[];
    return rows.filter((i: any) => !i.checked).slice(0, 5);
  }, [shoppingData]);
  const shoppingTotal = useMemo(() => {
    const rows = (shoppingData?.items ?? []) as any[];
    return rows.filter((i: any) => !i.checked).length;
  }, [shoppingData]);

  // Notifications for activity feed
  const listNotifsFn = useServerFn(listNotifications);
  const { data: notifsData } = useQuery({
    queryKey: ["notifications", coupleId],
    queryFn: () => listNotifsFn(),
    enabled: !!coupleId,
  });
  const milestones = useMemo(() => {
    const notifs = (notifsData?.notifications ?? []) as any[];
    return notifs
      .filter((n: any) => n.action === "completed" || n.action === "fulfilled")
      .slice(0, 5);
  }, [notifsData]);

  // Computed values
  const pendingTasks = tasks.filter((t) => !t.done);
  const todayTasks = pendingTasks.filter((t) => {
    const d = daysUntil(t.dueDate);
    return d !== null && d <= 0;
  });
  const todayReminders = reminders.filter((r) => {
    const d = daysUntil(r.dueDate);
    return !r.done && d !== null && d <= r.leadDays && d >= 0;
  });
  const monthlyTotal = expenses.reduce((s, e) => s + e.amount, 0) + bills.reduce((s, b) => s + b.amount, 0);
  const openWishes = wishes.filter((w) => !w.done).length;
  const budgetPlanned = budgets.reduce((s, b) => s + b.planned, 0);
  const budgetSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const budgetPct = budgetPlanned > 0 ? Math.round((budgetSpent / budgetPlanned) * 100) : 0;

  const QuickActionBtn = ({ icon: Icon, label, onClick, color }: { icon: any; label: string; onClick: () => void; color?: string }) => (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 rounded-xl border border-border bg-background/40 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-ambient/45 hover:bg-ambient-dim hover:text-ambient"
    >
      <span className="rounded-full border border-ambient/30 bg-ambient-dim p-1.5">
        <Icon className="h-4 w-4 text-ambient" />
      </span>
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Quick Actions */}
      <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "40ms" }}>
        <div className="rounded-xl border border-border bg-panel p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Quick actions</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <QuickActionBtn icon={ListChecks} label="Add task" onClick={onOpenAddTask} />
            <QuickActionBtn icon={BellRing} label="Add reminder" onClick={onOpenAddReminder} />
            <QuickActionBtn icon={Heart} label="Add wish" onClick={onOpenAddWish} />
            <QuickActionBtn icon={Wallet} label="Add expense" onClick={onOpenAddExpense} />
          </div>
        </div>
      </section>

      {/* Today's Overview */}
      <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "70ms" }}>
        <div className="rounded-xl border border-border bg-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Today's overview</p>
            <span className="rounded-full border border-ambient/30 bg-ambient-dim px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-widest text-ambient">
              {format(new Date(), "EEEE, d MMM")}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div
              onClick={() => onNavigate("life")}
              className="cursor-pointer rounded-xl border border-border bg-background/35 p-3 transition-colors hover:border-ambient/45 hover:bg-ambient-dim"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
                  <ListChecks className="h-3.5 w-3.5 text-ambient" /> Tasks
                </span>
                <span className="text-lg font-semibold tabular-nums text-ambient">{todayTasks.length}</span>
              </div>
              <p className="mt-1 text-[0.7rem] text-muted-foreground">{pendingTasks.length} pending total</p>
            </div>
            <div
              onClick={() => onNavigate("life")}
              className="cursor-pointer rounded-xl border border-border bg-background/35 p-3 transition-colors hover:border-ambient/45 hover:bg-ambient-dim"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
                  <BellRing className="h-3.5 w-3.5 text-ambient" /> Reminders
                </span>
                <span className="text-lg font-semibold tabular-nums text-ambient">{todayReminders.length}</span>
              </div>
              <p className="mt-1 text-[0.7rem] text-muted-foreground">{openWishes} active wishes</p>
            </div>
            <div
              onClick={() => onNavigate("money")}
              className="cursor-pointer rounded-xl border border-border bg-background/35 p-3 transition-colors hover:border-ambient/45 hover:bg-ambient-dim"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
                  <Wallet className="h-3.5 w-3.5 text-ambient" /> Spending
                </span>
                <span className="text-lg font-semibold tabular-nums text-ambient">{cur}{monthlyTotal}</span>
              </div>
              <p className="mt-1 text-[0.7rem] text-muted-foreground">{budgetPct}% of budget used</p>
            </div>
          </div>
        </div>
      </section>

      {/* Couple Activity Feed */}
      <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "100ms" }}>
        <div className="rounded-xl border border-border bg-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Recent activity</p>
            <button
              type="button"
              onClick={() => onNavigate("life")}
              className="flex items-center gap-1 rounded-md border border-border bg-background/40 px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground hover:text-ambient"
            >
              View all <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          {milestones.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center">
              <Sparkles className="mx-auto mb-2 h-5 w-5 text-ambient" />
              <p className="text-sm text-muted-foreground">No milestones yet. Complete tasks or fulfill wishes to build your story together.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {milestones.map((n: any) => (
                <div key={n.id} className="flex items-start gap-3 rounded-lg border border-border bg-background/35 p-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-ambient bg-ambient">
                    <CheckCircle2 className="h-3 w-3 text-ambient-foreground" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-foreground">
                      <span className={`font-semibold ${n.actor_id === myId ? "text-ambient" : "text-emerald-400"}`}>
                        {n.actor_id === myId ? myName : partnerName}
                      </span>{" "}
                      {n.message}
                    </p>
                    <p className="mt-0.5 text-[0.6rem] uppercase tracking-widest text-muted-foreground">
                      {format(new Date(n.created_at), "HH:mm")} · {n.entity}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Money Snapshot */}
      <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "130ms" }}>
        <div className="rounded-xl border border-border bg-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Money snapshot</p>
            <button
              type="button"
              onClick={() => onNavigate("money")}
              className="flex items-center gap-1 rounded-md border border-border bg-background/40 px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground hover:text-ambient"
            >
              Full view <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-background/35 p-3">
              <p className="text-[0.55rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Monthly spend</p>
              <p className="mt-1 text-lg font-light tabular-nums text-ambient">{cur}{monthlyTotal}</p>
            </div>
            <div className="rounded-xl border border-border bg-background/35 p-3">
              <p className="text-[0.55rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Budget used</p>
              <p className="mt-1 text-lg font-light tabular-nums text-ambient">{budgetPct}%</p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-background">
                <div
                  className={`h-full rounded-full ${budgetPct > 100 ? "bg-destructive" : "bg-ambient"}`}
                  style={{ width: `${Math.min(100, budgetPct)}%` }}
                />
              </div>
            </div>
            <div className="rounded-xl border border-border bg-background/35 p-3">
              <p className="text-[0.55rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Tasks done</p>
              <p className="mt-1 text-lg font-light tabular-nums text-ambient">
                {tasks.filter((t) => t.done).length}/{tasks.length}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/35 p-3">
              <p className="text-[0.55rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Wishes</p>
              <p className="mt-1 text-lg font-light tabular-nums text-ambient">{openWishes} open</p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Streaks */}
      {topStreaks.length > 0 && (
        <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "180ms" }}>
          <div className="rounded-xl border border-border bg-panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                <Flame className="h-3.5 w-3.5 text-ambient" /> Active streaks
              </p>
              <button
                type="button"
                onClick={() => onNavigate("life")}
                className="flex items-center gap-1 rounded-md border border-border bg-background/40 px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground hover:text-ambient"
              >
                View all <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <div className="space-y-2">
              {topStreaks.map((h: any) => (
                <div key={h.name} className="flex items-center justify-between rounded-lg border border-border bg-background/35 px-3 py-2">
                  <span className="text-sm text-foreground">{h.name}</span>
                  <span className="flex items-center gap-1.5 rounded-full bg-ambient-dim px-2.5 py-0.5 text-[0.65rem] font-semibold tabular-nums text-ambient">
                    <Flame className="h-3 w-3" /> {h.streak}d
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Shopping List */}
      {coupleId && shoppingTotal > 0 && (
        <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "183ms" }}>
          <div className="rounded-xl border border-border bg-panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                <ShoppingCart className="h-3.5 w-3.5 text-ambient" /> Shopping list
              </p>
              <span className="rounded-full border border-ambient/30 bg-ambient-dim px-2 py-0.5 text-[0.55rem] font-semibold tabular-nums text-ambient">
                {shoppingTotal} items
              </span>
            </div>
            <ShoppingListPanel
              coupleId={coupleId}
              myId={myId}
              myName={myName}
              partnerName={partnerName}
            >
              <button
                type="button"
                className="w-full cursor-pointer"
              >
                <div className="space-y-1.5">
                  {shoppingItems.map((item: any) => (
                    <div key={item.id} className="flex items-center gap-2 rounded-lg border border-border bg-background/35 px-2.5 py-1.5">
                      <span className="h-3.5 w-3.5 shrink-0 rounded border border-border" />
                      <span className="text-sm text-foreground">{item.title}</span>
                      <span className="ml-auto text-[0.6rem] text-muted-foreground tabular-nums">
                        {item.quantity}× {item.unit}
                      </span>
                    </div>
                  ))}
                  {shoppingTotal > 5 && (
                    <p className="text-center text-xs text-muted-foreground">
                      +{shoppingTotal - 5} more items
                    </p>
                  )}
                </div>
              </button>
            </ShoppingListPanel>
          </div>
        </section>
      )}

      {/* Upcoming Important Dates */}
      <ImportantDatesCard coupleId={coupleId} onNavigate={onNavigate} virtualDates={virtualDates} />

      {/* Relationship Streak Card */}
      <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "190ms" }}>
        <div className="rounded-xl border border-border bg-gradient-to-br from-ambient/5 to-transparent p-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-ambient" fill="currentColor" />
              <span className="text-2xl font-light tabular-nums text-ambient">{streak}</span>
              <span className="text-xs text-muted-foreground">days together</span>
            </div>
            <div className="h-8 w-px bg-border/60" />
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              <span className="text-sm text-muted-foreground">
                {myName} & {partnerName}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
