import pg from "pg";
import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { isMain } from "../lib/cli.mjs";

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

export async function grantAppPrivileges(client, role) {
  if (!IDENTIFIER.test(role)) throw new Error("Invalid application role");
  const statements = [
    `GRANT USAGE ON SCHEMA public TO ${role}`,
    `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE services, resources, weekly_hours, schedule_exceptions, appointments, appointment_tokens, notification_outbox, waitlist_entries, content_pages, faq_entries, journal_posts TO ${role}`,
    `GRANT SELECT, UPDATE ON TABLE booking_settings TO ${role}`,
    `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE admin_sessions, admin_login_limits TO ${role}`,
    `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE admin_recovery_codes TO ${role}`,
    `GRANT SELECT, INSERT ON TABLE admin_audit_log TO ${role}`,
    `GRANT SELECT ON TABLE admin_accounts TO ${role}`,
    `GRANT UPDATE (totp_secret, totp_enabled, totp_confirmed_at, totp_last_step, recovery_pending) ON TABLE admin_accounts TO ${role}`,
    `REVOKE INSERT, DELETE, TRUNCATE ON TABLE admin_accounts FROM ${role}`,
    `REVOKE UPDATE, DELETE, TRUNCATE ON TABLE admin_audit_log FROM ${role}`,
    `REVOKE ALL ON TABLE schema_migrations FROM ${role}`,
    `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${role}`,
  ];
  for (const statement of statements) await client.query(statement);
}

export async function migrate() {
  const client = new pg.Client();
  await client.connect();
  let applied = 0;
  try {
    await client.query("SELECT pg_advisory_lock(82910421)");
    await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())");
    for (const name of (await readdir("db/migrations")).filter((file) => /^\d+.*\.sql$/.test(file)).sort()) {
      const raw = await readFile(`db/migrations/${name}`, "utf8");
      const checksum = createHash("sha256").update(raw).digest("hex");
      const existing = await client.query("SELECT checksum FROM schema_migrations WHERE name = $1", [name]);
      if (existing.rowCount) {
        if (existing.rows[0].checksum !== checksum) throw new Error(`Migration changed: ${name}`);
        continue;
      }
      const sql = raw.trim().replace(/^BEGIN;\s*/i, "").replace(/COMMIT;\s*$/i, "");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)", [name, checksum]);
        await client.query("COMMIT");
        applied += 1;
        console.log("Applied", name);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
    if (process.env.APP_DB_USER) await grantAppPrivileges(client, process.env.APP_DB_USER);
    if (applied === 0) console.log("Migrations unchanged");
  } finally {
    await client.end();
  }
}

if (isMain(import.meta.url)) {
  migrate().catch((error) => {
    console.error(error instanceof Error ? error.message : "Migration failed");
    process.exit(1);
  });
}
