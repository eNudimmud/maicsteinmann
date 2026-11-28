export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { manageGet, managePost } from "../../../lib/routes/booking.mjs";

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  return manageGet(request, token);
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  return managePost(request, token);
}
