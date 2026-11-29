import pg from "pg";

let pool;

export function getPool() {
  if (!pool) pool = new pg.Pool({ max: 10 });
  return pool;
}
