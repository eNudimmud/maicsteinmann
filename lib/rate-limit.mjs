import { createHash } from "node:crypto";

const MAX_ATTEMPTS = 5;
const WINDOW_SQL = "15 minutes";

function keyHash(kind, value) {
  return createHash("sha256").update(`v1|${kind}|${value}`).digest();
}

async function lockCounter(client, hash) {
  await client.query(
    "INSERT INTO admin_login_limits (key_hash, attempts, window_start) VALUES ($1, 0, now()) ON CONFLICT (key_hash) DO NOTHING",
    [hash],
  );
  const result = await client.query(
    `SELECT attempts, (window_start > now() - interval '${WINDOW_SQL}') AS open FROM admin_login_limits WHERE key_hash = $1 FOR UPDATE`,
    [hash],
  );
  return result.rows[0];
}

function blocked(row) {
  return Boolean(row?.open && Number(row.attempts) >= MAX_ATTEMPTS);
}

async function bump(client, hash) {
  await client.query(
    `UPDATE admin_login_limits SET
      attempts = CASE WHEN window_start <= now() - interval '${WINDOW_SQL}' THEN 1 ELSE attempts + 1 END,
      window_start = CASE WHEN window_start <= now() - interval '${WINDOW_SQL}' THEN now() ELSE window_start END
     WHERE key_hash = $1`,
    [hash],
  );
}

async function reset(client, hash) {
  await client.query("UPDATE admin_login_limits SET attempts = 0, window_start = now() WHERE key_hash = $1", [hash]);
}

async function withKeys(client, hashes, fn) {
  const ordered = [...hashes].sort((a, b) => Buffer.compare(a, b));
  const rows = [];
  for (const hash of ordered) rows.push(await lockCounter(client, hash));
  return fn(rows.some(blocked), hashes);
}

export function loginKeys(email, ip) {
  return [keyHash("email", email), keyHash("ip", ip)];
}

export function mfaKeys(adminId, ip) {
  return [keyHash("mfa-user", adminId), keyHash("mfa-ip", ip)];
}

export function bookingKeys(ip) {
  return [keyHash("booking", ip || "local")];
}

export async function rateLimited(client, hashes) {
  return withKeys(client, hashes, (limited) => limited);
}

export async function recordFailure(client, hashes) {
  for (const hash of hashes) await bump(client, hash);
}

export async function clearFailures(client, hashes) {
  for (const hash of hashes) await reset(client, hash);
}
