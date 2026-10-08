import { timingSafeEqual, verifyWebhookSignature } from "./auth";
import { getSettings } from "./db";
import { processComment, processMessage } from "./engine";
import type { Env, Inbound } from "./types";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * GET /webhook — Meta's verification handshake.
 * https://developers.facebook.com/docs/instagram-platform/webhooks
 */
export async function handleVerify(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode !== "subscribe" || !challenge) {
    return new Response("Bad request", { status: 400 });
  }
  const settings = await getSettings(env);
  if (!settings.verify_token) {
    return new Response("Verify token is not configured — set it in the dashboard Settings tab", {
      status: 403,
    });
  }
  if (!token || !timingSafeEqual(token, settings.verify_token)) {
    return new Response("Invalid verify token", { status: 403 });
  }
  return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
}

/** Flatten Meta's webhook payload into typed inbound events. */
export function parseInbound(payload: unknown): Inbound[] {
  const out: Inbound[] = [];
  const p = payload as {
    object?: string;
    entry?: Array<{
      messaging?: unknown[];
      changes?: Array<{ field?: string; value?: Record<string, unknown> }>;
    }>;
  };
  if (!p || p.object !== "instagram" || !Array.isArray(p.entry)) return out;

  for (const entry of p.entry) {
    // Documented messages shape: entry.messaging[]
    if (Array.isArray(entry.messaging)) out.push(...parseMessaging(entry.messaging));

    // Comments (and messages under changes for some login types): entry.changes[]
    if (Array.isArray(entry.changes)) {
      for (const change of entry.changes) {
        if (change.field === "comments") {
          const c = parseCommentChange(change.value);
          if (c) out.push(c);
        } else if (change.field === "messages") {
          const v = change.value as { messaging?: unknown[] } | undefined;
          if (Array.isArray(v?.messaging)) out.push(...parseMessaging(v.messaging));
        }
      }
    }
  }
  return out;
}

function parseCommentChange(v: Record<string, unknown> | undefined): Inbound | null {
  if (!v) return null;
  // Business Login payload uses `id`, Facebook Login payload uses `comment_id`.
  const commentId = (v.comment_id ?? v.id) as string | undefined;
  if (!commentId) return null;
  const from = (v.from ?? {}) as { id?: string; username?: string };
  const media = (v.media ?? {}) as { id?: string };
  return {
    kind: "comment",
    commentId: String(commentId),
    mediaId: media.id ? String(media.id) : "",
    parentId: v.parent_id ? String(v.parent_id) : null,
    text: typeof v.text === "string" ? v.text : "",
    fromId: from.id ? String(from.id) : "",
    fromUsername: from.username ? String(from.username) : "",
  };
}

function parseMessaging(list: unknown[]): Inbound[] {
  const out: Inbound[] = [];
  for (const raw of list) {
    const m = raw as {
      sender?: { id?: string };
      recipient?: { id?: string };
      timestamp?: number;
      message?: {
        mid?: string;
        text?: string;
        is_echo?: boolean;
        is_deleted?: boolean;
        attachments?: unknown[];
      };
    };
    if (!m?.message) continue;
    out.push({
      kind: "message",
      mid: String(m.message.mid ?? `${m.timestamp ?? 0}-${m.sender?.id ?? "unknown"}`),
      senderId: String(m.sender?.id ?? ""),
      recipientId: String(m.recipient?.id ?? ""),
      text: typeof m.message.text === "string" ? m.message.text : "",
      timestamp: Number(m.timestamp ?? 0),
      isEcho: !!m.message.is_echo,
      isDeleted: !!m.message.is_deleted,
      hasAttachments: Array.isArray(m.message.attachments) && m.message.attachments.length > 0,
    });
  }
  return out;
}

/**
 * POST /webhook — signature-checked event ingestion.
 * Always answers 200 once the signature is valid (Meta retries otherwise),
 * logging per-event results instead of failing the batch.
 */
export async function handlePost(req: Request, env: Env): Promise<Response> {
  const raw = await req.text();
  const settings = await getSettings(env);

  if (!settings.app_secret) {
    return json(
      {
        error:
          "App secret not configured. Set META_APP_SECRET (wrangler secret) or save it in Settings.",
      },
      503,
    );
  }
  const valid = await verifyWebhookSignature(
    raw,
    req.headers.get("x-hub-signature-256"),
    settings.app_secret,
  );
  if (!valid) {
    return json({ error: "Invalid X-Hub-Signature-256" }, 403);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const events = parseInbound(payload);
  const results = [];
  for (const ev of events) {
    results.push(
      ev.kind === "comment" ? await processComment(env, ev) : await processMessage(env, ev),
    );
  }
  return json({ received: events.length, results });
}
