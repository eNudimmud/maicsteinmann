export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { serviceGet, servicePost } from "../../../lib/routes/booking.mjs";

export async function GET(request: Request, context: { params: Promise<{ serviceId: string }> }) {
  const { serviceId } = await context.params;
  return serviceGet(request, serviceId);
}

export async function POST(request: Request, context: { params: Promise<{ serviceId: string }> }) {
  const { serviceId } = await context.params;
  return servicePost(request, serviceId);
}
