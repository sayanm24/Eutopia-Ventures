import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import type { FounderId } from "@/content/site";
import { adminDb } from "@/lib/firebase/admin";
import { bookingId, bookingWindow, defaultAvailability, founderIds, isValidRange } from "@/lib/slots";
import type { JoinInput } from "@/lib/validate";
import type { Availability, Booking, FounderAvailability, SiteSettings, WeeklyHours } from "@/lib/types";

const AVAILABILITY = "settings/availability";
const SITE = "settings/site";

/** Thrown when Firestore can't be reached (not created yet, API disabled, network). */
export class StoreUnavailableError extends Error {}

async function guard<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof SlotTakenError || e instanceof StoreUnavailableError) throw e;
    console.error("[firestore]", e);
    throw new StoreUnavailableError("The booking database is not reachable right now.");
  }
}

// ---------- Availability ----------

/** Saved availability merged over the defaults, so new founders/fields always exist. */
export async function getAvailability(): Promise<Availability> {
  return guard(async () => {
    const snap = await adminDb().doc(AVAILABILITY).get();
    return mergeAvailability(snap.exists ? (snap.data() as Partial<Availability>) : {});
  });
}

export function mergeAvailability(saved: Partial<Availability>): Availability {
  const base = defaultAvailability();
  const out: Availability = {
    slotMinutes: clampInt(saved.slotMinutes, 15, 120, base.slotMinutes),
    minNoticeHours: clampInt(saved.minNoticeHours, 0, 24 * 14, base.minNoticeHours),
    horizonDays: clampInt(saved.horizonDays, 1, 90, base.horizonDays),
    founders: base.founders,
  };
  for (const id of founderIds) {
    const s = saved.founders?.[id] as Partial<FounderAvailability> | undefined;
    if (!s) continue;
    out.founders[id] = {
      weekly: s.weekly ? sanitizeWeekly(s.weekly) : base.founders[id].weekly,
      blockedDates: Array.isArray(s.blockedDates) ? s.blockedDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort() : [],
      meetLink: typeof s.meetLink === "string" && /^https:\/\/meet\.google\.com\//.test(s.meetLink) ? s.meetLink : null,
    };
  }
  return out;
}

function sanitizeWeekly(w: Partial<WeeklyHours>): WeeklyHours {
  const out = {} as WeeklyHours;
  for (const d of ["0", "1", "2", "3", "4", "5", "6"] as const) {
    out[d] = (Array.isArray(w[d]) ? w[d]! : [])
      .filter((r) => r && isValidRange(r))
      .map((r) => ({ start: r.start, end: r.end }))
      .sort((a, b) => a.start.localeCompare(b.start));
  }
  return out;
}

function clampInt(v: unknown, min: number, max: number, fallback: number) {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.round(v) : fallback;
  return Math.min(max, Math.max(min, n));
}

export async function saveAvailability(av: Availability) {
  const clean = mergeAvailability(av);
  await guard(() => adminDb().doc(AVAILABILITY).set(clean));
  return clean;
}

// ---------- Bookings ----------

type BookingDoc = Omit<Booking, "id" | "start" | "end" | "createdAt" | "cancelledAt"> & {
  start: Timestamp;
  end: Timestamp;
  createdAt: Timestamp;
  cancelledAt: Timestamp | null;
};

function toBooking(id: string, d: BookingDoc): Booking {
  return {
    ...d,
    id,
    start: d.start.toDate().toISOString(),
    end: d.end.toDate().toISOString(),
    createdAt: d.createdAt?.toDate().toISOString() ?? new Date(0).toISOString(),
    cancelledAt: d.cancelledAt ? d.cancelledAt.toDate().toISOString() : null,
  };
}

/** ISO starts of confirmed bookings for a founder inside the bookable window. */
export async function getBookedStarts(founder: FounderId, av: Availability, now: Date) {
  const { from, to } = bookingWindow(av, now);
  return guard(async () => {
    const snap = await adminDb()
      .collection("bookings")
      .where("founder", "==", founder)
      .where("start", ">=", Timestamp.fromDate(from))
      .where("start", "<", Timestamp.fromDate(to))
      .get();
    return new Set(
      snap.docs.filter((d) => (d.data() as BookingDoc).status === "confirmed").map((d) => (d.data() as BookingDoc).start.toDate().toISOString()),
    );
  });
}

export class SlotTakenError extends Error {}

