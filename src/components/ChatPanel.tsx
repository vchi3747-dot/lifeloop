import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Lock, Send, BookmarkPlus, Check, CheckCheck, X as XIcon, Sparkles, UserPlus, ArrowRight, Copy, Share2, Reply, Paperclip, FileText, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { listMessages, sendMessage, markChatSeen, getCoupleSeen } from "@/lib/chat.functions";
import { createCouple, joinCouple } from "@/lib/couple.functions";
import { createVaultItem } from "@/lib/vault.functions";
import { uploadAttachment } from "@/lib/upload.functions";

type Msg = {
  id: string;
  couple_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  reply_to_id: string | null;
  attachment_url: string | null;
  attachment_type: string | null;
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

// Parse attachment info from message body (format: "[attachment]url|type\nbody")
function parseBody(body: string): { attachmentUrl: string | null; attachmentType: string | null; text: string } {
  if (body.startsWith("[attachment]")) {
    const newlineIdx = body.indexOf("\n");
    if (newlineIdx > 0) {
      const meta = body.slice("[attachment]".length, newlineIdx);
      const pipeIdx = meta.indexOf("|");
      if (pipeIdx > 0) {
        return {
          attachmentUrl: meta.slice(0, pipeIdx),
          attachmentType: meta.slice(pipeIdx + 1) || null,
          text: body.slice(newlineIdx + 1),
        };
      }
    }
  }
  return { attachmentUrl: null, attachmentType: null, text: body };
}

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
  const uploadAttachmentFn = useServerFn(uploadAttachment);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [attachmentPreview, setAttachmentPreview] = useState<{ url: string; type: string; name: string } | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [, forceTick] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const [replyingTo, setReplyingTo] = useState<{ id: string; body: string; senderName: string } | null>(null);
  const hasInitiallyLoaded = useRef(false);
  const hasScrolledInitial = useRef(false);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const [swipingMsgId, setSwipingMsgId] = useState<string | null>(null);
  const [swipeTranslate, setSwipeTranslate] = useState(0);

  // Couple linking state
  const [coupleMode, setCoupleMode] = useState<"chat" | "create" | "join">("chat");
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [linkBusy, setLinkBusy] = useState(false);

  const saveToVault = async (m: Msg) => {
    const who = m.sender_id === myId ? myName : partnerName;
    try {
      await createVaultItem({
        label: `${who} · ${new Date(m.created_at).toLocaleString()}`,
        value: m.body,
        category: "chat",
      });
      toast.success("Saved to vault");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    }
  };

  const { data, isLoading } = useQuery({
    queryKey: ["messages", coupleId],
    queryFn: () => listMessages(),
    enabled: !!coupleId,
  });

  const { data: seenData } = useQuery({
    queryKey: ["chat-seen", coupleId],
    queryFn: () => getCoupleSeen(),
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

  // Mark my own last_seen whenever the chat is visible, new messages arrive, or on a 30s heartbeat
  useEffect(() => {
    if (!coupleId || !myId) return;
    const ping = () => markChatSeen().then(() => qc.invalidateQueries({ queryKey: ["chat-seen", coupleId] })).catch(() => {});
    ping();
    const t = setInterval(ping, 30000);
    return () => clearInterval(t);
  }, [coupleId, myId, data?.messages?.length, qc]);

  useEffect(() => {
    if (!hasInitiallyLoaded.current) {
      hasInitiallyLoaded.current = true;
      return;
    }
    // First data load: scroll instantly to avoid the jarring jump when switching tabs
    if (!hasScrolledInitial.current) {
      hasScrolledInitial.current = true;
      endRef.current?.scrollIntoView({ behavior: "auto" });
    } else {
      // Subsequent new messages: smooth scroll
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [data?.messages?.length]);

  const handleCreateCouple = async () => {
    setLinkBusy(true);
    try {
      const res = await createCouple();
      setCreatedCode(res.couple?.invite_code ?? null);
      setCoupleMode("create");
      toast.success("Couple created! Share the code with your partner.");
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create couple");
    } finally { setLinkBusy(false); }
  };

  const handleJoinCouple = async () => {
    if (inviteCodeInput.trim().length < 4) return toast.error("Enter the invite code");
    setLinkBusy(true);
    try {
      await joinCouple({ code: inviteCodeInput.trim() });
      toast.success("Joined couple!");
      setCoupleMode("chat");
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to join");
    } finally { setLinkBusy(false); }
  };

  const copyCode = async () => {
    if (!createdCode) return;
    await navigator.clipboard.writeText(createdCode);
    toast.success("Code copied");
  };

  // Compress image using Canvas API
  const compressImage = useCallback(async (file: File, maxDim = 1920, quality = 0.8): Promise<Blob> => {
    if (!file.type.startsWith("image/")) return file;
    const img = await createImageBitmap(file);
    let w = img.width, h = img.height;
    if (w > maxDim || h > maxDim) {
      const ratio = Math.min(maxDim / w, maxDim / h);
      w = Math.round(w * ratio);
      h = Math.round(h * ratio);
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, w, h);
    const ext = file.type === "image/webp" ? "webp" : "jpeg";
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), ext, quality));
  }, []);

  // Upload file to Cloudflare R2
  const uploadFile = useCallback(async (file: File): Promise<{ url: string; type: string }> => {
    setUploading(true);
    try {
      const compressed = file.type.startsWith("image/")
        ? await compressImage(file)
        : file;
      // Convert to base64 for server function transport
      const bytes = compressed instanceof Blob
        ? await compressed.arrayBuffer()
        : await file.arrayBuffer();
      const uint8 = new Uint8Array(bytes);
      let binary = '';
      for (let i = 0; i < uint8.byteLength; i++) binary += String.fromCharCode(uint8[i]);
      const base64 = btoa(binary);
      const result = await uploadAttachmentFn({
        base64,
        fileName: file.name,
        contentType: compressed.type,
      });
      return result;
    } finally {
      setUploading(false);
    }
  }, [compressImage]);

  // Handle file selection
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    // Show preview
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setAttachmentPreview({ url, type: file.type, name: file.name });
    } else {
      setAttachmentPreview({ url: "", type: file.type, name: file.name });
    }
    // Reset input so same file can be re-selected
    e.target.value = "";
  };

  // Revoke object URL when preview is cleared
  const clearAttachment = useCallback(() => {
    if (attachmentPreview?.url) {
      URL.revokeObjectURL(attachmentPreview.url);
    }
    setAttachmentPreview(null);
    setSelectedFile(null);
  }, [attachmentPreview?.url]);

  const send = async () => {
    const body = draft.trim();
    if (!body && !selectedFile) return;
    setBusy(true);
    try {
      let attachmentUrl: string | null = null;
      let attachmentType: string | null = null;
      if (selectedFile) {
        const result = await uploadFile(selectedFile);
        attachmentUrl = result.url;
        attachmentType = result.type;
      }
      // Store attachment info in the message body (since DB columns don't exist yet)
      const bodyWithAttachment = attachmentUrl
        ? `[attachment]${attachmentUrl}|${attachmentType}\n${body}`
        : body;
      await sendMessage({ body: bodyWithAttachment, replyToId: replyingTo?.id ?? null });
      setDraft("");
      setReplyingTo(null);
      clearAttachment();
      qc.invalidateQueries({ queryKey: ["messages", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to send");
    } finally {
      setBusy(false);
    }
  };

  const messages = (data?.messages ?? []) as unknown as Msg[];

  // Build a lookup map for replied-to message bodies + sender (replied messages always appear earlier in the list)
  const messageLookupMap = useMemo(() => {
    const map = new Map<string, { body: string; sender_id: string }>();
    for (const m of messages) {
      map.set(m.id, { body: m.body, sender_id: m.sender_id });
    }
    return map;
  }, [messages]);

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

  return (        <section className="rise-in flex h-full min-h-0 flex-1 flex-col bg-transparent relative">
      {!coupleId ? (
        /* ---- Couple linking UI ---- */
        <div className="flex flex-1 flex-col items-center justify-center gap-5 py-8">
          {coupleMode === "chat" && (
            <div className="flex w-full max-w-sm flex-col gap-4">
              <div className="text-center">
                <Lock className="mx-auto h-8 w-8 text-ambient opacity-60" />
                <h3 className="mt-3 text-lg font-semibold">Link with your partner</h3>
                <p className="mt-1 text-sm text-muted-foreground">Chat is shared between you two. Connect now to get started.</p>
              </div>
              <button
                type="button"
                onClick={() => setCoupleMode("create")}
                className="flex w-full items-center justify-between rounded-2xl border border-border bg-background/40 p-4 text-left backdrop-blur hover:border-ambient/50 transition-colors"
              >
                <span className="flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-ambient" />
                  <span>
                    <span className="block text-sm font-semibold">Create a couple</span>
                    <span className="text-xs text-muted-foreground">Get an invite code to share</span>
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </button>
              <button
                type="button"
                onClick={() => setCoupleMode("join")}
                className="flex w-full items-center justify-between rounded-2xl border border-border bg-background/40 p-4 text-left backdrop-blur hover:border-ambient/50 transition-colors"
              >
                <span className="flex items-center gap-3">
                  <UserPlus className="h-5 w-5 text-ambient" />
                  <span>
                    <span className="block text-sm font-semibold">Join a couple</span>
                    <span className="text-xs text-muted-foreground">Enter your partner's invite code</span>
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
          )}

          {coupleMode === "create" && (
            <div className="flex w-full max-w-sm flex-col gap-4">
              <div className="text-center">
                <Sparkles className="mx-auto h-8 w-8 text-ambient" />
                <h3 className="mt-3 text-lg font-semibold">Share invite code</h3>
                <p className="mt-1 text-sm text-muted-foreground">Your partner installs the app and enters this code to connect.</p>
              </div>
              {!createdCode ? (
                <button
                  type="button"
                  onClick={handleCreateCouple}
                  disabled={linkBusy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-ambient px-4 py-3 text-sm font-semibold text-ambient-foreground shadow-glow transition hover:brightness-110 disabled:opacity-60"
                >
                  {linkBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Generate invite code
                </button>
              ) : (
                <>
                  <div className="rounded-2xl border border-ambient/40 bg-ambient-dim p-6 text-center shadow-glow">
                    <p className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Invite code</p>
                    <p className="mt-2 text-4xl font-bold tracking-[0.4em] tabular-nums">{createdCode}</p>
                    <p className="mt-2 text-xs text-muted-foreground">Expires in 7 days</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={copyCode}
                      className="flex items-center justify-center gap-2 rounded-xl border border-border bg-background/40 py-3 text-sm hover:border-ambient/40 transition-colors"
                    >
                      <Copy className="h-4 w-4" /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!createdCode) return;
                        const text = `Join me on Lyfelon. My invite code is ${createdCode}`;
                        if (navigator.share) {
                          try { await navigator.share({ title: "Lyfelon", text }); } catch { /* */ }
                        } else {
                          await navigator.clipboard.writeText(text);
                          toast.success("Invite message copied");
                        }
                      }}
                      className="flex items-center justify-center gap-2 rounded-xl border border-border bg-background/40 py-3 text-sm hover:border-ambient/40 transition-colors"
                    >
                      <Share2 className="h-4 w-4" /> Share
                    </button>
                  </div>
                  <p className="text-center text-xs text-muted-foreground">Waiting for your partner to join using this code…</p>
                </>
              )}
              <button
                type="button"
                onClick={() => { setCoupleMode("chat"); setCreatedCode(null); }}
                className="block w-full text-center text-xs text-muted-foreground hover:text-foreground"
              >
                Back
              </button>
            </div>
          )}

          {coupleMode === "join" && (
            <div className="flex w-full max-w-sm flex-col gap-4">
              <div className="text-center">
                <UserPlus className="mx-auto h-8 w-8 text-ambient" />
                <h3 className="mt-3 text-lg font-semibold">Enter invite code</h3>
                <p className="mt-1 text-sm text-muted-foreground">Get the code from your partner.</p>
              </div>
              <input
                value={inviteCodeInput}
                onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-border bg-background/60 px-3 py-3 text-center text-2xl tracking-[0.4em] tabular-nums uppercase outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
                placeholder="ABC123"
                maxLength={8}
              />
              <button
                type="button"
                onClick={handleJoinCouple}
                disabled={linkBusy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-ambient px-4 py-3 text-sm font-semibold text-ambient-foreground shadow-glow transition hover:brightness-110 disabled:opacity-60"
              >
                {linkBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                Join couple
              </button>
              <button
                type="button"
                onClick={() => setCoupleMode("chat")}
                className="block w-full text-center text-xs text-muted-foreground hover:text-foreground"
              >
                Back
              </button>
            </div>
          )}
        </div>
      ) : !active ? (
        /* ---- Couple pending (partner hasn't joined yet) ---- */
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-8">
          <Lock className="h-8 w-8 text-ambient opacity-60" />
          <div className="text-center">
            <h3 className="text-lg font-semibold">Waiting for {partnerName}</h3>
            <p className="mt-1 text-sm text-muted-foreground">Share the invite code with your partner so they can join.</p>
          </div>
          {createdCode && (
            <>
              <div className="rounded-2xl border border-ambient/40 bg-ambient-dim p-5 text-center shadow-glow">
                <p className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Invite code</p>
                <p className="mt-2 text-3xl font-bold tracking-[0.4em] tabular-nums">{createdCode}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={copyCode}
                  className="flex items-center gap-2 rounded-xl border border-border bg-background/40 px-4 py-2 text-sm hover:border-ambient/40"
                >
                  <Copy className="h-4 w-4" /> Copy
                </button>
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => qc.invalidateQueries({ queryKey: ["me"] })}
            className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
          >
            Refresh status
          </button>
        </div>
      ) : (
        /* ---- Active chat ---- */
        <>
          {/* Messages area - only this scrolls */}
          <div className="flex-1 space-y-2 overflow-y-auto min-h-0 px-3 pb-24 md:pb-0">
            {isLoading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-ambient" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                <Lock className="h-5 w-5 opacity-60" />
                <p>No messages yet. Say hi 👋</p>
              </div>
            ) : (
              messages.map((m) => {
                const mine = m.sender_id === myId;
                const seen = mine && lastSeenOwnId === m.id;
                const replied = m.reply_to_id ? messageLookupMap.get(m.reply_to_id) : null;
                 const isReplying = replyingTo?.id === m.id;
                const { attachmentUrl: msgAttUrl, attachmentType: msgAttType, text: msgText } = parseBody(m.body);
                return (
                  <div
                    key={m.id}
                    className={`group flex items-end gap-1.5 swipe-row ${mine ? "justify-end" : "justify-start"}`}
                    style={swipingMsgId === m.id
                      ? { transform: `translateX(${swipeTranslate}px)`, transition: 'none' }
                      : {}
                    }
                    onTouchStart={(e) => {
                      touchStartX.current = e.touches[0].clientX;
                      touchStartY.current = e.touches[0].clientY;
                      setSwipingMsgId(m.id);
                      setSwipeTranslate(0);
                    }}
                    onTouchMove={(e) => {
                      if (swipingMsgId !== m.id) return;
                      const dx = e.touches[0].clientX - touchStartX.current;
                      const dy = e.touches[0].clientY - touchStartY.current;
                      // Only track horizontal movement
                      if (Math.abs(dx) > Math.abs(dy)) {
                        // My messages: only swipe left (negative), Partner messages: only swipe right (positive)
                        const clamped = mine
                          ? Math.min(0, Math.max(-120, dx))
                          : Math.max(0, Math.min(120, dx));
                        setSwipeTranslate(clamped);
                      }
                    }}
                    onTouchEnd={(e) => {
                      const dx = e.changedTouches[0].clientX - touchStartX.current;
                      const dy = e.changedTouches[0].clientY - touchStartY.current;
                      const isHorizontal = Math.abs(dx) > Math.abs(dy) * 2;
                      let shouldReply = false;
                      if (mine) {
                        // Swipe LEFT on my messages to reply
                        shouldReply = isHorizontal && dx < -40;
                      } else {
                        // Swipe RIGHT on partner's messages to reply
                        shouldReply = isHorizontal && dx > 40;
                      }
                      if (shouldReply) {
                        const senderName = m.sender_id === myId ? myName : partnerName;
                        setReplyingTo({ id: m.id, body: m.body, senderName });
                      }
                      // Animate back to position
                      setSwipingMsgId(null);
                      setSwipeTranslate(0);
                    }}
                  >
                    {mine && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const senderName = m.sender_id === myId ? myName : partnerName;
                            setReplyingTo({ id: m.id, body: m.body, senderName });
                          }}
                          aria-label="Reply"
                          title="Reply"
                          className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-ambient"
                        >
                          <Reply className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => saveToVault(m)}
                          aria-label="Save to vault"
                          title="Save to vault"
                          className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-ambient"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    <div
                      className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${
                        mine
                          ? "rounded-br-sm bg-ambient text-ambient-foreground shadow-glow"
                          : "rounded-bl-sm border border-border bg-background/60 text-foreground"
                      } ${isReplying ? "ring-2 ring-ambient" : ""}`}
                    >
                      {/* Replied message preview */}
                      {replied && (
                        <div className={`mb-1.5 rounded-lg border-l-2 px-2 py-1 text-xs ${
                          mine
                            ? "border-ambient-foreground/40 bg-ambient-foreground/10"
                            : "border-ambient/40 bg-background/40"
                        }`}>
                          <p className="font-semibold text-[0.65rem] uppercase tracking-wider">
                            {replied.sender_id === myId ? myName : partnerName}
                          </p>
                          <p className="mt-0.5 truncate text-muted-foreground">{replied.body}</p>
                        </div>
                      )}
                      {msgAttUrl && (
                        <div className="mb-1.5 rounded-lg overflow-hidden">
                          {msgAttType?.startsWith("image/") ? (
                            <img
                              src={msgAttUrl}
                              alt="Attachment"
                              className="max-h-60 w-full object-cover rounded-lg cursor-pointer transition-transform hover:scale-[1.02]"
                              onClick={() => window.open(msgAttUrl, "_blank")}
                              loading="lazy"
                            />
                          ) : (
                            <a
                              href={msgAttUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 rounded-lg border border-border bg-background/40 px-3 py-2 text-xs hover:border-ambient/40 transition-colors"
                            >
                              <FileText className="h-4 w-4 text-ambient shrink-0" />
                              <span className="truncate text-foreground">
                                {msgAttType || "Attachment"}
                              </span>
                            </a>
                          )}
                        </div>
                      )}
                      {msgText && <p className="whitespace-pre-wrap break-words">{msgText}</p>}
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
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const senderName = m.sender_id === myId ? myName : partnerName;
                            setReplyingTo({ id: m.id, body: m.body, senderName });
                          }}
                          aria-label="Reply"
                          title="Reply"
                          className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-ambient"
                        >
                          <Reply className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => saveToVault(m)}
                          aria-label="Save to vault"
                          title="Save to vault"
                          className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-ambient"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })
            )}
            {lastSeenOwnId && (
              <p className="pt-1 text-right text-[0.6rem] uppercase tracking-widest text-muted-foreground">
                Seen by {partnerName} {relativeFromNow(partnerSeenAt)}
              </p>
            )}
            <div ref={endRef} />
            {/* Encryption watermark */}
            <div className="sticky bottom-0 flex justify-center pb-1 pointer-events-none select-none">
              <span className="inline-flex items-center gap-1 rounded-full border border-border/30 bg-background/40 px-2.5 py-0.5 text-[0.55rem] uppercase tracking-widest text-muted-foreground/40 backdrop-blur-sm">
                <Lock className="h-2.5 w-2.5" />
                End-to-end encrypted — only you two can read
              </span>
            </div>
          </div>

          {/* Bars container - absolute on mobile (sits above bottom nav), static flow on desktop */}
          <div className="md:static md:block absolute bottom-0 inset-x-0 z-10 bg-console/95 backdrop-blur">
            {/* Reply preview bar */}
            {replyingTo && (
              <div className="flex items-center gap-2 border-t border-border bg-background/40 px-3 py-1.5">
                <Reply className="h-3.5 w-3.5 shrink-0 text-ambient" />
                <div className="min-w-0 flex-1">
                  <p className="text-[0.6rem] font-semibold uppercase tracking-wider text-ambient">
                    Replying to {replyingTo.senderName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{replyingTo.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground"
                  aria-label="Cancel reply"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {/* Attachment preview bar */}
            {attachmentPreview && (
              <div className="flex items-center gap-2 border-t border-border bg-background/40 px-3 py-1.5">
                {attachmentPreview.type.startsWith("image/") ? (
                  <img src={attachmentPreview.url} alt="" className="h-8 w-8 rounded object-cover" />
                ) : (
                  <FileText className="h-5 w-5 text-ambient" />
                )}
                <span className="flex-1 truncate text-xs text-muted-foreground">{attachmentPreview.name}</span>
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-ambient" />
                ) : (
                  <button
                    type="button"
                    onClick={clearAttachment}
                    className="shrink-0 rounded-md p-0.5 text-muted-foreground hover:text-destructive transition-colors"
                    aria-label="Remove attachment"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
            {/* Typing bar - flush to bottom */}
            <div className="flex items-end gap-2 border-t border-border pt-2 px-3 pb-3 md:pb-1">
              {/* File picker button */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={handleFileSelect}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background/60 text-muted-foreground transition hover:text-ambient hover:border-ambient/40 disabled:opacity-50"
                aria-label="Attach file"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
              </button>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={1}
                disabled={busy}
                placeholder={`Message ${partnerName}…`}
                className="flex-1 resize-none rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm outline-none focus:border-ambient focus:ring-2 focus:ring-ring disabled:opacity-60"
              />
              <button
                type="button"
                onClick={send}
                disabled={busy || (!draft.trim() && !selectedFile)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-ambient text-ambient-foreground shadow-glow transition hover:brightness-110 disabled:opacity-50"
                aria-label="Send"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
