import { createHash, randomBytes } from "node:crypto";

export function digestToken(token) {
  return createHash("sha256").update(token).digest();
}

export function newSessionToken() {
  return randomBytes(32).toString("base64url");
}

export async function insertSession(client, adminId, state) {
  const token = newSessionToken();
  const inserted = await client.query(
    `INSERT INTO admin_sessions (token_hash, admin_id, expires_at, state)
     SELECT $1, id, now() + interval '8 hours', $3
     FROM admin_accounts WHERE id = $2 AND enabled
     RETURNING admin_id`,
    [digestToken(token), adminId, state],
  );
  if (inserted.rowCount !== 1) throw new Error("Account unavailable");
  return token;
}

export async function findSession(client, token) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const result = await client.query(
    `SELECT a.id, a.email, a.totp_enabled, a.totp_secret, a.totp_last_step, a.recovery_pending, s.state
     FROM admin_sessions s
     JOIN admin_accounts a ON a.id = s.admin_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND a.enabled`,
    [digestToken(token)],
  );
  return result.rows[0] ?? null;
}

export async function deleteSession(client, token) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const result = await client.query("DELETE FROM admin_sessions WHERE token_hash = $1 RETURNING admin_id", [digestToken(token)]);
  return result.rows[0]?.admin_id ?? null;
}

export async function deleteAllSessions(client, adminId) {
  await client.query("DELETE FROM admin_sessions WHERE admin_id = $1", [adminId]);
}
