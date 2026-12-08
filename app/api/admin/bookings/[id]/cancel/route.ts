import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { onBookingCancelled } from "@/lib/calendar";
import { cancelBooking, StoreUnavailableError } from "@/lib/db";
import { sendCancellationEmails } from "@/lib/email";

/** POST /api/admin/bookings/:id/cancel → cancels, frees the slot and emails the visitor (if email is set up). */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/admin/bookings/[id]/cancel">) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { id } = await ctx.params;
  const { notify = true } = (await req.json().catch(() => ({}))) as { notify?: boolean };
  try {
    const booking = await cancelBooking(decodeURIComponent(id));
    if (!booking) return Response.json({ error: "Booking not found." }, { status: 404 });
    await onBookingCancelled(booking);
    const mail = notify ? await sendCancellationEmails(booking) : { sent: false, error: undefined };
    return Response.json({ booking, emailed: mail.sent, ...(mail.error ? { emailError: mail.error } : {}) });
  } catch (e) {
    if (e instanceof StoreUnavailableError) return Response.json({ error: e.message }, { status: 503 });
    throw e;
  }
}
