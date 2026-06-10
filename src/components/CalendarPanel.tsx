import { useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  ListChecks,
  AlarmClock,
  Wallet,
  Receipt,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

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
  task: {
    dot: "bg-ambient",
    chip: "border-ambient/40 bg-ambient-dim text-ambient",
    icon: ListChecks,
  },
  reminder: {
    dot: "bg-amber-500",
    chip: "border-amber-500/40 bg-amber-500/10 text-amber-400",
    icon: AlarmClock,
  },
  emi: {
    dot: "bg-rose-500",
    chip: "border-rose-500/40 bg-rose-500/10 text-rose-400",
    icon: Wallet,
  },
  bill: { dot: "bg-sky-500", chip: "border-sky-500/40 bg-sky-500/10 text-sky-400", icon: Receipt },
};

export function CalendarPanel({
  events,
  onPickAdd,
}: {
  events: CalEvent[];
  onPickAdd: (kind: "task" | "reminder", date: Date) => void;
}) {
  const [view, setView] = useState<View>("day");
  const [cursor, setCursor] = useState<Date>(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [chooserOpen, setChooserOpen] = useState(false);
  const [chooserDate, setChooserDate] = useState<Date | null>(null);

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

  const openChooser = (d: Date) => {
    setChooserDate(d);
    setChooserOpen(true);
  };
  const openDay = (d: Date) => {
    setCursor(d);
    setView("day");
  };
  const pick = (kind: "task" | "reminder") => {
    if (!chooserDate) return;
    const d = chooserDate;
    setChooserOpen(false);
    onPickAdd(kind, d);
  };

  const goPrev = () =>
    setCursor(
      view === "month"
        ? subMonths(cursor, 1)
        : view === "week"
          ? subWeeks(cursor, 1)
          : addDays(cursor, -1),
    );
  const goNext = () =>
    setCursor(
      view === "month"
        ? addMonths(cursor, 1)
        : view === "week"
          ? addWeeks(cursor, 1)
          : addDays(cursor, 1),
    );
  const goToday = () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    setCursor(d);
  };

  const headerLabel =
    view === "month"
      ? format(cursor, "MMMM yyyy")
      : view === "week"
        ? `${format(startOfWeek(cursor, { weekStartsOn: 1 }), "d MMM")} – ${format(endOfWeek(cursor, { weekStartsOn: 1 }), "d MMM yyyy")}`
        : format(cursor, "EEEE, d MMMM yyyy");

  return (
    <section
      className="rise-in rounded-2xl bg-console p-1 shadow-console"
      style={{ animationDelay: "260ms" }}
    >
      <div className="rounded-xl border border-border bg-background/30 p-3">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={goPrev}
              aria-label="Previous"
              className="rounded-md border border-border p-1.5 hover:bg-panel-hover"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={goToday}
              className="rounded-md border border-border px-2.5 py-1 text-xs font-semibold hover:bg-panel-hover"
            >
              Today
            </button>
            <button
              onClick={goNext}
              aria-label="Next"
              className="rounded-md border border-border p-1.5 hover:bg-panel-hover"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <h2 className="ml-2 text-base font-semibold text-panel-foreground">{headerLabel}</h2>
          </div>
          <div className="inline-flex rounded-md border border-border p-0.5 text-xs">
            {(["month", "week", "day"] as View[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded px-3 py-1 font-semibold uppercase tracking-wider transition-colors ${view === v ? "bg-ambient-dim text-ambient" : "text-muted-foreground hover:text-foreground"}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3 flex flex-wrap gap-2 text-[0.65rem] uppercase tracking-widest text-muted-foreground">
          {(["task", "reminder", "emi", "bill"] as const).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${kindStyles[k].dot}`} />
              {k}
            </span>
          ))}
        </div>

        {view === "month" && (
          <MonthView cursor={cursor} eventsOn={eventsOn} onOpenDay={openDay} onAdd={openChooser} />
        )}
        {view === "week" && (
          <WeekView cursor={cursor} eventsOn={eventsOn} onOpenDay={openDay} onAdd={openChooser} />
        )}
        {view === "day" && (
          <DayView cursor={cursor} events={eventsOn(cursor)} onAdd={() => openChooser(cursor)} />
        )}
      </div>

      <Dialog open={chooserOpen} onOpenChange={setChooserOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              Add on {chooserDate ? format(chooserDate, "EEE, d MMM yyyy") : ""}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">What would you like to add for this day?</p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button variant="outline" className="h-20 flex-col gap-1" onClick={() => pick("task")}>
              <span className="text-base font-semibold">Task</span>
              <span className="text-xs text-muted-foreground">Something to do</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex-col gap-1"
              onClick={() => pick("reminder")}
            >
              <span className="text-base font-semibold">Reminder</span>
              <span className="text-xs text-muted-foreground">Don't forget</span>
            </Button>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setChooserOpen(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function DayHeader() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return (
    <div className="grid grid-cols-7 gap-1 pb-2 text-center text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
      {days.map((d) => (
        <div key={d}>{d}</div>
      ))}
    </div>
  );
}

function MonthView({
  cursor,
  eventsOn,
  onOpenDay,
  onAdd,
}: {
  cursor: Date;
  eventsOn: (d: Date) => CalEvent[];
  onOpenDay: (d: Date) => void;
  onAdd: (d: Date) => void;
}) {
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
            <div
              key={d.toISOString()}
              role="button"
              tabIndex={0}
              onClick={() => onOpenDay(d)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenDay(d);
                }
              }}
              className={`group relative flex min-h-[88px] cursor-pointer flex-col items-stretch gap-1 rounded-md border p-1.5 text-left transition-colors hover:bg-panel-hover ${
                today ? "border-ambient/70 bg-ambient-dim/40" : "border-border bg-background/30"
              } ${!inMonth ? "opacity-40" : ""}`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-semibold tabular-nums ${today ? "text-ambient" : "text-panel-foreground"}`}
                >
                  {format(d, "d")}
                </span>
                <button
                  type="button"
                  aria-label={`Add on ${format(d, "d MMM")}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAdd(d);
                  }}
                  className="rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-background hover:text-ambient group-hover:opacity-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-col gap-1">
                {items.slice(0, 3).map((e) => (
                  <div
                    key={e.id}
                    className={`flex items-center gap-1 truncate rounded px-1 py-0.5 text-[0.65rem] ${kindStyles[e.kind].chip}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${kindStyles[e.kind].dot}`}
                    />
                    <span className={`truncate ${e.done ? "line-through opacity-60" : ""}`}>
                      {e.title}
                    </span>
                  </div>
                ))}
                {items.length > 3 && (
                  <span className="px-1 text-[0.6rem] text-muted-foreground">
                    +{items.length - 3} more
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeekView({
  cursor,
  eventsOn,
  onOpenDay,
  onAdd,
}: {
  cursor: Date;
  eventsOn: (d: Date) => CalEvent[];
  onOpenDay: (d: Date) => void;
  onAdd: (d: Date) => void;
}) {
  const start = startOfWeek(cursor, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end: endOfWeek(cursor, { weekStartsOn: 1 }) });
  return (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
      {days.map((d) => {
        const items = eventsOn(d);
        const today = isToday(d);
        return (
          <div
            key={d.toISOString()}
            role="button"
            tabIndex={0}
            onClick={() => onOpenDay(d)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpenDay(d);
              }
            }}
            className={`group flex min-h-[160px] cursor-pointer flex-col gap-2 rounded-md border p-2 text-left transition-colors hover:bg-panel-hover ${today ? "border-ambient/70 bg-ambient-dim/40" : "border-border bg-background/30"}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground">
                  {format(d, "EEE")}
                </div>
                <div
                  className={`text-lg font-semibold tabular-nums ${today ? "text-ambient" : "text-panel-foreground"}`}
                >
                  {format(d, "d MMM")}
                </div>
              </div>
              <button
                type="button"
                aria-label={`Add on ${format(d, "d MMM")}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd(d);
                }}
                className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-background hover:text-ambient group-hover:opacity-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {items.length === 0 && (
                <span className="text-[0.7rem] text-muted-foreground/70">No events</span>
              )}
              {items.map((e) => (
                <div
                  key={e.id}
                  className={`flex items-center gap-1.5 truncate rounded px-1.5 py-1 text-xs ${kindStyles[e.kind].chip}`}
                >
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${kindStyles[e.kind].dot}`} />
                  <span className={`truncate ${e.done ? "line-through opacity-60" : ""}`}>
                    {e.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DayView({
  cursor,
  events,
  onAdd,
}: {
  cursor: Date;
  events: CalEvent[];
  onAdd: () => void;
}) {
  const grouped = useMemo(() => {
    const g: Record<CalEvent["kind"], CalEvent[]> = { task: [], reminder: [], emi: [], bill: [] };
    for (const e of events) g[e.kind].push(e);
    return g;
  }, [events]);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-md border border-border bg-background/30 p-3">
        <div>
          <div className="text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
            {isToday(cursor) ? "Today" : format(cursor, "EEEE")}
          </div>
          <div className="text-lg font-semibold text-panel-foreground">
            {format(cursor, "d MMMM yyyy")}
          </div>
        </div>
        <Button size="sm" onClick={onAdd}>
          <Plus className="mr-1 h-4 w-4" />
          Add
        </Button>
      </div>
      {events.length === 0 && (
        <div className="rounded-md border border-dashed border-border bg-background/30 p-8 text-center text-sm text-muted-foreground">
          Nothing scheduled — a perfectly calm day. Tap Add to plan something.
        </div>
      )}
      {(Object.keys(grouped) as CalEvent["kind"][]).map(
        (k) =>
          grouped[k].length > 0 && (
            <div key={k}>
              <div className="mb-1.5 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
                {k}s
              </div>
              <div className="space-y-1.5">
                {grouped[k].map((e) => {
                  const Icon = kindStyles[k].icon;
                  return (
                    <Collapsible key={e.id}>
                      <div className={`rounded-md border ${kindStyles[k].chip}`}>
                        <CollapsibleTrigger className="group flex w-full items-center gap-2 px-3 py-2 text-left text-sm">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span
                            className={`flex-1 truncate ${e.done ? "line-through opacity-60" : ""}`}
                          >
                            {e.title}
                          </span>
                          {e.meta && (
                            <span className="hidden text-xs opacity-80 sm:inline">{e.meta}</span>
                          )}
                          <ChevronDown className="h-4 w-4 shrink-0 opacity-70 transition-transform group-data-[state=open]:rotate-180" />
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="border-t border-current/20 px-3 py-2 text-xs opacity-90">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                              <span>
                                <span className="opacity-60">Type:</span> {k}
                              </span>
                              <span>
                                <span className="opacity-60">Date:</span>{" "}
                                {format(e.date, "EEE, d MMM yyyy")}
                              </span>
                              {e.meta && (
                                <span>
                                  <span className="opacity-60">Detail:</span> {e.meta}
                                </span>
                              )}
                              {typeof e.done === "boolean" && (
                                <span>
                                  <span className="opacity-60">Status:</span>{" "}
                                  {e.done ? "Done" : "Open"}
                                </span>
                              )}
                            </div>
                          </div>
                        </CollapsibleContent>
                      </div>
                    </Collapsible>
                  );
                })}
              </div>
            </div>
          ),
      )}
    </div>
  );
}
