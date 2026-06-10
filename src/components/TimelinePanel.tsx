import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { CheckCircle2, Heart, ListChecks, BellRing, Trash2, RotateCcw, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { listNotifications } from "@/lib/notifications.functions";

type Notif = {
  id: string;
  actor_id: string;
  entity: string;
  entity_id: string | null;
  action: string;
  message: string | null;
  created_at: string;
};

function iconFor(entity: string, action: string) {
  if (action === "completed" || action === "fulfilled") return CheckCircle2;
  if (action === "deleted") return Trash2;
  if (action === "reopened") return RotateCcw;
  if (entity === "wish") return Heart;
  if (entity === "reminder") return BellRing;
  if (entity === "task") return ListChecks;
  return Sparkles;
}

function isMilestone(action: string) {
  return action === "completed" || action === "fulfilled";
}

export function TimelinePanel({
  coupleId,
  myId,
  myName,
  partnerName,
}: {
  coupleId: string | undefined;
  myId: string | undefined;
  myName: string;
  partnerName: string;
}) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["notifications", coupleId],
    queryFn: () => listNotifications(),
    enabled: !!coupleId,
  });

  useEffect(() => {
    if (!coupleId) return;
    const channel = supabase
      .channel(`timeline:${coupleId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `couple_id=eq.${coupleId}` },
        () => qc.invalidateQueries({ queryKey: ["notifications", coupleId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [coupleId, qc]);

  const notifs = (data?.notifications ?? []) as Notif[];

  // Only show completed/fulfilled milestones in the timeline (issue #12)
  const completedNotifs = notifs.filter((n) => n.action === "completed" || n.action === "fulfilled");

  // Group by date
  const groups = completedNotifs.reduce<Record<string, Notif[]>>((acc, n) => {
    const key = format(new Date(n.created_at), "yyyy-MM-dd");
    (acc[key] ||= []).push(n);
    return acc;
  }, {});
  const dayKeys = Object.keys(groups).sort((a, b) => (a < b ? 1 : -1));

  return (
    <section className="rise-in rounded-2xl bg-console p-1 shadow-console flex flex-col flex-1 min-h-0" style={{ animationDelay: "60ms" }}>
      <div className="relative flex flex-col flex-1 min-h-0 rounded-xl border border-border bg-console/80 backdrop-blur">
        <header className="sticky top-0 z-10 backdrop-blur-xl bg-console/90 rounded-t-xl px-6 pt-6 pb-4 md:px-8 md:pt-8 md:pb-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">Our timeline</p>
              <h2 className="mt-1 text-2xl font-light text-foreground sm:text-3xl">Everything you & {partnerName} have done together</h2>
            </div>
            <span className="rounded-full border border-ambient/35 bg-ambient-dim px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-ambient shrink-0">
              {completedNotifs.length} milestones
            </span>
          </div>
        </header>

        <div className="px-6 pb-6 md:px-8 md:pb-8">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading your shared story…</p>
        ) : completedNotifs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <Sparkles className="mx-auto mb-3 h-6 w-6 text-ambient" />
            <p className="text-sm text-muted-foreground">{`No completed milestones yet. When you or ${partnerName} finish a task or fulfill a wish, it will show up here.`}</p>
          </div>
        ) : (
          <ol className="relative space-y-6">
            {dayKeys.map((day) => (
              <li key={day}>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  {format(new Date(day), "EEEE, d MMM yyyy")}
                </p>
                <ul className="relative space-y-3 border-l border-border pl-5">
                  {groups[day].map((n) => {
                    const Icon = iconFor(n.entity, n.action);
                    const actor = n.actor_id === myId ? myName : partnerName;
                    const mine = n.actor_id === myId;
                    return (
                      <li key={n.id} className="relative">
                        <span className={`absolute -left-[27px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full border ${isMilestone(n.action) ? "border-ambient bg-ambient shadow-glow" : "border-border bg-background"}`}>
                          <Icon className={`h-2.5 w-2.5 ${isMilestone(n.action) ? "text-ambient-foreground" : "text-muted-foreground"}`} />
                        </span>
                        <div className="rounded-lg border border-border bg-background/40 p-3">
                          <p className="text-sm text-foreground">
                            <span className={`font-semibold ${mine ? "text-ambient" : "text-emerald-400"}`}>{actor}</span> {n.message}
                          </p>
                          <p className="mt-1 text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                            {format(new Date(n.created_at), "HH:mm")} · {n.entity}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ol>
        )}
        </div>
      </div>
    </section>
  );
}
