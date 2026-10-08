export type RuleType = "comment_reply" | "comment_to_dm" | "dm_reply" | "moderation";
export type MatchMode = "always" | "any" | "all" | "exact" | "starts_with";
export type ModAction = "hide" | "delete";
export type EventStatus = "matched" | "unmatched" | "ignored" | "dry_run" | "error";

export const RULE_TYPES: RuleType[] = ["comment_reply", "comment_to_dm", "dm_reply", "moderation"];
export const MATCH_MODES: MatchMode[] = ["always", "any", "all", "exact", "starts_with"];
export const MOD_ACTIONS: ModAction[] = ["hide", "delete"];

/** A stored automation rule (row from the `rules` table). */
export interface Rule {
  id: number;
  name: string;
  type: RuleType;
  enabled: number; // 0 | 1 (D1 boolean)
  match_mode: MatchMode;
  keywords: string; // JSON array of strings
  response: string; // reply template, supports {username} {text}
  mod_action: ModAction | null; // moderation rules only
  priority: number; // lower runs first
  created_at: string;
  updated_at: string;
}

/** Input for creating/updating a rule (API shape, no storage fields). */
export interface RuleInput {
  name: string;
  type: RuleType;
  enabled: boolean;
  match_mode: MatchMode;
  keywords: string[];
  response: string;
  mod_action: ModAction | null;
  priority: number;
}

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
  /** Optional secret overrides for values that can also live in Settings. */
  META_APP_SECRET?: string;
  META_ACCESS_TOKEN?: string;
  /** Meta app credentials for the public Instagram Login OAuth flow. */
  META_APP_ID?: string;
  /**
   * Canonical origin for the Instagram OAuth redirect (redirect_uri base).
   * Defaults to the request origin. Set to `http://127.0.0.1:8787` for local
   * `wrangler dev` — the custom-domain route rewrites req.url to lyfelon.in.
   */
  OAUTH_ORIGIN?: string;
}

/** A row from the `users` table — one Instagram account connected via OAuth. */
export interface UserRow {
  id: number;
  ig_user_id: string;
  username: string;
  access_token: string; // AES-GCM encrypted (`v1.<iv>.<ct>`)
  token_expires_at: string | null; // ISO-8601 UTC
  created_at: string;
  updated_at: string;
}

/** Session identity carried in the signed cookie: admin password or connected IG user. */
export type SessionSubject = { kind: "admin" } | { kind: "user"; userId: number };

/** Settings after merging DB values with Worker-secret overrides. */
export interface ResolvedSettings {
  ig_user_id: string;
  access_token: string;
  app_secret: string;
  app_id: string;
  verify_token: string;
  graph_host: string;
  api_version: string;
  mode: "dry_run" | "live";
}

export type Inbound =
  | {
      kind: "comment";
      commentId: string;
      mediaId: string;
      parentId: string | null;
      text: string;
      fromId: string;
      fromUsername: string;
    }
  | {
      kind: "message";
      mid: string;
      senderId: string;
      recipientId: string;
      text: string;
      timestamp: number;
      isEcho: boolean;
      isDeleted: boolean;
      hasAttachments: boolean;
    };

export interface ProcessResult {
  status: EventStatus;
  action: string;
  ruleId?: number | null;
  ruleName?: string | null;
  detail?: string;
  duplicate?: boolean;
}
