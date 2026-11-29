import { spawn } from "node:child_process";
import { mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { isMain } from "../lib/cli.mjs";

const DAY = 86_400_000;

function isoWeek(date) {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc - yearStart) / DAY + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function backupsToKeep(entries, now = new Date()) {
  const keep = new Set();
  const sorted = entries.filter((item) => item.at <= now).sort((a, b) => b.at - a.at);
  for (const item of sorted) {
    if (now - item.at < 7 * DAY) keep.add(item.id);
  }
  const seenWeeks = new Set();
  let weeks = 0;
  for (const item of sorted) {
    const key = isoWeek(item.at);
    if (seenWeeks.has(key)) continue;
    seenWeeks.add(key);
    if (now - item.at < 28 * DAY) {
      keep.add(item.id);
      weeks += 1;
      if (weeks === 4) break;
    }
  }
  const seenMonths = new Set();
  let months = 0;
  for (const item of sorted) {
    const key = `${item.at.getUTCFullYear()}-${item.at.getUTCMonth()}`;
    if (seenMonths.has(key)) continue;
    seenMonths.add(key);
    const monthsAgo = (now.getUTCFullYear() - item.at.getUTCFullYear()) * 12 + (now.getUTCMonth() - item.at.getUTCMonth());
    if (monthsAgo >= 0 && monthsAgo < 6) {
      keep.add(item.id);
      months += 1;
      if (months === 6) break;
    }
  }
  return keep;
}

function run(command, args, env, input) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env, stdio: ["pipe", "pipe", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited ${code}: ${stderr.slice(0, 400)}`));
    });
    if (input) child.stdin.end(input);
    else child.stdin.end();
  });
}

export function pgTools() {
  const dump = process.env.PG_DUMP || "/usr/lib/postgresql/17/bin/pg_dump";
  const restore = process.env.PG_RESTORE || "/usr/lib/postgresql/17/bin/pg_restore";
  const psql = process.env.PSQL || "/usr/lib/postgresql/17/bin/psql";
  return { dump, restore, psql };
}

function assertIdentifier(name) {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) throw new Error("Invalid database name");
}

export async function createBackup({ directory, database, env = process.env, now = new Date(), key = env.BACKUP_KEY } = {}) {
  if (!key || String(key).length < 16) throw new Error("BACKUP_KEY must contain at least 16 characters");
  const tools = pgTools();
  await mkdir(directory, { recursive: true });
  const stamp = now.toISOString().replace(/[:.]/g, "-");
  const target = join(directory, `cabinet-${stamp}.dump.gpg`);
  const temporary = `${target}.partial`;
  const source = database || env.PGDATABASE || "cabinet";
  assertIdentifier(source);
  const dump = spawn(tools.dump, ["--format=custom", "--no-owner", "--dbname", source], {
    env: { ...env, PGPASSWORD: env.PGPASSWORD || "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const encrypt = spawn("gpg", ["--batch", "--yes", "--pinentry-mode", "loopback", "--passphrase-fd", "3", "--symmetric", "--cipher-algo", "AES256", "-o", temporary], {
    stdio: ["pipe", "ignore", "pipe", "pipe"],
  });
  encrypt.stdio[3].end(`${key}\n`);
  dump.stdout.pipe(encrypt.stdin);
  const errors = [];
  dump.stderr.on("data", (chunk) => errors.push(String(chunk)));
  encrypt.stderr.on("data", (chunk) => errors.push(String(chunk)));
  const [dumpCode, encryptCode] = await Promise.all([
    new Promise((resolve) => dump.on("close", resolve)),
    new Promise((resolve) => encrypt.on("close", resolve)),
  ]);
  if (dumpCode !== 0 || encryptCode !== 0) {
    await rm(temporary, { force: true });
    throw new Error(errors.join("").slice(0, 500) || "backup failed");
  }
  await rename(temporary, target);
  return target;
}

export async function restoreBackup({ file, database, env = process.env, key = env.BACKUP_KEY } = {}) {
  if (!key) throw new Error("BACKUP_KEY is missing");
  assertIdentifier(database);
  const tools = pgTools();
  const maintenance = env.PGDATABASE || "cabinet";
  const adminEnv = { ...env, PGPASSWORD: env.PGPASSWORD || "" };
  await run(tools.psql, ["--dbname", maintenance, "-v", "ON_ERROR_STOP=1", "-c", `DROP DATABASE IF EXISTS ${database}`], adminEnv);
  await run(tools.psql, ["--dbname", maintenance, "-v", "ON_ERROR_STOP=1", "-c", `CREATE DATABASE ${database}`], adminEnv);
  const decrypt = spawn("gpg", ["--batch", "--yes", "--pinentry-mode", "loopback", "--passphrase-fd", "3", "--decrypt", file], {
    stdio: ["ignore", "pipe", "pipe", "pipe"],
  });
  const restore = spawn(tools.restore, ["--no-owner", "--dbname", database], {
    env: { ...env, PGPASSWORD: env.PGPASSWORD || "", PGDATABASE: database },
    stdio: ["pipe", "ignore", "pipe"],
  });
  decrypt.stdio[3].end(`${key}\n`);
  decrypt.stdout.pipe(restore.stdin);
  const errors = [];
  decrypt.stderr.on("data", (chunk) => errors.push(String(chunk)));
  restore.stderr.on("data", (chunk) => errors.push(String(chunk)));
  const [decryptCode, restoreCode] = await Promise.all([
    new Promise((resolve) => decrypt.on("close", resolve)),
    new Promise((resolve) => restore.on("close", resolve)),
  ]);
  if (decryptCode !== 0 || restoreCode !== 0) throw new Error(errors.join("").slice(0, 500) || "restore failed");
}

export async function rotateBackups(directory, now = new Date()) {
  const names = (await readdir(directory)).filter((name) => name.endsWith(".dump.gpg"));
  const entries = [];
  for (const name of names) {
    const match = /^cabinet-(.+)\.dump\.gpg$/.exec(name);
    if (!match) continue;
    const at = new Date(match[1].replace(/-(\d{2})-(\d{2})-(\d{3})Z$/, ":$1:$2.$3Z"));
    if (Number.isNaN(at.getTime())) {
      const info = await stat(join(directory, name));
      entries.push({ id: name, at: info.mtime });
    } else {
      entries.push({ id: name, at });
    }
  }
  const keep = backupsToKeep(entries, now);
  const removed = [];
  for (const entry of entries) {
    if (keep.has(entry.id)) continue;
    await rm(join(directory, entry.id));
    removed.push(entry.id);
  }
  return { kept: [...keep], removed };
}

if (isMain(import.meta.url)) {
  const directory = process.env.BACKUP_DIR || "backups";
  createBackup({ directory }).then(async (file) => {
    const rotation = await rotateBackups(directory);
    console.log(JSON.stringify({ file, ...rotation }));
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : "backup failed");
    process.exit(1);
  });
}
