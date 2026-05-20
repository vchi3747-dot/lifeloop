import { useMemo, useState } from "react";
import {
  addDays, addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek,
  format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek, subMonths, subWeeks,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus, ListChecks, AlarmClock, Wallet, Receipt } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type CalEvent = {
  id: string;
  kind: "task" | "reminder" | "emi" | "bill";
  title: string;
  date: Date;
  done?: boolean;
  meta?: string;
};

type View = "month" | "week" | "day";

const kindStyles: Record<CalEvent["kind"], { dot: string; chip: string; icon: any }> = {
  task:     { dot: "bg-ambient",         chip: "border-ambient/40 bg-ambient-dim text-ambient",         icon: ListChecks },
  reminder: { dot: "bg-amber-500",       chip: "border-amber-500/40 bg-amber-500/10 text-amber-400",    icon: AlarmClock },
  emi:      { dot: "bg-rose-500",        chip: "border-rose-500/40 bg-rose-500/10 text-rose-400",       icon: Wallet },
  bill:     { dot: "bg-sky-500",         chip: "border-sky-500/40 bg-sky-500/10 text-sky-400",          icon: Receipt },
};

export function CalendarPanel({
  events,
  onQuickAdd,
}: {
  events: CalEvent[];
  onQuickAdd: (args: { kind: "task" | "reminder"; title: string; date: Date }) => Promise<void> | void;
}) {
  const [view, setView] = useState<View>("month");
  const [cursor, setCursor] = useState<Date>(() => { const d = new Date(); d.setHours(0,0,0,0); return d; });
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickDate, setQuickDate] = useState<Date | null>(null);
  const [quickKind, setQuickKind] = useState<"task" | "reminder">("task");
  const [quickTitle, setQuickTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const eventsByDay = useMemo(() => {
    const m = new Map<string, CalEvent[]>();
    for (const e of events) {
      const k = format(e.date, "yyyy-MM-dd");
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(e);
    }
    return m;
  }, [events]);
  const eventsOn = (d: Date) => eventsByDay.get(format(d, "yyyy-MM-dd")) ?? [];

  const openQuick = (d: Date) => {
    setQuickDate(d); setQuickKind("task"); setQuickTitle(""); setQuickOpen(true);
  };
  const submitQuick = async () => {
    if (!quickDate || !quickTitle.trim()) return;
    setSubmitting(true);
    try {
      await onQuickAdd({ kind: quickKind, title: quickTitle.trim(), date: quickDate });
      setQuickOpen(false);
    } finally { setSubmitting(false); }
  };

  const goPrev = () => setCursor(view === "month" ? subMonths(cursor, 1) : view === "week" ? subWeeks(cursor, 1) : addDays(cursor, -1));
  const goNext = () => setCursor(view === "month" ? addMonths(cursor, 1) : view === "week" ? addWeeks(cursor, 1) : addDays(cursor, 1));
  const goToday = () => { const d = new Date(); d.setHours(0,0,0,0); setCursor(d); };

  const headerLabel = view === "month"
    ? format(cursor, "MMMM yyyy")
    : view === "week"
      ? `${format(startOfWeek(cursor, { weekStartsOn: 1 }), "d MMM")} – ${format(endOfWeek(cursor, { weekStartsOn: 1 }), "d MMM yyyy")}`
      : format(cursor, "EEEE, d MMMM yyyy");

  return (
    <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "260ms" }}>
      <div className="rounded-xl border border-border bg-panel p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button onClick={goPrev} aria-label="Previous" className="rounded-md border border-border p-1.5 hover:bg-panel-hover"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={goToday} className="rounded-md border border-border px-2.5 py-1 text-xs font-semibold hover:bg-panel-hover">Today</button>
            <button onClick={goNext} aria-label="Next" className="rounded-md border border-border p-1.5 hover:bg-panel-hover"><ChevronRight className="h-4 w-4" /></button>
            <h2 className="ml-2 text-base font-semibold text-panel-foreground">{headerLabel}</h2>
          </div>
          <div className="inline-flex rounded-md border border-border p-0.5 text-xs">
            {(["month","week","day"] as View[]).map((v) => (
              <button key={v} onClick={() => setView(v)}
                className={`rounded px-3 py-1 font-semibold uppercase tracking-wider transition-colors ${view === v ? "bg-ambient-dim text-ambient" : "text-muted-foreground hover:text-foreground"}`}>
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3 flex flex-wrap gap-2 text-[0.65rem] uppercase tracking-widest text-muted-foreground">
          {(["task","reminder","emi","bill"] as const).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${kindStyles[k].dot}`} />{k}</span>
          ))}
        </div>

        {view === "month" && <MonthView cursor={cursor} eventsOn={eventsOn} onDayClick={openQuick} />}
        {view === "week"  && <WeekView  cursor={cursor} eventsOn={eventsOn} onDayClick={openQuick} />}
        {view === "day"   && <DayView   cursor={cursor} events={eventsOn(cursor)} onAdd={() => openQuick(cursor)} />}
      </div>

      <Dialog open={quickOpen} onOpenChange={setQuickOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add on {quickDate ? format(quickDate, "EEE, d MMM yyyy") : ""}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={quickKind} onValueChange={(v) => setQuickKind(v as "task" | "reminder")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="task">Task</SelectItem>
                  <SelectItem value="reminder">Reminder</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={quickTitle} onChange={(e) => setQuickTitle(e.target.value)} placeholder={quickKind === "task" ? "e.g. Pick up dry cleaning" : "e.g. Pay credit card"} autoFocus
                onKeyDown={(e) => { if (e.key === "Enter") submitQuick(); }} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setQuickOpen(false)}>Cancel</Button>
            <Button onClick={submitQuick} disabled={!quickTitle.trim() || submitting}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function DayHeader() {
  const days = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  return (
    <div className="grid grid-cols-7 gap-1 pb-2 text-center text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
      {days.map((d) => <div key={d}>{d}</div>)}
    </div>
  );
}

function MonthView({ cursor, eventsOn, onDayClick }: { cursor: Date; eventsOn: (d: Date) => CalEvent[]; onDayClick: (d: Date) => void }) {
  const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end });
  return (
    <div>
      <DayHeader />
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const items = eventsOn(d);
          const inMonth = isSameMonth(d, cursor);
          const today = isToday(d);
          return (
            <button key={d.toISOString()} type="button" onClick={() => onDayClick(d)}
              className={`group relative flex min-h-[88px] flex-col items-stretch gap-1 rounded-md border p-1.5 text-left transition-colors hover:bg-panel-hover ${
                today ? "border-ambient/70 bg-ambient-dim/40" : "border-border bg-background/30"
              } ${!inMonth ? "opacity-40" : ""}`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold tabular-nums ${today ? "text-ambient" : "text-panel-foreground"}`}>{format(d, "d")}</span>
                <Plus className="h-3 w-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              <div className="flex flex-col gap-1">
                {items.slice(0, 3).map((e) => (
                  <div key={e.id} className={`flex items-center gap-1 truncate rounded px-1 py-0.5 text-[0.65rem] ${kindStyles[e.kind].chip}`}>
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${kindStyles[e.kind].dot}`} />
                    <span className={`truncate ${e.done ? "line-through opacity-60" : ""}`}>{e.title}</span>
                  </div>
                ))}
                {items.length > 3 && <span className="px-1 text-[0.6rem] text-muted-foreground">+{items.length - 3} more</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function WeekView({ cursor, eventsOn, onDayClick }: { cursor: Date; eventsOn: (d: Date) => CalEvent[]; onDayClick: (d: Date) => void }) {
  const start = startOfWeek(cursor, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end: endOfWeek(cursor, { weekStartsOn: 1 }) });
  return (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
      {days.map((d) => {
        const items = eventsOn(d);
        const today = isToday(d);
        return (
          <button key={d.toISOString()} type="button" onClick={() => onDayClick(d)}
            className={`group flex min-h-[160px] flex-col gap-2 rounded-md border p-2 text-left transition-colors hover:bg-panel-hover ${today ? "border-ambient/70 bg-ambient-dim/40" : "border-border bg-background/30"}`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground">{format(d, "EEE")}</div>
                <div className={`text-lg font-semibold tabular-nums ${today ? "text-ambient" : "text-panel-foreground"}`}>{format(d, "d MMM")}</div>
              </div>
              <Plus className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <div className="flex flex-col gap-1">
              {items.length === 0 && <span className="text-[0.7rem] text-muted-foreground/70">No events</span>}
              {items.map((e) => (
                <div key={e.id} className={`flex items-center gap-1.5 truncate rounded px-1.5 py-1 text-xs ${kindStyles[e.kind].chip}`}>
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${kindStyles[e.kind].dot}`} />
                  <span className={`truncate ${e.done ? "line-through opacity-60" : ""}`}>{e.title}</span>
                </div>
              ))}
            </div>
          </button>
        );
      })}
    </div>
  );
}

