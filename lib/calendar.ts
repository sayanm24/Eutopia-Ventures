import "server-only";
import type { Booking } from "@/lib/types";

/**
 * Google Calendar hook (stub).
 * TODO: create an event with a Meet link per booking via the Calendar API
 * (service account with domain-wide delegation, or OAuth for each founder), store
 * the event id on the booking, and delete it in onBookingCancelled.
 * Until then each founder's fixed Meet link from /admin is used, and the .ics
 * attachment puts the call in everyone's calendar.
 */
export async function onBookingCreated(booking: Booking): Promise<{ meetLink: string | null }> {
  return { meetLink: booking.meetLink };
}

export async function onBookingCancelled(booking: Booking): Promise<void> {
  void booking;
}
