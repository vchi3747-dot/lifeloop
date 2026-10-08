import { useCallback, useEffect, useState } from "react";
import { FlaskConical, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, type EventRow } from "./api";
import { Button, Card, CopyButton, inputClass, SectionTitle, StatusPill } from "./ui";

const REFRESH_MS = 5000;

export default function EventsTab() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (kind) params.set("kind", kind);
      if (status) params.set("status", status);
      const data = await api<{ events: EventRow[] }>(`/api/events?${params.toString()}`);
      setEvents(data.events);
    } catch (e) {
      if (e instanceof Error && !e.message.includes("Unauthorized")) {
        // silent on poll errors; manual refresh surfaces them
      }
    }
  }, [kind, status]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const clearLog = async () => {
    if (!confirm("Clear the entire event log?")) return;
    setBusy(true);
    try {
      const res = await api<{ removed: number }>("/api/events", { method: "DELETE" });
      toast.success(`Cleared ${res.removed} events`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to clear");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Simulator onRan={load} />

      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionTitle hint="Live log of webhook events and actions taken. Polls every 5s.">
            Event log
          </SectionTitle>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className={`${inputClass} w-auto`}
            >
              <option value="">All kinds</option>
              <option value="comment">Comments</option>
              <option value="message">Messages</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={`${inputClass} w-auto`}
            >
              <option value="">All statuses</option>
              <option value="matched">Matched</option>
              <option value="dry_run">Dry-run</option>
              <option value="error">Error</option>
              <option value="unmatched">Unmatched</option>
              <option value="ignored">Ignored</option>
            </select>
            <Button variant="outline" onClick={() => void load()}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
            <Button variant="danger" onClick={() => void clearLog()} disabled={busy}>
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </Button>
          </div>
        </div>

        {events.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">
            No events yet. Point Meta's webhook at this app (Settings tab), or run a simulation.
          </p>
        ) : (
          <div className="space-y-2">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-border/60 bg-background/40 px-3 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                    {ev.kind}
                  </span>
                  <StatusPill status={ev.status} />
                  {ev.rule_name && (
                    <span className="rounded-full bg-ambient-dim px-2 py-0.5 text-[0.6rem] font-semibold text-ambient">
                      {ev.rule_name}
                    </span>
                  )}
                  {ev.action && ev.action !== "none" && (
                    <span className="font-mono text-[0.65rem] text-muted-foreground">
                      → {ev.action}
                    </span>
                  )}
                  <span className="ml-auto tabular-nums text-[0.65rem] text-muted-foreground">
                    {formatTime(ev.created_at)}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  {ev.actor && (
                    <span className="font-semibold text-foreground/90">@{ev.actor}</span>
                  )}
                  {ev.text && (
                    <span className="min-w-0 break-words text-muted-foreground">
                      “{truncate(ev.text, 140)}”
                    </span>
                  )}
                </div>
                {(ev.detail || ev.target_id) && (
                  <div className="mt-1 font-mono text-[0.65rem] text-muted-foreground/80">
                    {ev.target_id && <span>{ev.target_id} · </span>}
                    {ev.detail}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function Simulator({ onRan }: { onRan: () => void }) {
  const [kind, setKind] = useState<"comment" | "message">("comment");
  const [username, setUsername] = useState("test_user");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);

  const run = async () => {
    if (!text.trim()) return toast.error("Enter some text to simulate");
    setBusy(true);
    try {
      const res = await api<{
        result: { status: string; action: string; ruleName?: string; detail?: string };
        note: string;
      }>("/api/simulate", { method: "POST", body: JSON.stringify({ kind, text, username }) });
      const r = res.result;
      setLastResult(
        `${r.status} · ${r.action}${r.ruleName ? ` · ${r.ruleName}` : ""}${r.detail ? ` — ${r.detail}` : ""}`,
      );
      onRan();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Simulation failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <SectionTitle hint="Replays an inbound comment or DM through the rules engine without calling Meta.">
        <span className="inline-flex items-center gap-1.5">
          <FlaskConical className="h-3.5 w-3.5" /> Simulator
        </span>
      </SectionTitle>
      <div className="grid gap-3 sm:grid-cols-[120px_160px_1fr_auto]">
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as "comment" | "message")}
          className={inputClass}
        >
          <option value="comment">Comment</option>
          <option value="message">DM</option>
        </select>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="username"
          className={inputClass}
        />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void run()}
          placeholder={kind === "comment" ? 'e.g. "LINK please"' : 'e.g. "price?"'}
          className={inputClass}
        />
        <Button onClick={() => void run()} disabled={busy}>
          {busy ? "Running…" : "Run"}
        </Button>
      </div>
      {lastResult && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-3 py-2">
          <span className="font-mono text-[0.7rem] text-muted-foreground">{lastResult}</span>
          <span className="ml-auto">
            <CopyButton value={lastResult} label="Copy result" />
          </span>
        </div>
      )}
    </Card>
  );
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
