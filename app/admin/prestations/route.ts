export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { adminServices } from "../../../lib/routes/booking.mjs";

export function GET(request: Request) {
  return adminServices(request);
}

export function POST(request: Request) {
  return adminServices(request);
}
