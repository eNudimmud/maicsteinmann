import { spawn, spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";

function bootTicks(pid) {
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
    return Number(stat.slice(stat.lastIndexOf(")") + 2).split(" ")[19]);
  } catch {
    return 0;
  }
}

const ownStart = bootTicks("self");

function stopLingeringNext() {
  let entries = [];
  try {
    entries = readdirSync("/proc");
  } catch {
    return;
  }
  for (const name of entries) {
    if (!/^\d+$/.test(name)) continue;
    const pid = Number(name);
    if (pid === process.pid) continue;
    let command = "";
    try {
      command = readFileSync(`/proc/${pid}/cmdline`, "utf8").replaceAll("\0", " ");
    } catch {
      continue;
    }
    if (!command.includes("next")) continue;
    if (!/next dev|next-server|next start/.test(command)) continue;
    if (bootTicks(pid) < ownStart) continue;
    try {
      process.kill(pid, "SIGTERM");
    } catch {
      // Already gone.
    }
  }
}

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(" ")} exited ${code}`));
    });
  });
}

async function canConnect(env) {
  const client = new pg.Client({
    host: env.PGHOST || "127.0.0.1",
    port: Number(env.PGPORT || 5432),
    user: env.PGUSER,
    password: env.PGPASSWORD,
    database: env.PGDATABASE,
  });
  try {
    await client.connect();
    await client.query("SELECT 1");
    return true;
  } catch {
    return false;
  } finally {
    try {
      await client.end();
    } catch {
      // The probe connection is already closed.
    }
  }
}

async function startEmbedded(env) {
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const directory = await mkdtemp(join(tmpdir(), "cabinet-pg-"));
  const port = 54329;
  const database = new EmbeddedPostgres({
    databaseDir: directory,
    user: "cabinet",
    password: "verify-only",
    port,
    persistent: false,
    authMethod: "password",
    autoRehydrateSymlinks: true,
    initdbFlags: ["--locale=C", "--encoding=UTF8"],
    onLog: () => {},
  });
  await database.initialise();
  await database.start();
  try {
    await database.createDatabase("cabinet");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/already exists/i.test(message)) throw error;
  }
  env.PGHOST = "127.0.0.1";
  env.PGPORT = String(port);
  env.PGUSER = "cabinet";
  env.PGPASSWORD = "verify-only";
  env.PGDATABASE = "cabinet";
  env.TEST_DATABASE = "1";
  console.log(`PostgreSQL 17 started on 127.0.0.1:${port} for local verification`);
  return { database, directory };
}

const env = { ...process.env, TEST_DATABASE: process.env.TEST_DATABASE || "1", NEXT_TELEMETRY_DISABLED: "1" };
let embedded = null;

try {
  if (await canConnect(env)) {
    console.log("Using the PostgreSQL server already configured in the environment");
  } else if (spawnSync("docker", ["compose", "version"], { encoding: "utf8" }).status === 0 && process.env.VERIFY_USE_DOCKER === "1") {
    console.log("Starting PostgreSQL with Docker Compose");
    await run("docker", ["compose", "up", "-d", "--wait", "db"], env);
    if (!(await canConnect(env))) throw new Error("Docker Compose database did not become reachable");
  } else {
    embedded = await startEmbedded(env);
  }
  await run("npm", ["run", "lint"], env);
  await run("npm", ["run", "typecheck"], env);
  await run("node", ["scripts/migrate.mjs"], env);
  await run("node", ["scripts/migrate.mjs"], env);
  await run("npm", ["test"], env);
  await run("npm", ["run", "build"], env);
  console.log("Verification passed: lint, typecheck, migrations, tests, build");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Verification failed");
  process.exitCode = 1;
} finally {
  stopLingeringNext();
  if (embedded) {
    try {
      await embedded.database.stop();
    } catch (error) {
      console.error(error instanceof Error ? error.message : "Could not stop PostgreSQL");
    }
    await rm(embedded.directory, { recursive: true, force: true });
  }
}
