import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { cacheLife, cacheTag } from "next/cache";
import { StoreUnavailableError } from "@/lib/db";
import { adminDb, firebaseAdminConfigured } from "@/lib/firebase/admin";
import { defaultVisibility, mergeVisibility, type Visibility, type VisibilityRecord } from "@/lib/visibility-schema";

const DOC = "settings/visibility";
export const VISIBILITY_TAG = "site-visibility";

/** Public read: cached; a store problem fails open to the defaults. */
export async function getVisibility(): Promise<Visibility> {
  "use cache";
  cacheTag(VISIBILITY_TAG);
  cacheLife("hours");
  if (!firebaseAdminConfigured) return defaultVisibility();
  try {
    const snap = await adminDb().doc(DOC).get();
    return snap.exists ? mergeVisibility(snap.data()) : defaultVisibility();
  } catch (e) {
    console.error("[visibility] falling back to defaults:", e);
    return defaultVisibility();
  }
}

/** Uncached read for the admin editor. */
export async function getVisibilityRecord(): Promise<VisibilityRecord> {
  try {
    const snap = await adminDb().doc(DOC).get();
    const data = snap.data() ?? {};
    return {
      ...(snap.exists ? mergeVisibility(data) : defaultVisibility()),
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : null,
      updatedBy: typeof data.updatedBy === "string" ? data.updatedBy : null,
    };
  } catch (e) {
    console.error("[firestore]", e);
    throw new StoreUnavailableError("The visibility database is not reachable right now.");
  }
}

export async function saveVisibility(v: Visibility, by: string): Promise<VisibilityRecord> {
  try {
    // Whole-doc set(): section keys contain dots, which update() would read as nesting.
    await adminDb().doc(DOC).set({ pages: v.pages, sections: v.sections, works: v.works, items: v.items, updatedAt: FieldValue.serverTimestamp(), updatedBy: by });
  } catch (e) {
    console.error("[firestore]", e);
    throw new StoreUnavailableError("The visibility database is not reachable right now.");
  }
  return getVisibilityRecord();
}
