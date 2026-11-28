export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { adminHours } from "../../../lib/routes/booking.mjs";

export function GET(request: Request) {
  return adminHours(request);
}

export function POST(request: Request) {
  return adminHours(request);
}
