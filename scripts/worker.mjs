import http from "node:http";
import pg from "pg";
import { isMain } from "../lib/cli.mjs";
import { processOutbox } from "../lib/mail.mjs";
import { purgeExpired } from "../lib/retention.mjs";

export function startWorker({ port = 0, host = "127.0.0.1", pool }) {
  const server = http.createServer(async (request, response) => {
    if (request.url !== "/health") {
      response.writeHead(404, { "cache-control": "no-store" });
      response.end();
      return;
    }
    try {
      await pool.query("SELECT 1");
      response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      response.end(JSON.stringify({ status: "ok", scope: "worker" }));
    } catch {
      response.writeHead(503, { "cache-control": "no-store" });
      response.end();
    }
  });
  return new Promise((resolve) => {
    server.listen(port, host, () => resolve(server));
  });
}

async function tick(pool) {
  try {
    await processOutbox(pool);
  } catch (error) {
    console.error(JSON.stringify({ event: "mail_failed", error: String(error?.message || error).slice(0, 500) }));
  }
  try {
    await purgeExpired(pool);
  } catch (error) {
    console.error(JSON.stringify({ event: "purge_failed", error: String(error?.message || error).slice(0, 500) }));
  }
}

if (isMain(import.meta.url)) {
  const pool = new pg.Pool({ max: 2 });
  const port = Number(process.env.WORKER_PORT || 3001);
  const every = Number(process.env.WORKER_POLL_MS || 15000);
  startWorker({ port, host: "0.0.0.0", pool }).then((server) => {
    console.log(`worker listening on ${server.address().port}`);
    tick(pool);
    const timer = setInterval(() => tick(pool), every);
    timer.unref();
  });
}
