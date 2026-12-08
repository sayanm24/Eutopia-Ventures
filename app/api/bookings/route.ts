import type { NextRequest } from "next/server";
import { onBookingCreated } from "@/lib/calendar";
import { createBooking, getAvailability, isMaintenanceOn, SlotTakenError, StoreUnavailableError } from "@/lib/db";
import { sendBookingEmails } from "@/lib/email";
import { firebaseAdminConfigured } from "@/lib/firebase/admin";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isOfferedSlot } from "@/lib/slots";
import { parseBooking } from "@/lib/validate";

/** POST /api/bookings → creates a booking for a free slot. */
export async function POST(req: NextRequest) {
  if (!rateLimit(`book:${clientIp(req)}`, 5, 10 * 60_000)) {
    return Response.json({ error: "Too many booking attempts. Please try again in a few minutes." }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  // Honeypot: real people never fill the hidden "website" field. Pretend success.
  if (body && typeof body.website === "string" && body.website.trim()) return Response.json({ ok: true }, { status: 201 });

  const parsed = parseBooking(body);
  if (!parsed.ok) return Response.json({ error: "Please check the form.", fields: parsed.errors }, { status: 422 });
  if (!firebaseAdminConfigured) return Response.json({ error: "Booking is not set up yet." }, { status: 503 });

  try {
    if (await isMaintenanceOn()) return Response.json({ error: "The site is in maintenance. Please email us instead." }, { status: 503 });
    const input = parsed.data;
    const av = await getAvailability();
    if (!isOfferedSlot(av, input.founder, input.start, new Date())) {
      return Response.json({ error: "That time isn’t available any more. Please pick another." }, { status: 409 });
    }
    const end = new Date(Date.parse(input.start) + av.slotMinutes * 60_000).toISOString();
    const booking = await createBooking({ ...input, end, meetLink: av.founders[input.founder].meetLink });

    const { meetLink } = await onBookingCreated(booking);
    const emailed = (await sendBookingEmails({ ...booking, meetLink })).sent;

    return Response.json(
      { ok: true, booking: { id: booking.id, founder: booking.founder, start: booking.start, end: booking.end, meetLink }, emailed },
      { status: 201 },
    );
  } catch (e) {
    if (e instanceof SlotTakenError) return Response.json({ error: "Someone just booked that time. Please pick another." }, { status: 409 });
    if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
    throw e;
  }
}
