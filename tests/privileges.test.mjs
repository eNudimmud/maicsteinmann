import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { grantAppPrivileges } from "../scripts/migrate.mjs";

const skip = process.env.TEST_DATABASE !== "1";
const role = "cabinet_app_test";

test("application role cannot change the schema, passwords or the audit log", { skip }, async () => {
  const admin = new pg.Client();
  await admin.connect();
  const password = "app-test-only";
  try {
    await admin.query(`DROP OWNED BY ${role}`);
  } catch {
    // The role does not exist on the first run.
  }
  await admin.query(`DROP ROLE IF EXISTS ${role}`);
  await admin.query(`CREATE ROLE ${role} LOGIN PASSWORD '${password}'`);
  try {
    await grantAppPrivileges(admin, role);
    const app = new pg.Client({
      host: process.env.PGHOST || "localhost",
      port: Number(process.env.PGPORT || 5432),
      user: role,
      password,
      database: process.env.PGDATABASE,
    });
    await app.connect();
    try {
      await assert.rejects(app.query("DROP TABLE admin_accounts"), { code: "42501" });
      await assert.rejects(app.query("INSERT INTO schema_migrations (name, checksum) VALUES ('x', 'y')"), { code: "42501" });
      await assert.rejects(app.query("UPDATE admin_accounts SET password_hash = 'x'"), { code: "42501" });
      await assert.rejects(app.query("DELETE FROM admin_audit_log"), { code: "42501" });
      await assert.rejects(app.query("INSERT INTO admin_accounts (email, password_hash) VALUES ('x@example.invalid', 'x')"), { code: "42501" });
      await app.query(
        "INSERT INTO admin_audit_log (action, metadata) VALUES ('login_failure', '{\"reason\":\"unknown_account\"}'::jsonb)",
      );
      const read = await app.query("SELECT count(*)::int AS n FROM admin_accounts");
      assert.equal(typeof read.rows[0].n, "number");
    } finally {
      await app.end();
    }
  } finally {
    await admin.query("DELETE FROM admin_audit_log WHERE admin_id IS NULL AND action = 'login_failure'");
    await admin.query(`DROP OWNED BY ${role}`);
    await admin.query(`DROP ROLE IF EXISTS ${role}`);
    await admin.end();
  }
});
