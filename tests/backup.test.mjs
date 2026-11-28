import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";
import { backupsToKeep, createBackup, pgTools, restoreBackup } from "../scripts/backup.mjs";
import { existsSync } from "node:fs";

test("backup rotation keeps seven days, four weeks and six months", () => {
  const now = new Date("2026-11-28T12:00:00Z");
  const keep = backupsToKeep([
    { id: "today", at: new Date("2026-11-28T08:00:00Z") },
    { id: "six-days", at: new Date("2026-11-22T08:00:00Z") },
    { id: "week", at: new Date("2026-11-10T08:00:00Z") },
    { id: "same-week", at: new Date("2026-11-09T08:00:00Z") },
    { id: "month", at: new Date("2026-08-15T08:00:00Z") },
    { id: "same-month", at: new Date("2026-08-02T08:00:00Z") },
    { id: "ancient", at: new Date("2025-01-01T08:00:00Z") },
  ], now);
  assert.equal(keep.has("today"), true);
  assert.equal(keep.has("six-days"), true);
  assert.equal(keep.has("week"), true);
  assert.equal(keep.has("same-week"), false);
  assert.equal(keep.has("month"), true);
  assert.equal(keep.has("same-month"), false);
  assert.equal(keep.has("ancient"), false);
});

test("an encrypted dump restores into an empty database", { skip: process.env.TEST_DATABASE !== "1" }, async () => {
  const tools = pgTools();
  assert.equal(existsSync(tools.dump), true);
  assert.equal(existsSync(tools.psql), true);
  const source = "cabinet_backup_src";
  const admin = new pg.Client();
  await admin.connect();
  const directory = await mkdtemp(join(tmpdir(), "cabinet-backup-"));
  const key = "backup-key-for-tests-32";
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${source}`);
    await admin.query(`CREATE DATABASE ${source}`);
    const seeded = new pg.Client({ database: source });
    await seeded.connect();
    await seeded.query("CREATE TABLE marker (note text)");
    await seeded.query("INSERT INTO marker (note) VALUES ('rond')");
    await seeded.end();
    const file = await createBackup({ directory, database: source, key });
    await admin.query(`DROP DATABASE ${source}`);
    await restoreBackup({ file, database: source, key });
    const restored = new pg.Client({ database: source });
    await restored.connect();
    const note = await restored.query("SELECT note FROM marker");
    assert.equal(note.rows[0].note, "rond");
    await restored.end();
  } finally {
    await admin.query(`DROP DATABASE IF EXISTS ${source}`);
    await admin.end();
    await rm(directory, { recursive: true, force: true });
  }
});
