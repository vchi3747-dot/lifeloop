import { useState, useMemo, useCallback, useEffect, useRef, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  LayoutDashboard, ListChecks, AlarmClock, Heart, CalendarDays, Flame, Star,
  Trash2, ChevronDown, Plus,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { TimelinePanel } from "@/components/TimelinePanel";
import { CalendarPanel, type CalEvent } from "@/components/CalendarPanel";
import { HabitTracker } from "@/components/HabitTracker";
import { TaskDetailDialog } from "@/components/TaskDetailDialog";
import { ReminderDetailDialog } from "@/components/ReminderDetailDialog";
import { WishDetailDialog } from "@/components/WishDetailDialog";
import { updateTask } from "@/lib/tasks.functions";
import { updateReminder } from "@/lib/reminders.functions";
import { updateWish } from "@/lib/wishes.functions";
import { ImportantDatesSection, type ImportantDate } from "@/components/ImportantDatesSection";
import { createImportantDate, updateImportantDate, deleteImportantDate } from "@/lib/dates.functions";
import { useSwipeSubTabs } from "@/hooks/use-swipe-sub-tabs";

type Priority = "Low" | "Medium" | "High";
export type Task = { id: string; title: string; owner: string; details: string; priority: Priority; dueDate: string | null; done: boolean; addedBy: string; updatedAt: string | null };
export type Wish = { id: string; title: string; details: string; priority: Priority; dueDate: string | null; isProduct: boolean; financesArranged: boolean; price: number; saved: number; done: boolean; addedBy: string };
export type Reminder = { id: string; title: string; dueDate: string; leadDays: number; done: boolean; addedBy: string };
export type Emi = { id: string; title: string; monthly: number; remaining: number; nextDue: string; owner: string };
export type Bill = { id: string; title: string; amount: number; sarahShare: number; adamShare: number; dueDay: string; paidBy: string };

type LifeSubTab = "timeline" | "tasks" | "habits" | "reminders" | "importantdates" | "wishlist" | "calendar";

const SUB_TABS: { id: LifeSubTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "timeline", label: "Timeline", icon: LayoutDashboard },
  { id: "tasks", label: "Tasks", icon: ListChecks },
  { id: "habits", label: "Habits", icon: Flame },
  { id: "reminders", label: "Reminders", icon: AlarmClock },
  { id: "importantdates", label: "Dates", icon: Star },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
];

function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const d = new Date(iso); d.setHours(0, 0, 0, 0);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - t.getTime()) / 86400000);
}

type LifePanelProps = {
  myName: string;
  partnerName: string;
  coupleId: string | undefined;
  myId: string | undefined;
  partnerId: string | undefined | null;
  cur: string;
  tasks: Task[];
  wishes: Wish[];
  reminders: Reminder[];
  emis: Emi[];
  bills: Bill[];
  importantDates: ImportantDate[];
  virtualDates: { id: string; title: string; date: string; category: string }[];
  targetSubTab?: string | null;
  onClearTargetSubTab?: () => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onToggleWish: (id: string) => void;
  onDeleteWish: (id: string) => void;
  onToggleWishFinances: (id: string) => void;
  onUpdateWishSaved: (id: string, value: string) => void;
  onOpenAddTask: () => void;
  onOpenAddReminder: () => void;
  onOpenAddWish: () => void;
  onOpenAddTaskWithDate: (date: Date) => void;
  onOpenAddReminderWithDate: (date: Date) => void;
};

