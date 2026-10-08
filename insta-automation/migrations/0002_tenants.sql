-- Phase 1: multi-tenant foundation — connected Instagram accounts (public login).
-- Each row is one Instagram professional account that authorized the app via
-- Instagram Login OAuth. access_token holds an AES-GCM encrypted long-lived
-- token (src/worker/crypto.ts); token_expires_at drives the daily refresh cron.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ig_user_id TEXT NOT NULL UNIQUE,   -- Instagram professional account id
  username TEXT NOT NULL DEFAULT '',
  access_token TEXT NOT NULL,        -- encrypted: v1.<iv>.<ciphertext>
  token_expires_at TEXT,             -- ISO-8601 UTC (60-day rolling token)
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_users_token_expiry ON users (token_expires_at);

-- Tenant scoping columns for rules/events (Phase 2/3 wiring).
-- NULL = legacy global/owner rows created before multi-tenancy existed.
ALTER TABLE rules ADD COLUMN ig_user_id TEXT;
ALTER TABLE events ADD COLUMN ig_user_id TEXT;

CREATE INDEX IF NOT EXISTS idx_rules_ig_user ON rules (ig_user_id);
CREATE INDEX IF NOT EXISTS idx_events_ig_user ON events (ig_user_id);
