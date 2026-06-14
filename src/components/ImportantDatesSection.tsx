import { useState, useMemo } from "react";
import { format } from "date-fns";
import {
  Heart, Cake, Users, Star, Plus, CalendarDays, Clock,
} from "lucide-react";
import { AddDateDialog, type NewDate } from "@/components/AddDateDialog";
import type { DialogProps } from "@radix-ui/react-dialog";

export type ImportantDate = {
  id: string;
  title: string;
  date: string; // "YYYY-MM-DD"
  category: string;
  notes: string;
  reminder_schedule: number;
  created_by: string;
  created_at: string;
  active: boolean;
};

function countdownInfo(dateStr: string): { label: string; urgent: boolean; icon: typeof CalendarDays } {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const date = new Date(dateStr + "T00:00:00");
  const diff = Math.round((date.getTime() - today.getTime()) / 86400000);

  if (diff === 0) return { label: "Today 🎉", urgent: true, icon: Star };
  if (diff === 1) return { label: "Tomorrow", urgent: true, icon: CalendarDays };
  if (diff > 0) return { label: `${diff} Days Remaining`, urgent: false, icon: Clock };

  // Past date — calculate next occurrence for annual events (birthdays, anniversaries)
  const next = new Date(today.getFullYear(), date.getMonth(), date.getDate());
  if (next <= today) next.setFullYear(next.getFullYear() + 1);
  const nextDiff = Math.round((next.getTime() - today.getTime()) / 86400000);
  return { label: `${nextDiff} Days Remaining`, urgent: false, icon: Clock };
}

function categoryIcon(cat: string) {
  const c = cat.toLowerCase();
  if (c.includes("birthday")) return Cake;
  if (c.includes("family")) return Users;
  if (c.includes("relationship") || c.includes("anniversary") || c.includes("engagement") || c.includes("wedding") || c.includes("proposal")) return Heart;
  return Star;
}

export function ImportantDatesSection({
  dates,
  myId,
  myName,
  partnerName,
  onDelete,
  onUpdate,
  onAdd,
}: {
  dates: ImportantDate[];
  myId: string | undefined;
  myName: string;
  partnerName: string;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<NewDate & { active?: boolean }>) => Promise<void>;
  onAdd: (d: NewDate) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [editDate, setEditDate] = useState<ImportantDate | null>(null);

  const sorted = useMemo(() => {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const nextOccurrence = (dateStr: string) => {
      const d = new Date(dateStr + "T00:00:00");
      if (d > now) return d;
      // Try this year first
      const thisYear = new Date(now.getFullYear(), d.getMonth(), d.getDate());
      if (thisYear > now) return thisYear;
      // This year's date already passed — jump to next year
      thisYear.setFullYear(thisYear.getFullYear() + 1);
      return thisYear;
    };
    return [...dates]
      .filter((d) => d.active)
      .sort((a, b) => nextOccurrence(a.date).getTime() - nextOccurrence(b.date).getTime());
  }, [dates]);

  const handleEditSave = async (d: NewDate & { id?: string }) => {
    if (d.id) {
      await onUpdate(d.id, d);
      setEditDate(null);
    }
  };

  return (
    <section className="rise-in rounded-2xl bg-console p-1 shadow-console" style={{ animationDelay: "80ms" }}>
      <div className="h-full rounded-xl border border-border bg-panel p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Important dates
          </h2>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="rounded-md border border-ambient/35 bg-ambient-dim px-3 py-1.5 text-xs font-semibold text-ambient transition-colors hover:bg-ambient/15 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <Plus className="mr-1 inline h-3 w-3" /> Add
          </button>
        </div>

        {sorted.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <CalendarDays className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No important dates added yet.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add anniversaries, birthdays, and special moments to never forget them.
            </p>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="mt-4 rounded-md border border-ambient/35 bg-ambient-dim px-4 py-2 text-xs font-semibold text-ambient hover:bg-ambient/15"
            >
              <Plus className="mr-1 inline h-3 w-3" /> Add Important Date
            </button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {sorted.map((d) => {
              const cd = countdownInfo(d.date);
              const Icon = categoryIcon(d.category);
              const isPast = new Date(d.date + "T00:00:00") < new Date(new Date().toDateString());
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setEditDate(d)}
                  className="w-full text-left rounded-lg border border-border bg-background/35 p-4 transition-colors hover:border-ambient/45 hover:bg-ambient-dim/10 cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                      cd.urgent
                        ? "border-ambient/40 bg-ambient-dim text-ambient"
                        : "border-border bg-background/40 text-muted-foreground"
                    }`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-panel-foreground">{d.title}</p>
                        <span className="shrink-0 rounded-full border border-border bg-background/60 px-2 py-0.5 text-[0.55rem] font-semibold uppercase tracking-widest text-muted-foreground">
                          {d.category}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        {format(new Date(d.date + "T00:00:00"), "PPP")}
                        {isPast && <span className="ml-1 text-[0.6rem] text-muted-foreground/60">(annual)</span>}
                      </p>
                      <p className={`mt-2 flex items-center gap-1 text-xs font-semibold tabular-nums ${
                        cd.urgent ? "text-ambient" : "text-muted-foreground"
                      }`}>
                        <cd.icon className="h-3 w-3" /> {cd.label}
                      </p>
                      {d.notes && (
                        <p className="mt-2 text-[0.7rem] text-muted-foreground italic">
                          {d.notes}
                        </p>
                      )}
                      <p className="mt-2 text-[0.6rem] text-right text-muted-foreground">
                        Added by {d.created_by === myId ? myName : partnerName}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Date Dialog */}
      <AddDateDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onAdd={(d) => {
          onAdd(d as NewDate);
          setAddOpen(false);
        }}
      />

      {/* Edit Date Dialog */}
      {editDate && (
        <AddDateDialog
          open={!!editDate}
          onOpenChange={(v) => { if (!v) setEditDate(null); }}
          onAdd={handleEditSave}
          onDelete={(id) => { onDelete(id); setEditDate(null); }}
          editData={{
            id: editDate.id,
            title: editDate.title,
            date: editDate.date,
            category: editDate.category,
            notes: editDate.notes,
            reminderSchedule: editDate.reminder_schedule,
          }}
        />
      )}
    </section>
  );
}
