export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { servicesGet } from "../../lib/routes/booking.mjs";

export function GET(request: Request) {
  return servicesGet(request);
}
