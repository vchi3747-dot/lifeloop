import type { ResolvedSettings } from "./types";

export interface GraphResult {
  ok: boolean;
  status: number;
  json: unknown;
  error?: string;
}

/**
 * Thin Instagram Graph API client.
 * Host/version come from settings so the Facebook Login (graph.facebook.com)
 * and Instagram Login (graph.instagram.com) paths are both supported.
 */
async function graph(
  settings: ResolvedSettings,
  method: string,
  path: string,
  body?: unknown,
): Promise<GraphResult> {
  if (!settings.access_token) {
    return { ok: false, status: 0, json: {}, error: "No access token configured" };
  }
  const url = `https://${settings.graph_host}/${settings.api_version}${path}`;
  try {
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${settings.access_token}`,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json: unknown = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = (json as { error?: { code?: number; message?: string } })?.error;
      const detail = err
        ? `${err.code ?? res.status}: ${err.message ?? "error"}`
        : `HTTP ${res.status}`;
      return { ok: false, status: res.status, json, error: detail };
    }
    return { ok: true, status: res.status, json };
  } catch (e) {
    return {
      ok: false,
      status: 0,
      json: {},
      error: e instanceof Error ? e.message : "network error",
    };
  }
}

function requireIgUserId(settings: ResolvedSettings): GraphResult | null {
  if (!settings.ig_user_id) {
    return { ok: false, status: 0, json: {}, error: "Instagram User ID not set in Settings" };
  }
  return null;
}

/** Public reply under a comment: POST /{ig-comment-id}/replies */
export function replyToComment(
  settings: ResolvedSettings,
  commentId: string,
  message: string,
): Promise<GraphResult> {
  return graph(settings, "POST", `/${commentId}/replies`, { message });
}

/**
 * Private reply to a commenter: POST /{ig-user-id}/messages with recipient.comment_id.
 * Meta allows ONE private reply per comment, within 7 days.
 */
export function privateReply(
  settings: ResolvedSettings,
  commentId: string,
  message: string,
): Promise<GraphResult> {
  const missing = requireIgUserId(settings);
  if (missing) return Promise.resolve(missing);
  return graph(settings, "POST", `/${settings.ig_user_id}/messages`, {
    recipient: { comment_id: commentId },
    message: { text: message },
  });
}

/** Send a DM to a user who messaged us (24h window): POST /{ig-user-id}/messages */
export function sendDm(
  settings: ResolvedSettings,
  recipientIgsid: string,
  message: string,
): Promise<GraphResult> {
  const missing = requireIgUserId(settings);
  if (missing) return Promise.resolve(missing);
  return graph(settings, "POST", `/${settings.ig_user_id}/messages`, {
    recipient: { id: recipientIgsid },
    message: { text: message },
  });
}

/** Hide a comment: POST /{ig-comment-id} { hidden: true } */
export function hideComment(settings: ResolvedSettings, commentId: string): Promise<GraphResult> {
  return graph(settings, "POST", `/${commentId}`, { hidden: true });
}

/** Delete a comment: DELETE /{ig-comment-id} */
export function deleteComment(settings: ResolvedSettings, commentId: string): Promise<GraphResult> {
  return graph(settings, "DELETE", `/${commentId}`);
}

/** Token/permission smoke test: GET /me */
export function testConnection(settings: ResolvedSettings): Promise<GraphResult> {
  return graph(settings, "GET", "/me?fields=id,username,account_type");
}

/** Subscribe the account to webhook fields: POST /{ig-user-id}/subscribed_apps */
export function subscribeWebhooks(
  settings: ResolvedSettings,
  fields: string[],
): Promise<GraphResult> {
  const missing = requireIgUserId(settings);
  if (missing) return Promise.resolve(missing);
  return graph(settings, "POST", `/${settings.ig_user_id}/subscribed_apps`, {
    subscribed_fields: fields.join(","),
  });
}

/** Read current subscription: GET /{ig-user-id}/subscribed_apps */
export function getWebhookSubscription(settings: ResolvedSettings): Promise<GraphResult> {
  const missing = requireIgUserId(settings);
  if (missing) return Promise.resolve(missing);
  return graph(settings, "GET", `/${settings.ig_user_id}/subscribed_apps`);
}

/** Truncate to <=1000 UTF-8 bytes (Instagram message limit), avoiding a split surrogate. */
export function truncateMessage(text: string, maxBytes = 1000): string {
  const enc = new TextEncoder();
  if (enc.encode(text).length <= maxBytes) return text;
  let out = text;
  while (out.length > 0 && enc.encode(out).length > maxBytes - 16) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}
