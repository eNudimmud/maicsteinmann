export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getPool } from "../../../lib/db.mjs";
import { createContentHttp } from "../../../lib/content-http.mjs";

function handler(request: Request) {
  return createContentHttp(getPool(), {
    siteOrigin: process.env.SITE_ORIGIN || "http://127.0.0.1:8080",
    secureCookies: process.env.COOKIE_SECURE === "1",
  }).handle(request);
}

export function GET(request: Request) {
  return handler(request);
}

export function POST(request: Request) {
  return handler(request);
}
