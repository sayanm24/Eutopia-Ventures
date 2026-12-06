import type { FounderId } from "@/content/site";

/**
 * Firestore layout
 *  settings/availability  → Availability (one doc)
 *  settings/site          → SiteSettings (maintenance flag)
 *  bookings/{founder}_{startISO} → Booking. The id is the slot itself, so a slot can only exist once.
 * All writes go through API routes (Admin SDK). Rules only allow admins (custom claim) direct access.
 */

/** "HH:MM" in IST, end exclusive. */
export interface TimeRange {
  start: string;
  end: string;
}

/** 0 = Sunday … 6 = Saturday, IST. */
export type WeeklyHours = Record<"0" | "1" | "2" | "3" | "4" | "5" | "6", TimeRange[]>;

export interface FounderAvailability {
  weekly: WeeklyHours;
  /** "YYYY-MM-DD" (IST) days with no bookings. */
  blockedDates: string[];
  /** Fixed Google Meet link for this founder's calls, until the Calendar integration creates one per event. */
  meetLink: string | null;
}

export interface Availability {
  founders: Record<FounderId, FounderAvailability>;
  slotMinutes: number;
  /** Earliest bookable slot is now + this many hours. */
  minNoticeHours: number;
  /** How many days ahead can be booked. */
  horizonDays: number;
}

export type BookingStatus = "confirmed" | "cancelled";

export interface Booking {
  id: string;
  founder: FounderId;
  /** ISO strings (UTC) in API responses; Firestore Timestamps in storage. */
  start: string;
  end: string;
  name: string;
  email: string;
  company: string | null;
  message: string;
  /** Visitor's IANA time zone, for emails in their local time. */
  timeZone: string;
  status: BookingStatus;
  meetLink: string | null;
  createdAt: string;
  cancelledAt: string | null;
}

export interface SiteSettings {
  maintenance: boolean;
  maintenanceMessage: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface Slot {
  start: string; // ISO UTC
  end: string;
}
