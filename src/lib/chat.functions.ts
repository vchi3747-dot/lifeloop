import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserId } from "@/lib/auth";
import { getSharedKey, encryptMessage, decryptMessage } from "@/lib/encryption";

// ---------------------------------------------------------------------------
// In-memory cache for unwrapped shared CryptoKeys per couple
// ---------------------------------------------------------------------------
const sharedKeyCache = new Map<string, CryptoKey>();

async function ensureSharedKey(coupleId: string): Promise<CryptoKey> {
  const cached = sharedKeyCache.get(coupleId);
  if (cached) return cached;

  const { data: couple, error } = await supabase
    .from("couples")
    .select("encryption_salt, encrypted_key")
    .eq("id", coupleId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!couple?.encryption_salt || !couple?.encrypted_key) {
    throw new Error("Chat encryption not set up for this couple");
  }

  const key = await getSharedKey(coupleId, couple.encryption_salt, couple.encrypted_key);
  sharedKeyCache.set(coupleId, key);
  return key;
}

export async function listMessages() {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from("messages")
    .select("id, couple_id, sender_id, body, created_at, reply_to_id")
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) throw new Error(error.message);

  // If no messages, return early
  if (!data || data.length === 0) return { messages: [] };

  // Get the shared key for decryption
  const coupleId = data[0].couple_id;
  let key: CryptoKey | null = null;
  try {
    key = await ensureSharedKey(coupleId);
  } catch {
    // If encryption isn't set up, fall back to returning plaintext (e.g. migrated couples)
    return { messages: data };
  }

  // Decrypt each message body
  const messages = await Promise.all(
    data.map(async (m) => {
      try {
        const body = await decryptMessage(key!, m.body);
        return { ...m, body };
      } catch {
        // If decryption fails (legacy plaintext messages), return as-is
        return m;
      }
    }),
  );

  return { messages };
}

export async function sendMessage(input: { body: string; replyToId?: string | null; attachmentUrl?: string | null; attachmentType?: string | null }) {
  const data = z.object({
    body: z.string().trim().min(1).max(4000),
    replyToId: z.string().uuid().nullable().optional(),
    attachmentUrl: z.string().url().nullable().optional(),
    attachmentType: z.string().nullable().optional(),
  }).parse(input);
  const userId = await getCurrentUserId();

  const { data: me, error: pErr } = await supabase
    .from("profiles")
    .select("couple_id")
    .eq("id", userId)
    .maybeSingle();
  if (pErr) throw new Error(pErr.message);
  if (!me?.couple_id) throw new Error("Join a couple first");

  // Encrypt the message body before storing (fall back to plaintext if encryption isn't set up yet)
  let messageBody = data.body.trim();
  try {
    const sharedKey = await ensureSharedKey(me.couple_id);
    messageBody = await encryptMessage(sharedKey, messageBody);
  } catch {
    // Encryption not configured for this couple yet — send as plaintext
  }

  const { data: inserted, error } = await supabase
    .from("messages")
    .insert({
      couple_id: me.couple_id,
      sender_id: userId,
      body: messageBody,
      reply_to_id: data.replyToId ?? null,
    } as any)
    .select("id, couple_id, sender_id, body, created_at, reply_to_id")
    .single();
  if (error) {
    // RLS will reject when status != 'active'
    if (/row-level security/i.test(error.message)) {
      throw new Error("Chat unlocks once your partner joins");
    }
    throw new Error(error.message);
  }

  // Fire push notification to partner via edge function (best-effort)
  if (inserted) {
    supabase.functions
      .invoke("send-chat-push", {
        body: { record: inserted },
      })
      .catch((err) => {
        console.error("[Push] Edge function invoke failed:", err);
      });
  }

  return { ok: true };
}

export async function markChatSeen() {
  const userId = await getCurrentUserId();
  const { data: me } = await supabase.from("profiles").select("couple_id").eq("id", userId).maybeSingle();
  if (!me?.couple_id) return { ok: true };
  await supabase
    .from("couple_members")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("couple_id", me.couple_id)
    .eq("user_id", userId);
  return { ok: true };
}

export async function getCoupleSeen() {
  const userId = await getCurrentUserId();
  const { data: me } = await supabase.from("profiles").select("couple_id").eq("id", userId).maybeSingle();
  if (!me?.couple_id) return { members: [] as { user_id: string; last_seen_at: string }[] };
  const { data, error } = await supabase
    .from("couple_members")
    .select("user_id, last_seen_at")
    .eq("couple_id", me.couple_id);
  if (error) throw new Error(error.message);
  return { members: data ?? [] };
}