export type NewBooking = Pick<Booking, "founder" | "start" | "end" | "name" | "email" | "company" | "message" | "timeZone" | "meetLink">;

/**
 * Creates the booking in a transaction. The document id is founder + slot start, so two
 * requests for the same slot hit the same document: the second one sees it and fails.
 * A cancelled booking frees its slot and may be overwritten.
 */
export async function createBooking(b: NewBooking): Promise<Booking> {
  const id = bookingId(b.founder, b.start);
  const ref = adminDb().collection("bookings").doc(id);
  return guard(() =>
    adminDb().runTransaction(async (tx) => {
      const existing = await tx.get(ref);
      if (existing.exists && (existing.data() as BookingDoc).status === "confirmed") throw new SlotTakenError("That slot was just booked.");
      const now = Timestamp.now();
      const doc: BookingDoc = {
        ...b,
        start: Timestamp.fromDate(new Date(b.start)),
        end: Timestamp.fromDate(new Date(b.end)),
        status: "confirmed",
        createdAt: now,
        cancelledAt: null,
      };
      tx.set(ref, doc);
      return toBooking(id, doc);
    }),
  );
}

export async function listBookings({ from, limit = 200 }: { from?: Date; limit?: number } = {}) {
  return guard(async () => {
    let q = adminDb().collection("bookings").orderBy("start", "desc");
    if (from) q = q.where("start", ">=", Timestamp.fromDate(from));
    const snap = await q.limit(limit).get();
    return snap.docs.map((d) => toBooking(d.id, d.data() as BookingDoc)).reverse(); // newest N, oldest first
  });
}

export async function getBooking(id: string) {
  return guard(async () => {
    const snap = await adminDb().collection("bookings").doc(id).get();
    return snap.exists ? toBooking(snap.id, snap.data() as BookingDoc) : null;
  });
}

export async function cancelBooking(id: string) {
  const ref = adminDb().collection("bookings").doc(id);
  return guard(() =>
    adminDb().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return null;
      const d = snap.data() as BookingDoc;
      if (d.status === "cancelled") return toBooking(id, d);
      tx.update(ref, { status: "cancelled", cancelledAt: FieldValue.serverTimestamp() });
      return { ...toBooking(id, d), status: "cancelled" as const, cancelledAt: new Date().toISOString() };
    }),
  );
}

// ---------- Site settings (maintenance) ----------

const defaultSettings: SiteSettings = { maintenance: false, maintenanceMessage: null, updatedAt: null, updatedBy: null };

export async function getSiteSettings(): Promise<SiteSettings> {
  return guard(async () => {
    const snap = await adminDb().doc(SITE).get();
    if (!snap.exists) return defaultSettings;
    const d = snap.data()!;
    return {
      maintenance: d.maintenance === true,
      maintenanceMessage: typeof d.maintenanceMessage === "string" ? d.maintenanceMessage : null,
      updatedAt: d.updatedAt?.toDate?.().toISOString() ?? null,
      updatedBy: d.updatedBy ?? null,
    };
  });
}

export async function saveSiteSettings(s: Pick<SiteSettings, "maintenance" | "maintenanceMessage">, by: string) {
  await guard(() =>
    adminDb()
      .doc(SITE)
      .set({ maintenance: s.maintenance, maintenanceMessage: s.maintenanceMessage?.slice(0, 280) || null, updatedAt: FieldValue.serverTimestamp(), updatedBy: by }, { merge: true }),
  );
  invalidateMaintenanceCache();
  return getSiteSettings();
}

// Cached flag for the proxy: one Firestore read per instance every 30 s at most.
let cache: { value: boolean; at: number } | null = null;
const TTL = 30_000;

/** Maintenance flag with a short in-memory cache. Fails open (site stays up) if Firestore is unreachable. */
export async function isMaintenanceOn() {
  if (cache && Date.now() - cache.at < TTL) return cache.value;
  try {
    const value = (await getSiteSettings()).maintenance;
    cache = { value, at: Date.now() };
    return value;
  } catch {
    cache = { value: false, at: Date.now() };
    return false;
  }
}

export function invalidateMaintenanceCache() {
  cache = null;
}

// ---------- Join requests ----------

/** Messages from the "Join" form (collection `joinRequests`, server-only). */
export async function saveJoinRequest(j: JoinInput) {
  await guard(() => adminDb().collection("joinRequests").add({ ...j, createdAt: Timestamp.now() }));
}
