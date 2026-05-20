import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Lock, Send, BookmarkPlus, Check, CheckCheck, Pencil, X as XIcon } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { listMessages, sendMessage, markChatSeen, getCoupleSeen } from "@/lib/chat.functions";
import { setChatStatus } from "@/lib/couple.functions";
import { createVaultItem } from "@/lib/vault.functions";

type Msg = {
  id: string;
  couple_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

function relativeFromNow(iso: string | null): string {
  if (!iso) return "—";
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function ChatPanel({
  myId,
  myName,
  partnerName,
  coupleId,
  active,
  myStatus,
  partnerStatus,
}: {
  myId: string | undefined;
  myName: string;
  partnerName: string;
  coupleId: string | undefined;
  active: boolean;
  myStatus: string | null;
  partnerStatus: string | null;
}) {
  const qc = useQueryClient();
  const listFn = useServerFn(listMessages);
  const sendFn = useServerFn(sendMessage);
  const vaultFn = useServerFn(createVaultItem);
  const markSeenFn = useServerFn(markChatSeen);
  const getSeenFn = useServerFn(getCoupleSeen);
  const setStatusFn = useServerFn(setChatStatus);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [, forceTick] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const [editingStatus, setEditingStatus] = useState(false);
  const [statusDraft, setStatusDraft] = useState(myStatus ?? "");
  useEffect(() => { setStatusDraft(myStatus ?? ""); }, [myStatus]);

  const saveStatus = async (value: string | null) => {
    try {
      await setStatusFn({ data: { status: value } });
      setEditingStatus(false);
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update status");
    }
  };

  const saveToVault = async (m: Msg) => {
    const who = m.sender_id === myId ? myName : partnerName;
    try {
      await vaultFn({
        data: {
          label: `${who} · ${new Date(m.created_at).toLocaleString()}`,
          value: m.body,
          category: "chat",
        },
      });
      toast.success("Saved to vault");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    }
  };

  const { data, isLoading } = useQuery({
    queryKey: ["messages", coupleId],
    queryFn: () => listFn(),
    enabled: !!coupleId,
  });

  const { data: seenData } = useQuery({
    queryKey: ["chat-seen", coupleId],
    queryFn: () => getSeenFn(),
    enabled: !!coupleId,
    refetchInterval: 30000,
  });

  // Realtime: new messages + partner's last_seen updates
  useEffect(() => {
    if (!coupleId) return;
    const messagesCh = supabase
      .channel(`messages:${coupleId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `couple_id=eq.${coupleId}` },
        () => qc.invalidateQueries({ queryKey: ["messages", coupleId] }),
      )
      .subscribe();
    const seenCh = supabase
      .channel(`members-seen:${coupleId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "couple_members", filter: `couple_id=eq.${coupleId}` },
        () => qc.invalidateQueries({ queryKey: ["chat-seen", coupleId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(messagesCh);
      supabase.removeChannel(seenCh);
    };
  }, [coupleId, qc]);

  // Tick every 30s so "last seen X min ago" stays fresh
  useEffect(() => {
    const t = setInterval(() => forceTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  // Mark my own last_seen whenever the chat is visible or new messages arrive
  useEffect(() => {
    if (!coupleId || !myId) return;
    markSeenFn().then(() => qc.invalidateQueries({ queryKey: ["chat-seen", coupleId] })).catch(() => {});
  }, [coupleId, myId, data?.messages?.length, markSeenFn, qc]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages?.length]);

  const send = async () => {
    const body = draft.trim();
    if (!body) return;
    setBusy(true);
    try {
      await sendFn({ data: { body } });
      setDraft("");
      qc.invalidateQueries({ queryKey: ["messages", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to send");
    } finally {
      setBusy(false);
    }
  };

  const messages = (data?.messages ?? []) as Msg[];

  const partnerSeenAt = useMemo(() => {
    const row = (seenData?.members ?? []).find((m) => m.user_id !== myId);
    return row?.last_seen_at ?? null;
  }, [seenData, myId]);

  // Last own message that's been seen by partner (for the single ✓✓ marker)
  const lastSeenOwnId = useMemo(() => {
    if (!partnerSeenAt) return null;
    const cutoff = new Date(partnerSeenAt).getTime();
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.sender_id === myId && new Date(m.created_at).getTime() <= cutoff) return m.id;
    }
    return null;
  }, [messages, myId, partnerSeenAt]);

  const partnerOnline = partnerSeenAt
    ? Date.now() - new Date(partnerSeenAt).getTime() < 60_000
    : false;

  return (
    <section className="rise-in flex h-[calc(100dvh-12rem)] min-h-[420px] flex-col rounded-2xl border border-border bg-console/80 p-5 shadow-console backdrop-blur">
      <header className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Chat</h2>
          <p className="truncate text-xs text-muted-foreground">
            {active ? (
              partnerOnline
                ? <><span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 align-middle" />{partnerName} is online</>
                : <>{partnerName} · last seen {relativeFromNow(partnerSeenAt)}</>
            ) : (
              <>Private thread between {myName} & {partnerName}</>
            )}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.2em] ${
            active
              ? "border border-ambient/40 bg-ambient-dim text-ambient"
              : "border border-border text-muted-foreground"
          }`}
        >
          {active ? "Live" : "Locked"}
        </span>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto pr-1">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-ambient" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <Lock className="h-5 w-5 opacity-60" />
            <p>{active ? "No messages yet. Say hi 👋" : "Chat unlocks once your partner joins."}</p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === myId;
            const seen = mine && lastSeenOwnId === m.id;
            return (
              <div key={m.id} className={`group flex items-end gap-1.5 ${mine ? "justify-end" : "justify-start"}`}>
                {mine && (
                  <button
                    type="button"
                    onClick={() => saveToVault(m)}
                    aria-label="Save to vault"
                    title="Save to vault"
                    className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-ambient"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                  </button>
                )}
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${
                    mine
                      ? "rounded-br-sm bg-ambient text-ambient-foreground shadow-glow"
                      : "rounded-bl-sm border border-border bg-background/60 text-foreground"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <p className={`mt-1 flex items-center justify-end gap-1 text-[0.6rem] uppercase tracking-widest ${mine ? "text-ambient-foreground/70" : "text-muted-foreground"}`}>
                    <span>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    {mine && (
                      seen
                        ? <CheckCheck className="h-3 w-3" aria-label="Seen" />
                        : <Check className="h-3 w-3 opacity-70" aria-label="Sent" />
                    )}
                  </p>
                </div>
                {!mine && (
                  <button
                    type="button"
                    onClick={() => saveToVault(m)}
                    aria-label="Save to vault"
                    title="Save to vault"
                    className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-ambient"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })
        )}
        {lastSeenOwnId && (
          <p className="pr-1 pt-1 text-right text-[0.6rem] uppercase tracking-widest text-muted-foreground">
            Seen by {partnerName} {relativeFromNow(partnerSeenAt)}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <div className="mt-3 flex items-end gap-2 border-t border-border pt-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (active) send();
            }
          }}
          rows={1}
          disabled={!active || busy}
          placeholder={active ? `Message ${partnerName}…` : "Waiting for your partner to join…"}
          className="flex-1 resize-none rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm outline-none focus:border-ambient focus:ring-2 focus:ring-ring disabled:opacity-60"
        />
        <button
          type="button"
          onClick={send}
          disabled={!active || busy || !draft.trim()}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-ambient text-ambient-foreground shadow-glow transition hover:brightness-110 disabled:opacity-50"
          aria-label="Send"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </div>
    </section>
  );
}
