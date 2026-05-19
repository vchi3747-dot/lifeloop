import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Lock, Send, BookmarkPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { listMessages, sendMessage } from "@/lib/chat.functions";
import { createVaultItem } from "@/lib/vault.functions";

type Msg = {
  id: string;
  couple_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export function ChatPanel({
  myId,
  myName,
  partnerName,
  coupleId,
  active,
}: {
  myId: string | undefined;
  myName: string;
  partnerName: string;
  coupleId: string | undefined;
  active: boolean;
}) {
  const qc = useQueryClient();
  const listFn = useServerFn(listMessages);
  const sendFn = useServerFn(sendMessage);
  const vaultFn = useServerFn(createVaultItem);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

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

  // Realtime subscription
  useEffect(() => {
    if (!coupleId) return;
    const channel = supabase
      .channel(`messages:${coupleId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `couple_id=eq.${coupleId}` },
        () => qc.invalidateQueries({ queryKey: ["messages", coupleId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [coupleId, qc]);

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

  return (
    <section className="rise-in flex min-h-[520px] flex-col rounded-2xl border border-border bg-console/80 p-5 shadow-console backdrop-blur">
      <header className="mb-4 flex items-center justify-between border-b border-border pb-3">
        <div>
          <h2 className="text-lg font-semibold">Chat</h2>
          <p className="text-xs text-muted-foreground">
            Private thread between {myName} & {partnerName}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.2em] ${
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
                  <p className={`mt-1 text-[0.6rem] uppercase tracking-widest ${mine ? "text-ambient-foreground/70" : "text-muted-foreground"}`}>
                    {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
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
