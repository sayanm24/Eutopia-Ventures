import { connection, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listBookings, StoreUnavailableError } from "@/lib/db";

/** GET /api/admin/bookings → recent and upcoming bookings (last 60 days onward). */
export async function GET(req: NextRequest) {
  await connection();
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  try {
    const bookings = await listBookings({ from: new Date(Date.now() - 60 * 86_400_000), limit: 500 });
    return Response.json({ bookings }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
    throw e;
  }
}
