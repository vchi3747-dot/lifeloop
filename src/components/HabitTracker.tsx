import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Pencil, Check, Flame, Loader2, ChevronLeft, ChevronRight, User, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { listHabits, createHabit, toggleHabit, updateHabit, deleteHabit } from "@/lib/habits.functions";
import { useDialogBackHandler } from "@/hooks/use-dialog-back";

type HabitsRow = {
  id: string;
  name: string;
  assigned_to: string | null;
  completions: Record<string, string[]> | null;
  created_by: string;
};

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function streakForUser(completions: Record<string, string[]> | null, userId: string): number {
  const dates = completions?.[userId] ?? [];
  if (dates.length === 0) return 0;
  const sorted = [...new Set(dates)].sort().reverse();
  const today = todayStr();
  // Start from the most recent completion so the streak shows correctly
  // even before today is logged (e.g. completed yesterday = 1d streak)
  const startDate = sorted.includes(today) ? today : sorted[0];
  let streak = 0;
  let current = new Date(startDate + "T00:00:00");
  for (let i = 0; i < 365; i++) {
    const ds = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}-${String(current.getDate()).padStart(2, "0")}`;
    if (sorted.includes(ds)) {
      streak++;
      current.setDate(current.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function maxStreak(completions: Record<string, string[]> | null, userId1?: string, userId2?: string): number {
  let max = 0;
  if (userId1) max = Math.max(max, streakForUser(completions, userId1));
  if (userId2) max = Math.max(max, streakForUser(completions, userId2));
  return max;
}

/* ── Calendar helpers ── */
function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function firstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay(); // 0=Sun
}

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAY_HEADERS = ["Su","Mo","Tu","We","Th","Fr","Sa"];

/* ── Detail Dialog ── */
function HabitDetailDialog({
  habit,
  myId,
  partnerId,
  myName,
  partnerName,
  open,
  onOpenChange,
}: {
  habit: HabitsRow | null;
  myId: string;
  partnerId?: string | null;
  myName: string;
  partnerName: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());

  if (!habit) return null;

  const completions = habit.completions ?? {};
  const assigned = habit.assigned_to;
  const showMe = !assigned || assigned === myId;
  const showPartner = !!partnerId && (!assigned || assigned === partnerId);
  const myDates = showMe ? (completions[myId] ?? []) : [];
  const partnerDates = showPartner ? (completions[partnerId!] ?? []) : [];
  const owner = assigned
    ? (assigned === myId ? myName : partnerName)
    : `${myName} & ${partnerName}`;

  const totalDays = daysInMonth(calYear, calMonth);
  const startDay = firstDayOfMonth(calYear, calMonth);
  const today = todayStr();

  const prevMonth = () => {
    if (calMonth === 0) { setCalMonth(11); setCalYear((y) => y - 1); }
    else setCalMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (calMonth === 11) { setCalMonth(0); setCalYear((y) => y + 1); }
    else setCalMonth((m) => m + 1);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-2xl border-border bg-background p-0 sm:max-w-md">
        <div className="p-5 pb-3">
          <DialogHeader className="mb-1">
            <DialogTitle className="text-lg font-semibold text-foreground">{habit.name}</DialogTitle>
          </DialogHeader>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {habit.assigned_to ? <User className="h-3 w-3" /> : <Users className="h-3 w-3" />}
            {owner}
          </p>
        </div>

        {/* Calendar */}
        <div className="px-5 pb-2">
          <div className="flex items-center justify-between">
            <button type="button" onClick={prevMonth} className="rounded-md p-1 text-muted-foreground hover:text-foreground">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold text-foreground">{MONTHS[calMonth]} {calYear}</span>
            <button type="button" onClick={nextMonth} className="rounded-md p-1 text-muted-foreground hover:text-foreground">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-7 text-center text-[0.65rem] uppercase tracking-widest text-muted-foreground">
            {DAY_HEADERS.map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 text-center">
            {Array.from({ length: startDay }).map((_, i) => (
              <div key={`empty-${i}`} className="py-1" />
            ))}
            {Array.from({ length: totalDays }, (_, i) => {
              const day = i + 1;
              const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const isToday = dateStr === today;
              const meDone = myDates.includes(dateStr);
              const partnerDone = partnerDates.includes(dateStr);
              return (
                <div key={day} className={`relative py-1 text-xs ${isToday ? "font-bold text-foreground" : "text-muted-foreground"}`}>
                  <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${isToday ? "ring-1 ring-ambient" : ""}`}>
                    {day}
                  </span>
                  <div className="-mt-0.5 flex justify-center gap-0.5">
                    {showMe && meDone && <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-sm" />}
                    {showPartner && partnerDone && (
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-sky-400 shadow-sm" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Per-user streaks */}
        <div className="border-t border-border px-5 py-4">
          <p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">Streaks</p>
          <div className="flex gap-4">
            {showMe && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-background/40 px-3 py-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="text-xs text-panel-foreground">
                  {myName}: <span className="font-semibold tabular-nums text-ambient">{streakForUser(completions, myId)}d</span>
                </span>
              </div>
            )}
            {showPartner && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-background/40 px-3 py-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-sky-400" />
                <span className="text-xs text-panel-foreground">
                  {partnerName}: <span className="font-semibold tabular-nums text-ambient">{streakForUser(completions, partnerId!)}d</span>
                </span>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── Main Component ── */
export function HabitTracker({
  coupleId,
  myId,
  partnerId,
  myName,
  partnerName,
}: {
  coupleId?: string;
  myId: string;
  partnerId?: string | null;
  myName: string;
  partnerName: string;
}) {
  const qc = useQueryClient();
  const [newName, setNewName] = useState("");
  const [assignedTo, setAssignedTo] = useState<"me" | "partner" | "both">("both");
  const [detailHabit, setDetailHabit] = useState<HabitsRow | null>(null);
  const today = todayStr();

  const { data, isLoading } = useQuery({
    queryKey: ["habits", coupleId],
    queryFn: () => listHabits(),
    enabled: !!coupleId,
    refetchInterval: 10_000,
  });

  const habits = (data?.habits ?? []) as any as HabitsRow[];

  // Edit habit state
  const [editHabit, setEditHabit] = useState<HabitsRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editAssignedTo, setEditAssignedTo] = useState<"me" | "partner" | "both">("both");
  const [editSaving, setEditSaving] = useState(false);

  const openEdit = (h: HabitsRow) => {
    setEditHabit(h);
    setEditName(h.name);
    const assigned = h.assigned_to;
    if (!assigned) setEditAssignedTo("both");
    else if (assigned === myId) setEditAssignedTo("me");
    else setEditAssignedTo("partner");
  };

  const saveEdit = async () => {
    if (!editHabit || !editName.trim()) return;
    setEditSaving(true);
    try {
      let assignedToUuid: string | null = null;
      if (editAssignedTo === "me") assignedToUuid = myId;
      else if (editAssignedTo === "partner") assignedToUuid = partnerId ?? myId;
      await updateHabit({
        id: editHabit.id,
        name: editName.trim(),
        assignedTo: assignedToUuid,
      });
      qc.invalidateQueries({ queryKey: ["habits", coupleId] });
      setEditHabit(null);
      toast.success("Habit updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update habit");
    } finally {
      setEditSaving(false);
    }
  };

  useDialogBackHandler(!!editHabit, () => setEditHabit(null));
  useDialogBackHandler(!!detailHabit, () => setDetailHabit(null));

  const addHabit = useCallback(async () => {
    const name = newName.trim();
    if (!name) return;
    setNewName("");
    let assignedToUuid: string | null = null;
    if (assignedTo === "me") assignedToUuid = myId;
    else if (assignedTo === "partner") assignedToUuid = partnerId ?? myId; // fallback if no partner
    try {
      const row = await createHabit({ name, assignedTo: assignedToUuid });
      qc.setQueryData(["habits", coupleId], (old: any) => ({
        habits: [...(old?.habits ?? []), row],
      }));
      qc.invalidateQueries({ queryKey: ["habits", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to add habit");
    }
  }, [newName, assignedTo, myId, partnerId, coupleId, qc]);

  const handleToggle = useCallback(async (habit: HabitsRow) => {
    const completions = { ...(habit.completions ?? {}) };
    const userDates = [...(completions[myId] ?? [])];
    const idx = userDates.indexOf(today);
    if (idx >= 0) {
      userDates.splice(idx, 1);
    } else {
      userDates.push(today);
    }
    completions[myId] = userDates;

    // Optimistic update
    qc.setQueryData(["habits", coupleId], (old: any) => ({
      habits: (old?.habits ?? []).map((h: any) =>
        h.id === habit.id ? { ...h, completions } : h
      ),
    }));
    try {
      await toggleHabit({ id: habit.id, completions });
      qc.invalidateQueries({ queryKey: ["habits", coupleId] });
    } catch (e) {
      qc.invalidateQueries({ queryKey: ["habits", coupleId] });
      toast.error(e instanceof Error ? e.message : "Failed to update habit");
    }
  }, [today, myId, coupleId, qc]);

  const handleDelete = useCallback(async (id: string) => {
    qc.setQueryData(["habits", coupleId], (old: any) => ({
      habits: (old?.habits ?? []).filter((h: any) => h.id !== id),
    }));
    try {
      await deleteHabit({ id });
      qc.invalidateQueries({ queryKey: ["habits", coupleId] });
      toast.success("Habit removed");
    } catch (e) {
      qc.invalidateQueries({ queryKey: ["habits", coupleId] });
      toast.error(e instanceof Error ? e.message : "Failed to delete habit");
    }
  }, [coupleId, qc]);

  const completedToday = habits.filter((h) => h.completions?.[myId]?.includes(today)).length;
  const total = habits.length;

  if (isLoading) {
    return (
      <div className="flex h-32 items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-ambient" />
      </div>
    );
  }

  return (
    <>
      <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "80ms" }}>
        <div className="h-full rounded-xl border border-border bg-panel p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Daily habits
            </h2>
            <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
              {total === 0
                ? "Add habits to track daily"
                : `${completedToday}/${total} done today`}
            </p>
          </div>
          {total > 0 && (
            <div className="flex items-center gap-1.5 rounded-full bg-ambient-dim px-2.5 py-1 text-[0.65rem] font-semibold text-ambient">
              <Flame className="h-3 w-3" />
              {habits.reduce((max, h) => Math.max(max, maxStreak(h.completions, myId, partnerId ?? undefined)), 0)}d streak
            </div>
          )}
        </div>

        {/* Progress bar */}
        {total > 0 && (
          <div className="mb-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-background">
              <div
                className="h-full rounded-full bg-ambient shadow-glow transition-all duration-500"
                style={{ width: `${total > 0 ? (completedToday / total) * 100 : 0}%` }}
              />
            </div>
          </div>
        )}

        {/* Habit list */}
        <div className="space-y-2">
          {habits.map((h) => {
            const completions = h.completions ?? {};
            const assigned = h.assigned_to;
            const showMe = !assigned || assigned === myId;
            const showPartner = !!partnerId && (!assigned || assigned === partnerId);
            const myDates = showMe ? (completions[myId] ?? []) : [];
            const partnerDates = showPartner ? (completions[partnerId!] ?? []) : [];
            const done = myDates.includes(today);
            const canToggle = showMe;
            const s = showMe ? streakForUser(completions, myId) : 0;
            const partnerS = showPartner && partnerId ? streakForUser(completions, partnerId) : 0;
            const ownerLabel = assigned
              ? (assigned === myId ? myName : partnerName)
              : `${myName} + ${partnerName}`;
            return (
              <div
                key={h.id}
                className={`flex items-center gap-3 rounded-lg p-3 transition-colors ${
                  done
                    ? "border border-ambient/40 bg-ambient-dim/50"
                    : "bg-background/35 hover:bg-panel-hover"
                }`}
              >
                <button
                  type="button"
                  onClick={() => canToggle && handleToggle(h)}
                  disabled={!canToggle}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    !canToggle
                      ? "border-muted-foreground/20 opacity-30 cursor-not-allowed"
                      : done
                        ? "border-ambient bg-ambient text-ambient-foreground"
                        : "border-muted-foreground/40 hover:border-ambient/60"
                  }`}
                  aria-label={`Mark ${h.name} ${done ? "incomplete" : "complete"}`}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                </button>

                {/* Clickable name area → opens detail */}
                <button
                  type="button"
                  onClick={() => setDetailHabit(h)}
                  className="min-w-0 flex-1 text-left focus:outline-none"
                >
                  <p className={`text-sm ${done ? "text-muted-foreground line-through" : "text-panel-foreground"}`}>
                    {h.name}
                  </p>
                  <div className="flex items-center gap-2 text-[0.65rem] text-muted-foreground">
                    {showMe && s > 0 && (
                      <span className="text-emerald-400">{s}d streak</span>
                    )}
                    {showPartner && partnerS > 0 && (
                      <span className="text-sky-400">{partnerName}: {partnerS}d</span>
                    )}
                  </div>
                  <span className="text-[0.6rem] text-muted-foreground/60">{ownerLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openEdit(h)}
                  className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-ambient"
                  aria-label={`Edit ${h.name}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(h.id)}
                  className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-destructive"
                  aria-label={`Delete ${h.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Add habit form with owner selector */}
        <div className="mt-3 space-y-2">
          <div className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addHabit();
              }}
              placeholder="New habit (e.g. Meditate)"
              className="flex-1 rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
            />
            <button
              type="button"
              onClick={addHabit}
              disabled={!newName.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ambient/35 bg-ambient-dim px-3 py-2 text-xs font-semibold text-ambient transition-colors hover:bg-ambient/15 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          {/* Owner toggle */}
          <div className="flex gap-1.5">
            {([
              { value: "me" as const, label: myName, icon: User },
              { value: "partner" as const, label: partnerName, icon: User },
              { value: "both" as const, label: "Both", icon: Users },
            ]).map((opt) => {
              const active = assignedTo === opt.value;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setAssignedTo(opt.value)}
                  disabled={opt.value === "partner" && !partnerId}
                  className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-widest transition-colors ${
                    active
                      ? "border-ambient/45 bg-ambient-dim text-ambient"
                      : "border-border bg-background/30 text-muted-foreground hover:text-ambient disabled:opacity-40"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      </section>

      {/* Edit dialog */}
      <Dialog open={!!editHabit} onOpenChange={(v) => { if (!v) setEditHabit(null); }}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Edit habit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Habit name</Label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="e.g. Meditate"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label>Owner</Label>
              <div className="flex gap-1.5">
                {([
                  { value: "me" as const, label: myName, icon: User },
                  { value: "partner" as const, label: partnerName, icon: User },
                  { value: "both" as const, label: "Both", icon: Users },
                ]).map((opt) => {
                  const active = editAssignedTo === opt.value;
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setEditAssignedTo(opt.value)}
                      disabled={opt.value === "partner" && !partnerId}
                      className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-widest transition-colors ${
                        active
                          ? "border-ambient/45 bg-ambient-dim text-ambient"
                          : "border-border bg-background/30 text-muted-foreground hover:text-ambient disabled:opacity-40"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setEditHabit(null)}>Cancel</Button>
            <Button onClick={saveEdit} disabled={!editName.trim() || editSaving}>
              {editSaving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail dialog */}
      <HabitDetailDialog
        key={detailHabit?.id ?? "closed"}
        habit={detailHabit}
        myId={myId}
        partnerId={partnerId}
        myName={myName}
        partnerName={partnerName}
        open={!!detailHabit}
        onOpenChange={(v) => { if (!v) setDetailHabit(null); }}
      />
    </>
  );
}
