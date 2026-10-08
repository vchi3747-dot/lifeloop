import {
  createOauthState,
  createSession,
  OAUTH_STATE_TTL_MS,
  parseCookie,
  SESSION_COOKIE,
  verifyOauthState,
} from "./auth";
import { decryptToken, encryptToken } from "./crypto";
import { getSettings } from "./db";
import { listExpiringUsers, updateUserToken, upsertUser } from "./users";
import type { Env } from "./types";

/**
 * Instagram Login OAuth (public multi-tenant sign-in).
 * https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login
 *
 * - GET /auth/instagram → 302 to Instagram's authorize dialog
 * - GET /auth/callback  → exchange code, store encrypted long-lived token, set session
 * - scheduled           → daily refresh of tokens expiring within a week
 */

const AUTHORIZE_URL = "https://www.instagram.com/oauth/authorize";
const TOKEN_URL = "https://api.instagram.com/oauth/access_token";
const LONG_LIVED_URL = "https://graph.instagram.com/access_token";
const REFRESH_URL = "https://graph.instagram.com/refresh_access_token";
const SCOPES = [
  "instagram_business_basic",
  "instagram_business_manage_comments",
  "instagram_business_manage_messages",
].join(",");

const STATE_COOKIE = "ig_oauth_state";

function redirect(location: string, headers: Record<string, string> = {}): Response {
  return new Response(null, { status: 302, headers: { Location: location, ...headers } });
}

function errorRedirect(origin: string, code: string): Response {
  return redirect(`/?auth_error=${encodeURIComponent(code)}`);
}

/**
 * Canonical origin for the OAuth flow: the `redirect_uri` base and cookie
 * flags. Defaults to the request origin (production: `https://lyfelon.in`).
 * Set `OAUTH_ORIGIN` to override — needed under `wrangler dev`, where the
 * custom-domain route rewrites `req.url` (and Host) to `http://lyfelon.in`
 * while the browser actually runs on 127.0.0.1:8787. Both the authorize and
 * callback legs read the same env var, so the redirect_uri always matches.
 */
function oauthOrigin(req: Request, env: Env): string {
  const explicit = env.OAUTH_ORIGIN?.trim();
  if (explicit) return explicit.replace(/\/+$/, ""); // strip trailing slashes
  return new URL(req.url).origin;
}

async function appCredentials(env: Env): Promise<{ appId: string; appSecret: string }> {
  const settings = await getSettings(env);
  return {
    appId: env.META_APP_ID || settings.app_id,
    appSecret: settings.app_secret,
  };
}

/**
 * GET /auth/instagram — starts the OAuth flow.
 * The redirect_uri base comes from oauthOrigin (`OAUTH_ORIGIN` or the request
 * origin — register both prod and local origins in App Dashboard → Instagram
 * → OAuth redirect URIs).
 */
export async function handleAuthorize(req: Request, env: Env): Promise<Response> {
  const reqOrigin = new URL(req.url).origin;
  if (!env.SESSION_SECRET) return errorRedirect(reqOrigin, "no_session_secret");
  const origin = oauthOrigin(req, env);
  const { appId } = await appCredentials(env);
  if (!appId) return errorRedirect(reqOrigin, "not_configured");

  const state = await createOauthState(env.SESSION_SECRET);
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: `${origin}/auth/callback`,
    response_type: "code",
    scope: SCOPES,
    state,
  });
  const secure = origin.startsWith("https") ? "; Secure" : "";
  return redirect(`${AUTHORIZE_URL}?${params}`, {
    "Set-Cookie": `${STATE_COOKIE}=${state}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(OAUTH_STATE_TTL_MS / 1000)}${secure}`,
  });
}

/** POST form or JSON → { access_token, user_id } (handles both flat and data[] shapes). */
async function exchangeCode(
  appId: string,
  appSecret: string,
  code: string,
  redirectUri: string,
): Promise<{ accessToken: string; userId: string } | { error: string }> {
  const form = new FormData();
  form.set("client_id", appId);
  form.set("client_secret", appSecret);
  form.set("grant_type", "authorization_code");
  form.set("code", code);
  form.set("redirect_uri", redirectUri);
  const res = await fetch(TOKEN_URL, { method: "POST", body: form });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const flat = json as { access_token?: string; user_id?: string | number };
  const nested = (json.data as Array<Record<string, unknown>> | undefined)?.[0];
  const accessToken = flat.access_token || (nested?.access_token as string | undefined) || "";
  const userId = flat.user_id || (nested?.user_id as string | number | undefined) || "";
  if (!res.ok || !accessToken || !userId) {
    const err = json.error as { message?: string } | string | undefined;
    const msg = typeof err === "string" ? err : err?.message;
    return { error: msg || `token exchange failed (HTTP ${res.status})` };
  }
  return { accessToken, userId: String(userId) };
}

