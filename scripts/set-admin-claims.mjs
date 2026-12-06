// Syncs the `admin` custom claim with ADMIN_EMAILS.
// usage: npm run admins:sync   (reads .env.local)
// - grants { admin: true } to every allowlisted user who has signed in at least once
// - removes the claim from anyone who has it but is no longer on the list
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const { FIREBASE_PROJECT_ID: projectId, FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_PRIVATE_KEY, ADMIN_EMAILS = "" } = process.env;
if (!projectId || !clientEmail || !FIREBASE_PRIVATE_KEY) {
  console.error("Missing FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY in .env.local");
  process.exit(1);
}
const privateKey = FIREBASE_PRIVATE_KEY.split(String.raw`\n`).join("\n");
const auth = getAuth(initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) }));
const allow = new Set(ADMIN_EMAILS.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean));

for (const email of allow) {
  try {
    const u = await auth.getUserByEmail(email);
    if (u.customClaims?.admin === true) console.log(`= ${email} already admin`);
    else {
      await auth.setCustomUserClaims(u.uid, { ...(u.customClaims ?? {}), admin: true });
      console.log(`+ ${email} is now admin`);
    }
  } catch (e) {
    if (e.code === "auth/user-not-found") console.log(`… ${email} hasn't signed in yet: the claim is set on first sign-in at /admin/login`);
    else throw e;
  }
}

let pageToken;
do {
  const page = await auth.listUsers(1000, pageToken);
  for (const u of page.users) {
    if (u.customClaims?.admin === true && !allow.has((u.email ?? "").toLowerCase())) {
      const { admin, ...rest } = u.customClaims;
      void admin;
      await auth.setCustomUserClaims(u.uid, rest);
      await auth.revokeRefreshTokens(u.uid);
      console.log(`- ${u.email ?? u.uid} removed from admins`);
    }
  }
  pageToken = page.pageToken;
} while (pageToken);
console.log("Done.");
