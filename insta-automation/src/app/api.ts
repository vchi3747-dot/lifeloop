// Shared API client + types mirroring the worker's API surface.

export interface Rule {
  id: number;
  name: string;
  type: "comment_reply" | "comment_to_dm" | "dm_reply" | "moderation";
  enabled: number;
  match_mode: "always" | "any" | "all" | "exact" | "starts_with";
  keywords: string;
  response: string;
  mod_action: "hide" | "delete" | null;
  priority: number;
  created_at: string;
  updated_at: string;
}

export interface RuleInput {
  name: string;
  type: Rule["type"];
  enabled: boolean;
  match_mode: Rule["match_mode"];
  keywords: string[];
  response: string;
  mod_action: "hide" | "delete" | null;
  priority: number;
}

export interface EventRow {
  id: number;
  kind: "comment" | "message";
  status: "matched" | "unmatched" | "ignored" | "dry_run" | "error";
  rule_id: number | null;
  rule_name: string | null;
  action: string | null;
  actor: string | null;
  target_id: string | null;
  text: string | null;
  detail: string | null;
  created_at: string;
}

export interface StatusInfo {
  webhook_url: string;
  mode: "dry_run" | "live";
  has_token: boolean;
  token_source: string;
  has_app_secret: boolean;
  has_verify_token: boolean;
  has_ig_user_id: boolean;
  graph_host: string;
  api_version: string;
}

export interface SettingsInfo {
  app_id: string;
  app_id_source: string;
  ig_user_id: string;
  verify_token: string;
  graph_host: string;
  api_version: string;
  mode: "dry_run" | "live";
  access_token_set: boolean;
  access_token_preview: string;
  access_token_source: string;
  app_secret_set: boolean;
  app_secret_preview: string;
  app_secret_source: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `HTTP ${res.status}`;
    throw new ApiError(message, res.status);
  }
  return data as T;
}
