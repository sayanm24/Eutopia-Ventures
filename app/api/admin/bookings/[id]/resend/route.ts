import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getBooking, StoreUnavailableError } from "@/lib/db";
import { sendConfirmationEmail } from "@/lib/email";

/** POST /api/admin/bookings/:id/resend → re-sends the confirmation to the client only. */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/admin/bookings/[id]/resend">) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { id } = await ctx.params;
  try {
    const booking = await getBooking(decodeURIComponent(id));
    if (!booking) return Response.json({ error: "Booking not found." }, { status: 404 });
    if (booking.status === "cancelled") return Response.json({ error: "Booking is cancelled." }, { status: 409 });
    const mail = await sendConfirmationEmail(booking);
    return Response.json({ emailed: mail.sent, ...(mail.error ? { emailError: mail.error } : {}) });
  } catch (e) {
    if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
    throw e;
  }
}
