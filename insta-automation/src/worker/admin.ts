import { createSession, getSessionSubject, SESSION_COOKIE, timingSafeEqual } from "./auth";
import {
  clearEvents,
  deleteRule,
  getSettings,
  insertRule,
  listEvents,
  listRules,
  setSetting,
  updateRule,
} from "./db";
import { getWebhookSubscription, subscribeWebhooks, testConnection } from "./instagram";
import { processComment, processMessage } from "./engine";
import { getUserById } from "./users";
import type { Env, MatchMode, ModAction, RuleInput, RuleType } from "./types";
import { MATCH_MODES, MOD_ACTIONS, RULE_TYPES } from "./types";

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await req.json();
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return null;
  }
}

function validateRule(body: Record<string, unknown>): RuleInput | { error: string } {
  const type = body.type as RuleType;
  if (!RULE_TYPES.includes(type)) return { error: "Invalid rule type" };
  const name = String(body.name ?? "").trim();
  if (!name) return { error: "Rule name is required" };
  if (name.length > 80) return { error: "Rule name must be 80 characters or fewer" };

  const match_mode = (
    MATCH_MODES.includes(body.match_mode as MatchMode) ? body.match_mode : "any"
  ) as MatchMode;
  const keywords = Array.isArray(body.keywords)
    ? body.keywords
        .map((k) => String(k).trim())
        .filter(Boolean)
        .slice(0, 50)
    : [];
  const response = String(body.response ?? "").slice(0, 2000);
  if (type !== "moderation" && !response.trim()) {
    return { error: "A reply message is required for this rule type" };
  }
  const mod_action: ModAction | null =
    type === "moderation" ? (body.mod_action === "delete" ? "delete" : "hide") : null;
  const priorityRaw = Number(body.priority);
  const priority = Number.isFinite(priorityRaw)
    ? Math.min(Math.max(Math.round(priorityRaw), 1), 1000)
    : 100;

  return {
    name,
    type,
    enabled: body.enabled !== false,
    match_mode,
    keywords,
    response,
    mod_action,
    priority,
  };
}

const SETTING_KEYS = [
  "ig_user_id",
  "access_token",
  "app_secret",
  "app_id",
  "verify_token",
  "graph_host",
  "api_version",
  "mode",
] as const;

function validateSetting(key: string, value: string): string | { error: string } {
  if (value.length > 4000) return { error: "Value too long" };
  switch (key) {
    case "graph_host":
      return /^[a-z0-9.-]+$/i.test(value) ? value : { error: "Invalid graph host" };
    case "api_version":
      return /^v\d+\.0$/.test(value) ? value : { error: "API version must look like v25.0" };
    case "mode":
      return value === "live" || value === "dry_run"
        ? value
        : { error: "Mode must be live or dry_run" };
    default:
      return value;
  }
}

/** Admin-only: connected Instagram users must not reach settings/rules/events. */
async function requireAdmin(req: Request, env: Env): Promise<Response | null> {
  const subject = await getSessionSubject(req, env);
  if (!subject) return json({ error: "Unauthorized" }, 401);
  if (subject.kind !== "admin") return json({ error: "Admin only" }, 403);
  return null;
}

async function handleLogin(req: Request, env: Env): Promise<Response> {
  if (!env.ADMIN_PASSWORD) {
    return json(
      { error: "ADMIN_PASSWORD secret is not set. Run: wrangler secret put ADMIN_PASSWORD" },
      503,
    );
  }
  if (!env.SESSION_SECRET) {
    return json(
      { error: "SESSION_SECRET secret is not set. Run: wrangler secret put SESSION_SECRET" },
      503,
    );
  }
  const body = await readBody(req);
  const password = String(body?.password ?? "");
  if (!password || !timingSafeEqual(password, env.ADMIN_PASSWORD)) {
    return json({ error: "Wrong password" }, 401);
  }
  const session = await createSession(env.SESSION_SECRET);
  const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  return json({ ok: true }, 200, {
    "Set-Cookie": `${SESSION_COOKIE}=${session}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${secure}`,
  });
}

function handleLogout(req: Request): Response {
  const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  return json({ ok: true }, 200, {
    "Set-Cookie": `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`,
  });
}

