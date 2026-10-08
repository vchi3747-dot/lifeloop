import type { Env } from "./types";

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

/** Creates a signed session value: `<expiry-ms>.<hmac-hex>`. */
export async function createSession(secret: string): Promise<string> {
  const exp = String(Date.now() + SESSION_TTL_MS);
  return `${exp}.${await hmacHex(secret, exp)}`;
}

export async function verifySession(
  value: string | null,
  secret: string | undefined,
): Promise<boolean> {
  if (!value || !secret) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig) return false;
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expected = await hmacHex(secret, exp);
  return timingSafeEqual(sig, expected);
}

export function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export async function isAuthenticated(req: Request, env: Env): Promise<boolean> {
  const cookie = parseCookie(req.headers.get("cookie"), SESSION_COOKIE);
  return verifySession(cookie, env.SESSION_SECRET);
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
