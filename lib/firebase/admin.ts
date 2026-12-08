import "server-only";
import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

export const firebaseAdminConfigured = Boolean(projectId && clientEmail && privateKey);

let app: App | undefined;

// Firestore lives as long as the process, but this module can be evaluated more than once
// (dev hot reload, separate server bundles). settings() may only run once per instance,
// so the configured instance is kept on globalThis instead of a module variable.
const g = globalThis as typeof globalThis & { __eutopiaAdminDb?: Firestore };

function adminApp() {
  if (!firebaseAdminConfigured) throw new Error("Firebase Admin is not configured (FIREBASE_PROJECT_ID / CLIENT_EMAIL / PRIVATE_KEY).");
  app ??= getApps().length ? getApp() : initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  return app;
}

/** Firestore with Admin privileges. Bypasses security rules: every caller must do its own checks. */
export function adminDb() {
  if (!g.__eutopiaAdminDb) {
    const db = getFirestore(adminApp());
    try {
      db.settings({ ignoreUndefinedProperties: true });
    } catch {
      // already configured by an earlier evaluation of this module: same instance, same settings
    }
    g.__eutopiaAdminDb = db;
  }
  return g.__eutopiaAdminDb;
}

export function adminAuth() {
  return getAuth(adminApp());
}

/** Admin allowlist from ADMIN_EMAILS (lower-cased). */
export function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
