-- Insta Automation initial schema (Cloudflare D1 / SQLite).

CREATE TABLE IF NOT EXISTS rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('comment_reply', 'comment_to_dm', 'dm_reply', 'moderation')),
  enabled INTEGER NOT NULL DEFAULT 1,
  match_mode TEXT NOT NULL DEFAULT 'any'
    CHECK (match_mode IN ('always', 'any', 'all', 'exact', 'starts_with')),
  keywords TEXT NOT NULL DEFAULT '[]', -- JSON array of strings
  response TEXT NOT NULL DEFAULT '',   -- reply template; supports {username} {text}
  mod_action TEXT CHECK (mod_action IN ('hide', 'delete')), -- moderation rules only
  priority INTEGER NOT NULL DEFAULT 100, -- lower runs first
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_rules_type ON rules (type, enabled, priority);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dedupe_key TEXT UNIQUE,          -- Meta redelivery guard (comment_id / mid)
  kind TEXT NOT NULL CHECK (kind IN ('comment', 'message')),
  status TEXT NOT NULL CHECK (status IN ('matched', 'unmatched', 'ignored', 'dry_run', 'error')),
  rule_id INTEGER,
  rule_name TEXT,
  action TEXT,                     -- reply_comment | private_reply | send_dm | hide | delete | none
  actor TEXT,                      -- commenter username or sender IGSID
  target_id TEXT,                  -- comment id / message mid
  text TEXT,                       -- comment or message text
  detail TEXT,                     -- extra context or error message
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_events_created ON events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_kind ON events (kind);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