async function handleStatus(req: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(req, env);
  if (auth) return auth;
  const s = await getSettings(env);
  return json({
    webhook_url: new URL("/webhook", new URL(req.url)).toString(),
    mode: s.mode,
    has_token: !!s.access_token,
    token_source: env.META_ACCESS_TOKEN ? "worker_secret" : s.access_token ? "database" : "none",
    has_app_secret: !!s.app_secret,
    app_secret_source: env.META_APP_SECRET ? "worker_secret" : s.app_secret ? "database" : "none",
    has_verify_token: !!s.verify_token,
    has_ig_user_id: !!s.ig_user_id,
    graph_host: s.graph_host,
    api_version: s.api_version,
    admin_password_set: !!env.ADMIN_PASSWORD,
  });
}

async function handleGetSettings(req: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(req, env);
  if (auth) return auth;
  const s = await getSettings(env);
  const preview = (v: string) => (v ? `${v.slice(0, 6)}…${v.slice(-4)}` : "");
  return json({
    app_id: s.app_id,
    app_id_source: env.META_APP_ID ? "worker_secret" : s.app_id ? "database" : "none",
    ig_user_id: s.ig_user_id,
    verify_token: s.verify_token,
    graph_host: s.graph_host,
    api_version: s.api_version,
    mode: s.mode,
    access_token_set: !!s.access_token,
    access_token_preview: preview(s.access_token),
    access_token_source: env.META_ACCESS_TOKEN
      ? "worker_secret"
      : s.access_token
        ? "database"
        : "none",
    app_secret_set: !!s.app_secret,
    app_secret_preview: preview(s.app_secret),
    app_secret_source: env.META_APP_SECRET ? "worker_secret" : s.app_secret ? "database" : "none",
  });
}

async function handlePutSettings(req: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(req, env);
  if (auth) return auth;
  const body = await readBody(req);
  if (!body) return json({ error: "Invalid JSON body" }, 400);

  const updates: Array<[string, string]> = [];
  for (const key of SETTING_KEYS) {
    const raw = body[key];
    if (raw === undefined || raw === null) continue;
    const value = String(raw);
    if (value === "" && key !== "mode") continue; // empty means "leave unchanged"
    const checked = validateSetting(key, value);
    if (typeof checked === "object") return json(checked, 400);
    updates.push([key, checked]);
  }
  for (const [key, value] of updates) {
    await setSetting(env, key, value);
  }
  return handleGetSettings(req, env);
}

async function handleTestConnection(req: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(req, env);
  if (auth) return auth;
  const settings = await getSettings(env);
  const res = await testConnection(settings);
  return json(
    res.ok ? { ok: true, json: res.json } : { ok: false, error: res.error, status: res.status },
    res.ok ? 200 : 502,
  );
}

async function handleWebhookSub(
  req: Request,
  env: Env,
  action: "get" | "subscribe",
): Promise<Response> {
  const auth = await requireAdmin(req, env);
  if (auth) return auth;
  const settings = await getSettings(env);
  const res =
    action === "subscribe"
      ? await subscribeWebhooks(settings, ["comments", "messages"])
      : await getWebhookSubscription(settings);
  return json(
    res.ok ? { ok: true, json: res.json } : { ok: false, error: res.error, status: res.status },
    res.ok ? 200 : 502,
  );
}

async function handleRules(req: Request, env: Env, url: URL): Promise<Response> {
  const auth = await requireAdmin(req, env);
  if (auth) return auth;

  if (req.method === "GET") {
    return json({ rules: await listRules(env) });
  }
  if (req.method === "POST") {
    const body = await readBody(req);
    if (!body) return json({ error: "Invalid JSON body" }, 400);
    const input = validateRule(body);
    if ("error" in input) return json({ error: input.error }, 400);
    return json({ rule: await insertRule(env, input) }, 201);
  }
  if (req.method === "PUT" || req.method === "DELETE") {
    const id = Number(url.pathname.split("/").pop());
    if (!Number.isInteger(id)) return json({ error: "Invalid rule id" }, 400);
    if (req.method === "DELETE") {
      const deleted = await deleteRule(env, id);
      return deleted ? json({ ok: true }) : json({ error: "Rule not found" }, 404);
    }
    const body = await readBody(req);
    if (!body) return json({ error: "Invalid JSON body" }, 400);
    const input = validateRule(body);
    if ("error" in input) return json({ error: input.error }, 400);
    const rule = await updateRule(env, id, input);
    return rule ? json({ rule }) : json({ error: "Rule not found" }, 404);
  }
  return json({ error: "Method not allowed" }, 405);
}

