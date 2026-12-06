/**
 * Slot calculation. Pure functions, no I/O, so they run the same on server and client.
 * Availability is stored as IST wall-clock times. India has no DST, so IST = UTC+05:30 always.
 */
import { booking, founders, type FounderId } from "@/content/site";
import type { Availability, FounderAvailability, Slot, TimeRange, WeeklyHours } from "@/lib/types";

export const IST = "Asia/Kolkata";
const IST_OFFSET_MS = 330 * 60_000;
const DAY_MS = 86_400_000;

export const founderIds = founders.map((f) => f.id) as FounderId[];

export function defaultAvailability(): Availability {
  const one = (): FounderAvailability => ({
    weekly: structuredClone(booking.defaultWeekly) as unknown as WeeklyHours,
    blockedDates: [],
    meetLink: null,
  });
  return {
    founders: Object.fromEntries(founderIds.map((id) => [id, one()])) as Record<FounderId, FounderAvailability>,
    slotMinutes: booking.durationMinutes,
    minNoticeHours: booking.minNoticeHours,
    horizonDays: booking.horizonDays,
  };
}

/** "YYYY-MM-DD" of an instant, in IST. */
export function istDateKey(d: Date) {
  return new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** IST weekday (0 = Sunday) of a "YYYY-MM-DD" key. */
export function weekdayOf(dateKey: string) {
  return new Date(`${dateKey}T00:00:00Z`).getUTCDay();
}

/** Instant for an IST wall-clock time on an IST date. */
export function istToUtc(dateKey: string, hhmm: string) {
  return new Date(Date.parse(`${dateKey}T${hhmm}:00Z`) - IST_OFFSET_MS);
}

export function addDays(dateKey: string, n: number) {
  return new Date(Date.parse(`${dateKey}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);

export function isValidRange(r: TimeRange) {
  return HHMM.test(r.start) && HHMM.test(r.end) && toMin(r.end) > toMin(r.start);
}

/** First and last instants that can possibly hold a slot (for querying bookings). */
export function bookingWindow(av: Availability, now: Date) {
  const from = new Date(now.getTime() + av.minNoticeHours * 3_600_000);
  const to = istToUtc(addDays(istDateKey(now), av.horizonDays + 1), "00:00");
  return { from, to };
}

/**
 * All open slots for a founder, from now + notice to the end of the horizon.
 * `booked` holds ISO start strings of confirmed bookings.
 */
export function computeSlots(av: Availability, founder: FounderId, now: Date, booked: Set<string> = new Set()): Slot[] {
  const fa = av.founders[founder];
  if (!fa) return [];
  const { from } = bookingWindow(av, now);
  const blocked = new Set(fa.blockedDates);
  const step = av.slotMinutes;
  const slots: Slot[] = [];
  const today = istDateKey(now);

  for (let i = 0; i <= av.horizonDays; i++) {
    const day = addDays(today, i);
    if (blocked.has(day)) continue;
    const ranges = fa.weekly[String(weekdayOf(day)) as keyof WeeklyHours] ?? [];
    for (const r of ranges) {
      if (!isValidRange(r)) continue;
      for (let m = toMin(r.start); m + step <= toMin(r.end); m += step) {
        const hh = String(Math.floor(m / 60)).padStart(2, "0");
        const mm = String(m % 60).padStart(2, "0");
        const start = istToUtc(day, `${hh}:${mm}`);
        if (start < from) continue;
        const iso = start.toISOString();
        if (booked.has(iso)) continue;
        slots.push({ start: iso, end: new Date(start.getTime() + step * 60_000).toISOString() });
      }
    }
  }
  // Ranges may be saved out of order; keep output sorted and unique.
  const seen = new Set<string>();
  return slots.filter((s) => !seen.has(s.start) && seen.add(s.start)).sort((a, b) => a.start.localeCompare(b.start));
}

/** True when `startIso` is a real, currently offered slot (ignoring existing bookings). */
export function isOfferedSlot(av: Availability, founder: FounderId, startIso: string, now: Date) {
  return computeSlots(av, founder, now).some((s) => s.start === startIso);
}

export function bookingId(founder: FounderId, startIso: string) {
  return `${founder}_${startIso}`;
}
