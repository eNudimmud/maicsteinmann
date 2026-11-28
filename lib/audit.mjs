import { createHash } from "node:crypto";

const ACTIONS = new Set([
  "login_failure",
  "login_rate_limited",
  "login_password_ok",
  "mfa_failure",
  "mfa_success",
  "mfa_enrolled",
  "recovery_codes_acknowledged",
  "recovery_code_used",
  "logout",
  "sessions_revoked",
  "appointment_cancelled",
  "service_updated",
  "schedule_updated",
  "content_updated",
]);

export function sanitizeMetadata(input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  for (const [key, value] of Object.entries(input)) {
    if (key !== "reason" && key !== "method") continue;
    if (typeof value !== "string" || !/^[a-z0-9_-]{1,40}$/.test(value)) continue;
    out[key] = value;
  }
  return out;
}

export async function writeAudit(client, { adminId = null, action, metadata = {}, ip = "local" }) {
  if (!ACTIONS.has(action)) throw new Error("Unknown audit action");
  await client.query(
    "INSERT INTO admin_audit_log (admin_id, action, metadata, ip_hash) VALUES ($1, $2, $3::jsonb, $4)",
    [adminId, action, JSON.stringify(sanitizeMetadata(metadata)), createHash("sha256").update(String(ip)).digest()],
  );
}
