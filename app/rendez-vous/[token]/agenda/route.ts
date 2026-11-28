export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { icsGet } from "../../../../lib/routes/booking.mjs";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  return icsGet(token);
}
