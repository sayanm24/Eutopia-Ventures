import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { cacheLife, cacheTag } from "next/cache";
import { applyEditable, defaultEditable, mergeSaved, type EditableContent, type SiteContent } from "@/lib/content-schema";
import { StoreUnavailableError } from "@/lib/db";
import { adminDb, firebaseAdminConfigured } from "@/lib/firebase/admin";

const CONTENT = "settings/content";
export const CONTENT_TAG = "site-content";

/**
 * Public site content: defaults from content/site.ts with the admin's saved edits on top.
 * Cached; saving in /admin expires the tag so the next visit renders the new text.
 * If the store can't be read, the site still renders with the defaults.
 */
export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");
  if (!firebaseAdminConfigured) return applyEditable(defaultEditable());
  try {
    const snap = await adminDb().doc(CONTENT).get();
    return applyEditable(snap.exists ? mergeSaved(snap.data()?.content) : defaultEditable());
  } catch (e) {
    console.error("[content] falling back to defaults:", e);
    return applyEditable(defaultEditable());
  }
}

export interface ContentRecord {
  content: EditableContent;
  updatedAt: string | null;
  updatedBy: string | null;
}

/** Uncached read for the admin editor. */
export async function getEditableContent(): Promise<ContentRecord> {
  try {
    const snap = await adminDb().doc(CONTENT).get();
    const data = snap.data() ?? {};
    return {
      content: snap.exists ? mergeSaved(data.content) : defaultEditable(),
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : null,
      updatedBy: typeof data.updatedBy === "string" ? data.updatedBy : null,
    };
  } catch (e) {
    console.error("[firestore]", e);
    throw new StoreUnavailableError("The content database is not reachable right now.");
  }
}

export async function saveEditableContent(content: EditableContent, by: string) {
  try {
    await adminDb().doc(CONTENT).set({ content, updatedAt: FieldValue.serverTimestamp(), updatedBy: by });
  } catch (e) {
    console.error("[firestore]", e);
    throw new StoreUnavailableError("The content database is not reachable right now.");
  }
  return getEditableContent();
}

export async function resetEditableContent() {
  try {
    await adminDb().doc(CONTENT).delete();
  } catch (e) {
    console.error("[firestore]", e);
    throw new StoreUnavailableError("The content database is not reachable right now.");
  }
}