export function LifePanel(props: LifePanelProps) {
  const {
    myName, partnerName, coupleId, myId, partnerId, cur,
  tasks, wishes, reminders, emis, bills,
  onToggleTask, onDeleteTask,
  onToggleReminder, onDeleteReminder,
  onToggleWish, onDeleteWish, onToggleWishFinances, onUpdateWishSaved,
  onOpenAddTask, onOpenAddReminder, onOpenAddWish,
  onOpenAddTaskWithDate, onOpenAddReminderWithDate,
  importantDates, virtualDates,
  } = props;

  const [activeSubTab, setActiveSubTab] = useState<LifeSubTab>(
    (props.targetSubTab as LifeSubTab) ?? "timeline",
  );

  // Navigate to target sub-tab when set from outside (e.g. countdown click on Home)
  useEffect(() => {
    if (props.targetSubTab) {
      setActiveSubTab(props.targetSubTab as LifeSubTab);
      props.onClearTargetSubTab?.();
    }
  }, [props.targetSubTab]);
  const swipe = useSwipeSubTabs({
    tabs: SUB_TABS.map((t) => t.id),
    activeTab: activeSubTab,
    onTabChange: (t) => setActiveSubTab(t as LifeSubTab),
  });
  const lifeNavRef = useRef<HTMLDivElement>(null);

  // Auto-scroll nav so the active tab is always visible
  useEffect(() => {
    if (!lifeNavRef.current) return;
    const btn = lifeNavRef.current.querySelector(`[data-tab-id="${activeSubTab}"]`) as HTMLElement | null;
    if (btn) {
      btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [activeSubTab]);
  const qc = useQueryClient();
  const [editTask, setEditTask] = useState<any | null>(null);
  const [editReminder, setEditReminder] = useState<any | null>(null);
  const [editWish, setEditWish] = useState<any | null>(null);
  const [dates, setDates] = useState<ImportantDate[]>(importantDates ?? []);

  // Sync dates when prop changes — merge with virtual dates
  useEffect(() => {
    if (importantDates) {
      const vd = (virtualDates ?? []).map((v) => ({
        id: v.id,
        title: v.title,
        date: v.date,
        category: v.category,
        notes: "",
        reminder_schedule: 7,
        created_by: myId ?? "",
        created_at: "",
        active: true,
      } as ImportantDate));
      setDates([...importantDates, ...vd]);
    }
  }, [importantDates, virtualDates]);

  const handleUpdateTask = useCallback(async (id: string, updates: any) => {
    try {
      await updateTask({ id, ...updates });
      setEditTask(null);
      qc.invalidateQueries({ queryKey: ["tasks", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update task");
    }
  }, [coupleId, qc]);

  const handleUpdateReminder = useCallback(async (id: string, updates: any) => {
    try {
      await updateReminder({ id, ...updates });
      setEditReminder(null);
      qc.invalidateQueries({ queryKey: ["reminders", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update reminder");
    }
  }, [coupleId, qc]);

  const handleUpdateWish = useCallback(async (id: string, updates: any) => {
    try {
      await updateWish({ id, ...updates });
      setEditWish(null);
      qc.invalidateQueries({ queryKey: ["wishes", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update wish");
    }
  }, [coupleId, qc]);

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      const da = daysUntil(a.dueDate);
      const db = daysUntil(b.dueDate);
      if (da === null && db === null) return 0;
      if (da === null) return 1;
      if (db === null) return -1;
      return da - db;
    });
  }, [tasks]);

  return (
    <div className="flex h-full flex-col">
      {/* Scrollable area with sticky nav */}
      <div className="flex-1 min-h-0 overflow-y-auto touch-pan-y" {...swipe.handlers}>
        {/* Sub-tab navigation */}
        <nav className="shrink-0 sticky top-0 z-10 rise-in rounded-2xl border border-border bg-console/85 p-1.5 shadow-console backdrop-blur" style={{ animationDelay: "40ms" }}>
          <div ref={lifeNavRef} className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SUB_TABS.map((item) => {
              const active = activeSubTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSubTab(item.id)}
                  aria-pressed={active}
                  data-tab-id={item.id}
                  className={`relative shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] transition-colors focus:outline-none focus:ring-2 focus:ring-ring sm:px-4 ${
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

        {/* Sub-tab content */}
        <div
          key={`life-content-${swipe.animKey}`}
          className={`mt-4 ${swipe.animClass}`}
          style={swipe.isDragging ? { transform: `translateX(${swipe.translateX}px)`, transition: "none" } : { transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)" }}
          onAnimationEnd={swipe.clearAnim}
        >
        {activeSubTab === "timeline" && (
          <TimelinePanel coupleId={coupleId} myId={myId} myName={myName} partnerName={partnerName} />
        )}

        {activeSubTab === "tasks" && (
          <TasksSection
            tasks={tasks}
            sortedTasks={sortedTasks}
            onToggle={onToggleTask}
            onDelete={onDeleteTask}
            onAdd={onOpenAddTask}
            onEdit={setEditTask}
            myName={myName}
            partnerName={partnerName}
          />
        )}

        {activeSubTab === "habits" && (
          <div className="rise-in" style={{ animationDelay: "80ms" }}>
            <HabitTracker
              coupleId={coupleId}
              myId={myId ?? ""}
              partnerId={partnerId}
              myName={myName}
              partnerName={partnerName}
            />
          </div>
        )}

        {activeSubTab === "reminders" && (
          <RemindersSection
            reminders={reminders}
            onToggle={onToggleReminder}
            onDelete={onDeleteReminder}
            onAdd={onOpenAddReminder}
            onEdit={setEditReminder}
            myName={myName}
            partnerName={partnerName}
          />
        )}

        {activeSubTab === "importantdates" && (
          <ImportantDatesSection
            dates={dates}
            myId={myId}
            myName={myName}
            partnerName={partnerName}
            onDelete={async (id) => {
              if (id.startsWith("__")) return; // virtual dates cannot be deleted
              try {
                await deleteImportantDate({ id });
                setDates((prev) => prev.filter((d) => d.id !== id));
                qc.invalidateQueries({ queryKey: ["important-dates", coupleId] });
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Failed to delete date");
              }
            }}
            onUpdate={async (id, updates) => {
              try {
                await updateImportantDate({ id, ...updates });
                qc.invalidateQueries({ queryKey: ["important-dates", coupleId] });
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Failed to update date");
              }
            }}
            onAdd={async (d) => {
              try {
                const row = await createImportantDate(d);
                setDates((prev) => [...prev, row as unknown as ImportantDate]);
                qc.invalidateQueries({ queryKey: ["important-dates", coupleId] });
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Failed to add date");
              }
            }}
          />
        )}

        {activeSubTab === "wishlist" && (
          <WishlistSection
            wishes={wishes}
            cur={cur}
            onToggle={onToggleWish}
            onDelete={onDeleteWish}
            onToggleFinances={onToggleWishFinances}
            onUpdateSaved={onUpdateWishSaved}
            onAdd={onOpenAddWish}
            onEdit={setEditWish}
            myName={myName}
            partnerName={partnerName}
          />
        )}

        {activeSubTab === "calendar" && (
          <CalendarSection
            tasks={tasks}
            reminders={reminders}
            emis={emis}
            bills={bills}
            cur={cur}
            onOpenAddTask={onOpenAddTaskWithDate}
            onOpenAddReminder={onOpenAddReminderWithDate}
          />
        )}
      </div>
      </div>

      {/* Edit dialogs */}
      <TaskDetailDialog
        task={editTask}
        myName={myName}
        partnerName={partnerName}
        open={!!editTask}
        onOpenChange={(v) => { if (!v) setEditTask(null); }}
        onSave={handleUpdateTask}
        onDelete={onDeleteTask}
      />
      <ReminderDetailDialog
        reminder={editReminder}
        open={!!editReminder}
        onOpenChange={(v) => { if (!v) setEditReminder(null); }}
        onSave={handleUpdateReminder}
        onDelete={onDeleteReminder}
      />
      <WishDetailDialog
        wish={editWish}
        open={!!editWish}
        onOpenChange={(v) => { if (!v) setEditWish(null); }}
        onSave={handleUpdateWish}
        onDelete={onDeleteWish}
        cur={cur}
      />
    </div>
  );
}

// ─── Tasks ──────────────────────────────────
function TasksSection({
  tasks, sortedTasks, onToggle, onDelete, onAdd, onEdit, myName, partnerName,
}: {
  tasks: Task[]; sortedTasks: Task[];
  onToggle: (id: string) => void; onDelete: (id: string) => void; onAdd: () => void;
  onEdit: (t: any) => void;
  myName: string; partnerName: string;
}) {
  const [completedOpen, setCompletedOpen] = useState(false);
  const completedTasks = tasks.filter((t) => t.done).sort((a, b) => {
    const aTime = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
    const bTime = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
    return bTime - aTime;
  });
  return (
    <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "80ms" }}>
      <div className="h-full rounded-xl border border-border bg-panel p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Action matrix</h2>
          <div className="flex items-center gap-2">
            {completedTasks.length > 0 && (
              <button type="button" onClick={() => setCompletedOpen(true)} className="rounded-md border border-border bg-background/40 px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-ambient hover:border-ambient/35 transition-colors">
                Completed ({completedTasks.length})
              </button>
            )}
            <button type="button" onClick={onAdd} className="rounded-md border border-ambient/35 bg-ambient-dim px-3 py-1.5 text-xs font-semibold text-ambient transition-colors hover:bg-ambient/15 focus:outline-none focus:ring-2 focus:ring-ring">
              <Plus className="mr-1 inline h-3 w-3" /> Add
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {sortedTasks.filter((t) => !t.done).map((task) => {
            const d = daysUntil(task.dueDate);
            const urgent = d !== null && d <= 1;
            return (
              <div key={task.id} className="flex w-full items-start gap-3 rounded-lg border border-border bg-background/35 p-3">
                <Checkbox checked={task.done} onCheckedChange={() => onToggle(task.id)} className="mt-1" aria-label="Mark task done" />
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  className="min-w-0 flex-1 text-left cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center gap-2">
                    <p className="block text-sm font-semibold text-panel-foreground">{task.title}</p>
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
                </button>
              </div>
            );
          })}
          {sortedTasks.filter((t) => !t.done).length === 0 && <p className="text-sm text-muted-foreground">No open tasks. Tap Add to create one.</p>}
        </div>
      </div>

      {/* Completed tasks dialog */}
      <Dialog open={completedOpen} onOpenChange={setCompletedOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Completed tasks ({completedTasks.length})</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {completedTasks.map((task) => (
              <div key={task.id} className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/20 p-3">
                <Checkbox checked onCheckedChange={() => { onToggle(task.id); }} className="mt-1" aria-label="Reopen task" />
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  className="min-w-0 flex-1 text-left cursor-pointer focus:outline-none"
                >
                  <p className="text-sm text-muted-foreground line-through">{task.title}</p>
                  {task.details && <p className="mt-1 text-xs text-muted-foreground">{task.details}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">Owner: {task.owner} · Priority: {task.priority}</p>
                  {task.dueDate && <p className="text-xs text-muted-foreground">Was due {format(new Date(task.dueDate), "PPP")}</p>}
                  <p className="mt-1 text-right text-[0.6rem] text-muted-foreground">Added by {task.addedBy}</p>
                </button>
                <DeleteButton onConfirm={() => onDelete(task.id)} label="Delete task" itemName={task.title} />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

// ─── Reminders ────────────────────────────
function RemindersSection({
  reminders, onToggle, onDelete, onAdd, onEdit, myName, partnerName,
}: {
  reminders: Reminder[];
  onToggle: (id: string) => void; onDelete: (id: string) => void; onAdd: () => void;
  onEdit: (r: any) => void;
  myName: string; partnerName: string;
}) {
  const [completedOpen, setCompletedOpen] = useState(false);
  const completedReminders = reminders.filter((r) => r.done);
  return (
    <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "80ms" }}>
      <div className="h-full rounded-xl border border-border bg-panel p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Reminder queue</h2>
          <div className="flex items-center gap-2">
            {completedReminders.length > 0 && (
              <button type="button" onClick={() => setCompletedOpen(true)} className="rounded-md border border-border bg-background/40 px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-ambient hover:border-ambient/35 transition-colors">
                Completed ({completedReminders.length})
              </button>
            )}
            <button type="button" onClick={onAdd} className="rounded-md border border-ambient/35 bg-ambient-dim px-3 py-1.5 text-xs font-semibold text-ambient transition-colors hover:bg-ambient/15 focus:outline-none focus:ring-2 focus:ring-ring">
              <Plus className="mr-1 inline h-3 w-3" /> Add
            </button>
          </div>
        </div>
        <div className="space-y-3">
          {reminders.filter((r) => !r.done).map((r) => {
            const d = daysUntil(r.dueDate);
            const urgent = d !== null && d <= (r.leadDays ?? 0);
            return (
              <div key={r.id} className="flex items-start gap-3 rounded-lg border border-border bg-background/35 p-3">
                <Checkbox checked={r.done} onCheckedChange={() => onToggle(r.id)} className="mt-1" aria-label="Mark reminder done" />
                <button
                  type="button"
                  onClick={() => onEdit(r)}
                  className="min-w-0 flex-1 text-left cursor-pointer focus:outline-none"
                >
                  <p className="text-sm font-semibold text-panel-foreground">{r.title}</p>
                  <p className={`mt-1 text-xs tabular-nums ${urgent ? "text-ambient" : "text-muted-foreground"}`}>
                    Due {format(new Date(r.dueDate), "PPP")} · {d === 0 ? "today" : d! < 0 ? `${Math.abs(d!)} day(s) overdue` : `${d} days left`} · alert {r.leadDays}d before
                  </p>
                  <p className="mt-2 text-right text-[0.7rem] text-muted-foreground">Added by {r.addedBy}</p>
                </button>
              </div>
            );
          })}
          {reminders.filter((r) => !r.done).length === 0 && <p className="text-sm text-muted-foreground">No reminders yet. Tap Add to create one.</p>}
        </div>
      </div>

      {/* Completed reminders dialog */}
      <Dialog open={completedOpen} onOpenChange={setCompletedOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Completed reminders ({completedReminders.length})</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {completedReminders.map((r) => (
              <div key={r.id} className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/20 p-3">
                <Checkbox checked onCheckedChange={() => { onToggle(r.id); }} className="mt-1" aria-label="Reopen reminder" />
                <button
                  type="button"
                  onClick={() => onEdit(r)}
                  className="min-w-0 flex-1 text-left cursor-pointer focus:outline-none"
                >
                  <p className="text-sm text-muted-foreground line-through">{r.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Was due {format(new Date(r.dueDate), "PPP")} · alert {r.leadDays}d before</p>
                  <p className="mt-1 text-right text-[0.6rem] text-muted-foreground">Added by {r.addedBy}</p>
                </button>
                <DeleteButton onConfirm={() => onDelete(r.id)} label="Delete reminder" itemName={r.title} />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

// ─── Wishlist ─────────────────────────────
function WishlistSection({
  wishes, cur, onToggle, onDelete, onToggleFinances, onUpdateSaved, onAdd, onEdit, myName, partnerName,
}: {
  wishes: Wish[]; cur: string;
  onToggle: (id: string) => void; onDelete: (id: string) => void;
  onToggleFinances: (id: string) => void; onUpdateSaved: (id: string, value: string) => void; onAdd: () => void;
  onEdit: (w: any) => void;
  myName: string; partnerName: string;
}) {
  const [completedOpen, setCompletedOpen] = useState(false);
  const completedWishes = wishes.filter((w) => w.done);
  return (
    <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "80ms" }}>
      <div className="h-full rounded-xl border border-border bg-panel p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Shared wishlist</h2>
          <div className="flex items-center gap-2">
            {completedWishes.length > 0 && (
              <button type="button" onClick={() => setCompletedOpen(true)} className="rounded-md border border-border bg-background/40 px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-ambient hover:border-ambient/35 transition-colors">
                Fulfilled ({completedWishes.length})
              </button>
            )}
            <button type="button" onClick={onAdd} className="rounded-md border border-ambient/35 bg-ambient-dim px-3 py-1.5 text-xs font-semibold text-ambient transition-colors hover:bg-ambient/15 focus:outline-none focus:ring-2 focus:ring-ring">
              <Plus className="mr-1 inline h-3 w-3" /> Add
            </button>
          </div>
        </div>
        <div className="mt-1 grid gap-3">
          {wishes.filter((w) => !w.done).map((wish) => {
            const d = daysUntil(wish.dueDate);
            const pct = wish.isProduct && !wish.financesArranged && wish.price > 0
              ? Math.min(100, Math.round((wish.saved / wish.price) * 100))
              : null;
            return (
              <div key={wish.id} className="rounded-lg border border-border bg-background/35 p-3">
                <div className="flex items-start gap-3">
                  <Checkbox checked={wish.done} onCheckedChange={() => onToggle(wish.id)} className="mt-1" aria-label="Mark wish fulfilled" />
                  <button
                    type="button"
                    onClick={() => onEdit(wish)}
                    className="min-w-0 flex-1 text-left cursor-pointer focus:outline-none space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-panel-foreground">{wish.title}</p>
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
                          <button type="button" onClick={(e) => { e.stopPropagation(); onToggleFinances(wish.id); }} className={`rounded-full border px-2 py-0.5 text-[0.65rem] uppercase tracking-widest transition-colors ${wish.financesArranged ? "border-ambient/45 bg-ambient-dim text-ambient" : "border-border text-muted-foreground hover:border-ambient/35"}`}>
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
                              <label className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>Saved
                                <input type="number" value={wish.saved} onChange={(e) => onUpdateSaved(wish.id, e.target.value)} className="w-20 rounded-md border border-border bg-background/40 px-1 py-0.5 text-right text-foreground focus:outline-none focus:ring-2 focus:ring-ring" aria-label="Edit saved amount" />
                              </label>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                    <p className="pt-1 text-right text-[0.7rem] text-muted-foreground">Added by {wish.addedBy}</p>
                  </button>
                </div>
              </div>
            );
          })}
          {wishes.filter((w) => !w.done).length === 0 && <p className="text-sm text-muted-foreground">No active wishes. Tap Add to create one.</p>}
        </div>
      </div>

      {/* Fulfilled wishes dialog */}
      <Dialog open={completedOpen} onOpenChange={setCompletedOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Fulfilled wishes ({completedWishes.length})</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {completedWishes.map((w) => (
              <div key={w.id} className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/20 p-3">
                <Checkbox checked onCheckedChange={() => { onToggle(w.id); }} className="mt-1" aria-label="Reopen wish" />
                <button
                  type="button"
                  onClick={() => onEdit(w)}
                  className="min-w-0 flex-1 text-left cursor-pointer focus:outline-none space-y-1"
                >
                  <p className="text-sm text-muted-foreground line-through">{w.title}</p>
                  {w.details && <p className="mt-1 text-xs text-muted-foreground">{w.details}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">Priority: {w.priority}{w.isProduct ? ` · ${cur}${w.price}` : ""}</p>
                  {w.dueDate && <p className="text-xs text-muted-foreground">Was due {format(new Date(w.dueDate), "PPP")}</p>}
                  <p className="mt-1 text-right text-[0.6rem] text-muted-foreground">Added by {w.addedBy}</p>
                </button>
                <DeleteButton onConfirm={() => onDelete(w.id)} label="Delete wish" itemName={w.title} />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

// ─── Calendar ─────────────────────────────
function CalendarSection({
  tasks, reminders, emis, bills, cur, onOpenAddTask, onOpenAddReminder,
}: {
  tasks: Task[]; reminders: Reminder[]; emis: Emi[]; bills: Bill[]; cur: string;
  onOpenAddTask: (date: Date) => void; onOpenAddReminder: (date: Date) => void;
}) {
  const evts: CalEvent[] = [];
  for (const t of tasks) {
    if (t.dueDate) evts.push({ id: `task-${t.id}`, kind: "task", title: t.title, date: new Date(t.dueDate), done: t.done, meta: t.owner });
  }
  for (const r of reminders) {
    evts.push({ id: `rem-${r.id}`, kind: "reminder", title: r.title, date: new Date(r.dueDate), done: r.done });
  }
  for (const e of emis) {
    if (e.nextDue) evts.push({ id: `emi-${e.id}`, kind: "emi", title: `${e.title} EMI`, date: new Date(e.nextDue), meta: `${cur}${e.monthly}` });
  }
  const today = new Date();
  for (const offset of [-1, 0, 1, 2]) {
    const month = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    for (const b of bills) {
      const day = Math.max(1, Math.min(28, Number(b.dueDay) || 1));
      const d = new Date(month.getFullYear(), month.getMonth(), day);
      evts.push({ id: `bill-${b.id}-${offset}`, kind: "bill", title: b.title, date: d, meta: `${cur}${b.amount}` });
    }
  }
  const pickAdd = (kind: "task" | "reminder", date: Date) => {
    if (kind === "task") onOpenAddTask(date);
    else onOpenAddReminder(date);
  };
  return <CalendarPanel events={evts} onPickAdd={pickAdd} />;
}

// ─── Shared UI helpers ────────────────────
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
