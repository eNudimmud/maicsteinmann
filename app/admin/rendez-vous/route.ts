export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { adminAppointments } from "../../../lib/routes/booking.mjs";

export function GET(request: Request) {
  return adminAppointments(request);
}

export function POST(request: Request) {
  return adminAppointments(request);
}