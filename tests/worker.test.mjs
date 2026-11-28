import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { startWorker } from "../scripts/worker.mjs";

test("worker health fails closed when the database is unreachable", async () => {
  const server = await startWorker({
    port: 0,
    pool: { query: async () => { throw new Error("down"); } },
  });
  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(response.status, 503);
    const missing = await fetch(`http://127.0.0.1:${port}/send`);
    assert.equal(missing.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("worker health reads PostgreSQL and does not send mail", { skip: process.env.TEST_DATABASE !== "1" }, async () => {
  const pool = new pg.Pool({ max: 1 });
  const server = await startWorker({ port: 0, pool });
  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok", scope: "worker" });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  }
});
