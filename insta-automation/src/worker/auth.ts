import type { Env, SessionSubject } from "./types";

const encoder = new TextEncoder();

export const SESSION_COOKIE = "ig_admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/** Constant-time string comparison (length leak is acceptable here). */
export function timingSafeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

async function hmacHex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

/** Signed OAuth state: `<expiry>.<nonce>.<hmac>` — binds the callback to this browser. */
export async function createOauthState(secret: string): Promise<string> {
  const exp = String(Date.now() + OAUTH_STATE_TTL_MS);
  const nonce = [...crypto.getRandomValues(new Uint8Array(8))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${exp}.${nonce}.${await hmacHex(secret, `oauth:${exp}.${nonce}`)}`;
}

export async function verifyOauthState(secret: string, value: string | null): Promise<boolean> {
  if (!value) return false;
  const [exp, nonce, sig] = value.split(".");
  if (!exp || !nonce || !sig) return false;
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expected = await hmacHex(secret, `oauth:${exp}.${nonce}`);
  return timingSafeEqual(sig, expected);
}

/**
 * Creates a signed session value: `<expiry-ms>.<subject>.<hmac-hex>`.
 * Subject is `admin` (password login) or `u<id>` (OAuth-connected user).
 * Legacy 2-part cookies (`<expiry>.<hmac>`) are still accepted as admin.
 */
export async function createSession(secret: string, subject = "admin"): Promise<string> {
  const exp = String(Date.now() + SESSION_TTL_MS);
  const safe = subject.replace(/[^a-zA-Z0-9_-]/g, "");
  return `${exp}.${safe}.${await hmacHex(secret, `${exp}.${safe}`)}`;
}

/** Returns the session subject string, or null when invalid/expired. */
export async function verifySession(
  value: string | null,
  secret: string | undefined,
): Promise<string | null> {
  if (!value || !secret) return null;
  const parts = value.split(".");
  if (parts.length === 2) {
    // Legacy admin-only format: <expiry>.<hmac(expiry)>
    const [exp, sig] = parts;
    if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return null;
    const expected = await hmacHex(secret, exp);
    return timingSafeEqual(sig, expected) ? "admin" : null;
  }
  if (parts.length === 3) {
    const [exp, subject, sig] = parts;
    if (!subject || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return null;
    const expected = await hmacHex(secret, `${exp}.${subject}`);
    return timingSafeEqual(sig, expected) ? subject : null;
  }
  return null;
}

export function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

/** Parsed session identity for the current request. */
export async function getSessionSubject(req: Request, env: Env): Promise<SessionSubject | null> {
  const cookie = parseCookie(req.headers.get("cookie"), SESSION_COOKIE);
  const subject = await verifySession(cookie, env.SESSION_SECRET);
  if (!subject) return null;
  if (subject === "admin") return { kind: "admin" };
  const match = /^u(\d+)$/.exec(subject);
  if (match) return { kind: "user", userId: Number(match[1]) };
  return null;
}

export async function isAuthenticated(req: Request, env: Env): Promise<boolean> {
  return (await getSessionSubject(req, env)) !== null;
}

/**
 * Validates `X-Hub-Signature-256: sha256=<hex>` against HMAC-SHA256(app_secret, rawBody).
 * https://developers.facebook.com/docs/graph-api/webhooks/get-started
 */
export async function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string,
): Promise<boolean> {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const expected = await hmacHex(appSecret, rawBody);
  return timingSafeEqual(signatureHeader.slice("sha256=".length), expected);
}
