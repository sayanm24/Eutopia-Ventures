import "server-only";
import { adminAuth, adminEmails, firebaseAdminConfigured } from "@/lib/firebase/admin";

export const SESSION_COOKIE = "__session";
export const SESSION_DAYS = 5;

export interface AdminUser {
  uid: string;
  email: string;
}

/** True when an email is on the ADMIN_EMAILS allowlist. */
export function isAllowlisted(email: string | undefined | null) {
  return Boolean(email && adminEmails().includes(email.toLowerCase()));
}

/**
 * Verifies a session cookie value. An admin needs BOTH the `admin` custom claim and a
 * current place on the allowlist, so removing someone from ADMIN_EMAILS locks them out at once.
 */
export async function verifyAdminSession(cookie: string | undefined, { checkRevoked = true } = {}): Promise<AdminUser | null> {
  if (!cookie || !firebaseAdminConfigured) return null;
  try {
    const t = await adminAuth().verifySessionCookie(cookie, checkRevoked);
    if (t.admin !== true || !isAllowlisted(t.email)) return null;
    return { uid: t.uid, email: t.email! };
  } catch {
    return null;
  }
}

type CookieReader = { cookies: { get(name: string): { value: string } | undefined } };

/**
 * For admin API routes: returns the admin, or a 401/403 Response to return as-is.
 * Mutating requests must also come from our own origin (CSRF defence on top of SameSite=strict).
 */
export async function requireAdmin(req: Request & CookieReader): Promise<AdminUser | Response> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (!origin || !host || new URL(origin).host !== host) {
      return Response.json({ error: "Bad origin." }, { status: 403 });
    }
  }
  const admin = await verifyAdminSession(req.cookies.get(SESSION_COOKIE)?.value);
  return admin ?? Response.json({ error: "Not signed in." }, { status: 401 });
}
