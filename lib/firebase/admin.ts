import "server-only";
import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

export const firebaseAdminConfigured = Boolean(projectId && clientEmail && privateKey);

let app: App | undefined;
let db: Firestore | undefined;

function adminApp() {
  if (!firebaseAdminConfigured) throw new Error("Firebase Admin is not configured (FIREBASE_PROJECT_ID / CLIENT_EMAIL / PRIVATE_KEY).");
  app ??= getApps().length ? getApp() : initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  return app;
}

/** Firestore with Admin privileges. Bypasses security rules: every caller must do its own checks. */
export function adminDb() {
  if (!db) {
    db = getFirestore(adminApp());
    db.settings({ ignoreUndefinedProperties: true });
  }
  return db;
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
