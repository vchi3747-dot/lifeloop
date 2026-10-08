import type { Env, EventStatus, ResolvedSettings, Rule, RuleInput } from "./types";

const DEFAULT_SETTINGS: Omit<ResolvedSettings, "access_token" | "app_secret"> = {
  ig_user_id: "",
  app_id: "",
  verify_token: "",
  graph_host: "graph.instagram.com",
  api_version: "v25.0",
  mode: "dry_run",
};

/** Reads settings from D1, with Worker secrets taking precedence when set. */
export async function getSettings(env: Env): Promise<ResolvedSettings> {
  const rows = await env.DB.prepare("SELECT key, value FROM settings").all<{
    key: string;
    value: string;
  }>();
  const map = new Map(rows.results.map((r) => [r.key, r.value]));
  return {
    ig_user_id: map.get("ig_user_id") ?? DEFAULT_SETTINGS.ig_user_id,
    access_token: env.META_ACCESS_TOKEN || map.get("access_token") || "",
    app_secret: env.META_APP_SECRET || map.get("app_secret") || "",
    app_id: env.META_APP_ID || map.get("app_id") || "",
    verify_token: map.get("verify_token") ?? DEFAULT_SETTINGS.verify_token,
    graph_host: map.get("graph_host") || DEFAULT_SETTINGS.graph_host,
    api_version: map.get("api_version") || DEFAULT_SETTINGS.api_version,
    mode: map.get("mode") === "live" ? "live" : "dry_run",
  };
}

export async function setSetting(env: Env, key: string, value: string): Promise<void> {
  await env.DB.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  )
    .bind(key, value)
    .run();
}

// ---------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------

export async function listRules(env: Env): Promise<Rule[]> {
  const rows = await env.DB.prepare(
    "SELECT * FROM rules ORDER BY priority ASC, id ASC",
  ).all<Rule>();
  return rows.results;
}

export async function getRule(env: Env, id: number): Promise<Rule | null> {
  return env.DB.prepare("SELECT * FROM rules WHERE id = ?").bind(id).first<Rule>();
}

export async function insertRule(env: Env, input: RuleInput): Promise<Rule> {
  const row = await env.DB.prepare(
    `INSERT INTO rules (name, type, enabled, match_mode, keywords, response, mod_action, priority)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     RETURNING *`,
  )
    .bind(
      input.name,
      input.type,
      input.enabled ? 1 : 0,
      input.match_mode,
      JSON.stringify(input.keywords),
      input.response,
      input.mod_action,
      input.priority,
    )
    .first<Rule>();
  if (!row) throw new Error("Failed to insert rule");
  return row;
}

export async function updateRule(env: Env, id: number, input: RuleInput): Promise<Rule | null> {
  return env.DB.prepare(
    `UPDATE rules
     SET name = ?, type = ?, enabled = ?, match_mode = ?, keywords = ?, response = ?, mod_action = ?, priority = ?,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = ?
     RETURNING *`,
  )
    .bind(
      input.name,
      input.type,
      input.enabled ? 1 : 0,
      input.match_mode,
      JSON.stringify(input.keywords),
      input.response,
      input.mod_action,
      input.priority,
      id,
    )
    .first<Rule>();
}

export async function deleteRule(env: Env, id: number): Promise<boolean> {
  const res = await env.DB.prepare("DELETE FROM rules WHERE id = ?").bind(id).run();
  return res.meta.changes > 0;
}

// ---------------------------------------------------------------------------
// Event log
// ---------------------------------------------------------------------------

export interface EventRow {
  id: number;
  dedupe_key: string | null;
  kind: "comment" | "message";
  status: EventStatus;
  rule_id: number | null;
  rule_name: string | null;
  action: string | null;
  actor: string | null;
  target_id: string | null;
  text: string | null;
  detail: string | null;
  created_at: string;
}

export interface LogEventInput {
  dedupeKey?: string | null;
  kind: "comment" | "message";
  status: EventStatus;
  ruleId?: number | null;
  ruleName?: string | null;
  action: string;
  actor?: string | null;
  targetId?: string | null;
  text?: string | null;
  detail?: string | null;
}

/** Returns false when the dedupe key already exists (Meta redelivery). */
export async function logEvent(env: Env, ev: LogEventInput): Promise<boolean> {
  const res = await env.DB.prepare(
    `INSERT INTO events (dedupe_key, kind, status, rule_id, rule_name, action, actor, target_id, text, detail)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(dedupe_key) DO NOTHING`,
  )
    .bind(
      ev.dedupeKey ?? null,
      ev.kind,
      ev.status,
      ev.ruleId ?? null,
      ev.ruleName ?? null,
      ev.action,
      ev.actor ?? null,
      ev.targetId ?? null,
      ev.text ?? null,
      ev.detail ?? null,
    )
    .run();
  return res.meta.changes > 0;
}

export async function isDuplicateEvent(env: Env, dedupeKey: string): Promise<boolean> {
  const row = await env.DB.prepare("SELECT 1 AS x FROM events WHERE dedupe_key = ?")
    .bind(dedupeKey)
    .first();
  return row !== null;
}

export async function listEvents(
  env: Env,
  opts: { limit?: number; kind?: string; status?: string } = {},
): Promise<EventRow[]> {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 200);
  const clauses: string[] = [];
  const binds: (string | number)[] = [];
  if (opts.kind === "comment" || opts.kind === "message") {
    clauses.push("kind = ?");
    binds.push(opts.kind);
  }
  if (opts.status) {
    clauses.push("status = ?");
    binds.push(opts.status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  binds.push(limit);
  const rows = await env.DB.prepare(`SELECT * FROM events ${where} ORDER BY id DESC LIMIT ?`)
    .bind(...binds)
    .all<EventRow>();
  return rows.results;
}

export async function clearEvents(env: Env): Promise<number> {
  const res = await env.DB.prepare("DELETE FROM events").run();
  return res.meta.changes;
}
