"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseClientConfigured = Boolean(config.apiKey && config.projectId && config.appId);

let app: FirebaseApp | undefined;

/** Browser Firebase app (used for admin sign-in only; all data goes through our API routes). */
export function clientApp() {
  if (!firebaseClientConfigured) throw new Error("Firebase web config is missing (NEXT_PUBLIC_FIREBASE_*).");
  app ??= getApps().length ? getApp() : initializeApp(config);
  return app;
}

export function clientAuth(): Auth {
  return getAuth(clientApp());
}