async function handleEvents(req: Request, env: Env, url: URL): Promise<Response> {
  const auth = await requireAdmin(req, env);
  if (auth) return auth;
  if (req.method === "GET") {
    const events = await listEvents(env, {
      limit: Number(url.searchParams.get("limit") ?? 50),
      kind: url.searchParams.get("kind") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
    });
    return json({ events });
  }
  if (req.method === "DELETE") {
    const removed = await clearEvents(env);
    return json({ removed });
  }
  return json({ error: "Method not allowed" }, 405);
}

/**
 * Dry-run simulator: exercises matching + logging without calling Meta.
 * Always safe — it never performs a live Graph API call.
 */
async function handleSimulate(req: Request, env: Env): Promise<Response> {
  const auth = await requireAdmin(req, env);
  if (auth) return auth;
  const body = await readBody(req);
  if (!body) return json({ error: "Invalid JSON body" }, 400);

  const kind = body.kind === "message" ? "message" : "comment";
  const text = String(body.text ?? "").slice(0, 1000);
  const username = String(body.username ?? "test_user").slice(0, 60) || "test_user";
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const result =
    kind === "comment"
      ? await processComment(
          env,
          {
            kind: "comment",
            commentId: `sim-${suffix}`,
            mediaId: "sim-media",
            parentId: null,
            text,
            fromId: "sim-user",
            fromUsername: username,
          },
          { dedupeKey: `comment:sim-${suffix}` },
        )
      : await processMessage(
          env,
          {
            kind: "message",
            mid: `sim-${suffix}`,
            senderId: "sim-igsid",
            recipientId: "sim-ig",
            text,
            timestamp: Date.now(),
            isEcho: false,
            isDeleted: false,
            hasAttachments: false,
          },
          { dedupeKey: `message:sim-${suffix}` },
        );

  return json({ result, note: "simulated event — always dry-run, never calls the Graph API" });
}

/** Central router for every /api/* endpoint. */
export async function handleApi(req: Request, env: Env, path: string): Promise<Response> {
  if (path === "/api/login" && req.method === "POST") return handleLogin(req, env);
  if (path === "/api/logout" && req.method === "POST") return handleLogout(req);

  // Everything below requires an authenticated admin session.
  if (path === "/api/me" && req.method === "GET") {
    const subject = await getSessionSubject(req, env);
    if (!subject) return json({ error: "Unauthorized" }, 401);
    if (subject.kind === "admin") return json({ ok: true, subject: "admin" });
    const user = await getUserById(env, subject.userId);
    if (!user) return json({ error: "Unauthorized" }, 401);
    return json({
      ok: true,
      subject: "user",
      user: {
        id: user.id,
        ig_user_id: user.ig_user_id,
        username: user.username,
        token_expires_at: user.token_expires_at,
      },
    });
  }

  if (path === "/api/status" && req.method === "GET") return handleStatus(req, env);
  if (path === "/api/settings" && req.method === "GET") return handleGetSettings(req, env);
  if (path === "/api/settings" && req.method === "PUT") return handlePutSettings(req, env);
  if (path === "/api/settings/test" && req.method === "POST") return handleTestConnection(req, env);
  if (path === "/api/settings/subscribe" && req.method === "POST")
    return handleWebhookSub(req, env, "subscribe");
  if (path === "/api/settings/subscription" && req.method === "GET")
    return handleWebhookSub(req, env, "get");
  if (path === "/api/rules") return handleRules(req, env, new URL(req.url));
  if (path.startsWith("/api/rules/")) return handleRules(req, env, new URL(req.url));
  if (path === "/api/events") return handleEvents(req, env, new URL(req.url));
  if (path === "/api/simulate" && req.method === "POST") return handleSimulate(req, env);

  return json({ error: "Not found" }, 404);
}