/** Short-lived → long-lived (60 days): GET graph.instagram.com/access_token */
async function toLongLived(
  appSecret: string,
  shortToken: string,
): Promise<{ token: string; expiresIn: number } | { error: string }> {
  const params = new URLSearchParams({
    grant_type: "ig_exchange_token",
    client_secret: appSecret,
    access_token: shortToken,
  });
  const res = await fetch(`${LONG_LIVED_URL}?${params}`);
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || !json.access_token) {
    const msg = (json.error as { message?: string } | undefined)?.message;
    return { error: msg || `long-lived exchange failed (HTTP ${res.status})` };
  }
  return { token: String(json.access_token), expiresIn: Number(json.expires_in ?? 51_840_000) };
}

/** Profile for the connected account: GET graph.instagram.com/vX.Y/me */
async function fetchProfile(
  apiVersion: string,
  accessToken: string,
): Promise<{ id: string; username: string } | { error: string }> {
  const res = await fetch(
    `https://graph.instagram.com/${apiVersion}/me?fields=id,username&access_token=${encodeURIComponent(accessToken)}`,
  );
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || !json.id) {
    const msg = (json.error as { message?: string } | undefined)?.message;
    return { error: msg || `profile fetch failed (HTTP ${res.status})` };
  }
  return { id: String(json.id), username: String(json.username ?? "") };
}

/**
 * GET /auth/callback — completes the flow and sets the session cookie.
 * Always redirects back to the SPA (never renders), with `?auth_error=` on failure.
 */
export async function handleCallback(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const origin = oauthOrigin(req, env);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const denied = url.searchParams.get("error");

  if (denied) return errorRedirect(origin, "denied");
  if (!code || !state) return errorRedirect(origin, "missing_params");
  if (!env.SESSION_SECRET) return errorRedirect(origin, "no_session_secret");

  const stateCookie = parseCookie(req.headers.get("cookie"), STATE_COOKIE);
  if (state !== stateCookie || !(await verifyOauthState(env.SESSION_SECRET, state))) {
    return errorRedirect(origin, "state_mismatch");
  }

  const { appId, appSecret } = await appCredentials(env);
  if (!appId || !appSecret) return errorRedirect(origin, "not_configured");

  const exchanged = await exchangeCode(appId, appSecret, code, `${origin}/auth/callback`);
  if ("error" in exchanged) {
    console.warn("oauth code exchange failed:", exchanged.error);
    return errorRedirect(origin, "exchange_failed");
  }

  const longLived = await toLongLived(appSecret, exchanged.accessToken);
  if ("error" in longLived) {
    console.warn("oauth long-lived exchange failed:", longLived.error);
    return errorRedirect(origin, "exchange_failed");
  }

  const settings = await getSettings(env);
  const profile = await fetchProfile(settings.api_version, longLived.token);
  if ("error" in profile) {
    console.warn("oauth profile fetch failed:", profile.error);
    return errorRedirect(origin, "profile_failed");
  }

  const tokenEnc = await encryptToken(env.SESSION_SECRET, longLived.token);
  const expiresAt = new Date(Date.now() + longLived.expiresIn * 1000).toISOString();
  const user = await upsertUser(env, {
    igUserId: profile.id,
    username: profile.username,
    tokenEnc,
    expiresAt,
  });

  const session = await createSession(env.SESSION_SECRET, `u${user.id}`);
  const secure = origin.startsWith("https") ? "; Secure" : "";
  const headers = new Headers({ Location: "/" });
  headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${session}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${secure}`,
  );
  headers.append(
    "Set-Cookie",
    `${STATE_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`,
  );
  return new Response(null, { status: 302, headers });
}

/**
 * Daily cron: refresh long-lived tokens expiring within a week.
 * Meta requires the token to be ≥24h old and refreshed before day 60.
 * Failures are logged and retried on the next run.
 */
export async function refreshExpiringTokens(env: Env): Promise<void> {
  if (!env.SESSION_SECRET) {
    console.warn("token refresh skipped: SESSION_SECRET not set");
    return;
  }
  const users = await listExpiringUsers(env, 7);
  let refreshed = 0;
  for (const user of users) {
    const token = await decryptToken(env.SESSION_SECRET, user.access_token);
    if (!token) {
      console.warn(`token refresh: cannot decrypt token for user ${user.id} (${user.username})`);
      continue;
    }
    const params = new URLSearchParams({ grant_type: "ig_refresh_token", access_token: token });
    try {
      const res = await fetch(`${REFRESH_URL}?${params}`);
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok || !json.access_token) {
        const msg = (json.error as { message?: string } | undefined)?.message;
        console.warn(
          `token refresh failed for ${user.username} (${user.ig_user_id}):`,
          msg || res.status,
        );
        continue;
      }
      const expiresIn = Number(json.expires_in ?? 5_184_000);
      const enc = await encryptToken(env.SESSION_SECRET, String(json.access_token));
      const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();
      await updateUserToken(env, user.id, enc, expiresAt);
      refreshed++;
    } catch (e) {
      console.warn(`token refresh error for ${user.username}:`, e instanceof Error ? e.message : e);
    }
  }
  console.log(`token refresh: ${refreshed}/${users.length} refreshed`);
}
