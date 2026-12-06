import { connection, type NextRequest } from "next/server";
import type { FounderId } from "@/content/site";
import { getAvailability, getBookedStarts, StoreUnavailableError } from "@/lib/db";
import { firebaseAdminConfigured } from "@/lib/firebase/admin";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { computeSlots, founderIds, IST } from "@/lib/slots";

/** GET /api/bookings/availability?founder=sayan → open slots (ISO UTC) for the bookable window. */
export async function GET(req: NextRequest) {
  await connection();
  const founder = req.nextUrl.searchParams.get("founder") as FounderId | null;
  if (!founder || !founderIds.includes(founder)) return Response.json({ error: "Unknown founder." }, { status: 400 });
  if (!rateLimit(`av:${clientIp(req)}`, 60, 60_000)) return Response.json({ error: "Too many requests." }, { status: 429 });
  if (!firebaseAdminConfigured) return Response.json({ error: "Booking is not set up yet." }, { status: 503 });

  try {
    const now = new Date();
    const av = await getAvailability();
    const booked = await getBookedStarts(founder, av, now);
    const slots = computeSlots(av, founder, now, booked);
    return Response.json(
      { founder, timeZone: IST, slotMinutes: av.slotMinutes, slots },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
    throw e;
  }
}
