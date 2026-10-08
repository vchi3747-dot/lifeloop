import type { Env, UserRow } from "./types";

/**
 * Data access for OAuth-connected Instagram accounts (the `users` table).
 * Tokens are stored encrypted — decryption happens in `oauth.ts` only.
 */

/** Upsert by ig_user_id: reconnecting replaces token + username. */
export async function upsertUser(
  env: Env,
  input: { igUserId: string; username: string; tokenEnc: string; expiresAt: string | null },
): Promise<UserRow> {
  const row = await env.DB.prepare(
    `INSERT INTO users (ig_user_id, username, access_token, token_expires_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(ig_user_id) DO UPDATE SET
       username = excluded.username,
       access_token = excluded.access_token,
       token_expires_at = excluded.token_expires_at,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     RETURNING *`,
  )
    .bind(input.igUserId, input.username, input.tokenEnc, input.expiresAt)
    .first<UserRow>();
  if (!row) throw new Error("Failed to upsert user");
  return row;
}

export async function getUserById(env: Env, id: number): Promise<UserRow | null> {
  return env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
}

export async function getUserByIgUserId(env: Env, igUserId: string): Promise<UserRow | null> {
  return env.DB.prepare("SELECT * FROM users WHERE ig_user_id = ?").bind(igUserId).first<UserRow>();
}

/** Users whose token expires within `withinDays` (or has no recorded expiry). */
export async function listExpiringUsers(env: Env, withinDays: number): Promise<UserRow[]> {
  const cutoff = new Date(Date.now() + withinDays * 86_400_000).toISOString();
  const rows = await env.DB.prepare(
    "SELECT * FROM users WHERE token_expires_at IS NULL OR token_expires_at <= ?",
  )
    .bind(cutoff)
    .all<UserRow>();
  return rows.results;
}

export async function updateUserToken(
  env: Env,
  id: number,
  tokenEnc: string,
  expiresAt: string | null,
): Promise<void> {
  await env.DB.prepare(
    `UPDATE users SET access_token = ?, token_expires_at = ?,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = ?`,
  )
    .bind(tokenEnc, expiresAt, id)
    .run();
}