function DayView({ cursor, events, onAdd }: { cursor: Date; events: CalEvent[]; onAdd: () => void }) {
  const grouped = useMemo(() => {
    const g: Record<CalEvent["kind"], CalEvent[]> = { task: [], reminder: [], emi: [], bill: [] };
    for (const e of events) g[e.kind].push(e);
    return g;
  }, [events]);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-md border border-border bg-background/30 p-3">
        <div>
          <div className="text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">{isToday(cursor) ? "Today" : format(cursor, "EEEE")}</div>
          <div className="text-lg font-semibold text-panel-foreground">{format(cursor, "d MMMM yyyy")}</div>
        </div>
        <Button size="sm" onClick={onAdd}><Plus className="mr-1 h-4 w-4" />Add</Button>
      </div>
      {events.length === 0 && (
        <div className="rounded-md border border-dashed border-border bg-background/30 p-8 text-center text-sm text-muted-foreground">
          Nothing scheduled — a perfectly calm day. Tap Add to plan something.
        </div>
      )}
      {(Object.keys(grouped) as CalEvent["kind"][]).map((k) => grouped[k].length > 0 && (
        <div key={k}>
          <div className="mb-1.5 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">{k}s</div>
          <div className="space-y-1.5">
            {grouped[k].map((e) => {
              const Icon = kindStyles[k].icon;
              return (
                <div key={e.id} className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${kindStyles[k].chip}`}>
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className={`flex-1 truncate ${e.done ? "line-through opacity-60" : ""}`}>{e.title}</span>
                  {e.meta && <span className="text-xs opacity-80">{e.meta}</span>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
