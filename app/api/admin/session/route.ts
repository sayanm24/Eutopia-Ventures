import type { NextRequest } from "next/server";
import { isAllowlisted, SESSION_COOKIE, SESSION_DAYS, verifyAdminSession } from "@/lib/auth";
import { adminAuth, firebaseAdminConfigured } from "@/lib/firebase/admin";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
  maxAge,
});

/**
 * POST { idToken } → exchanges a fresh Firebase ID token for an httpOnly session cookie.
 * If the user is allowlisted but has no `admin` claim yet, the claim is set and the client
 * is asked to refresh its token and call again ({ refresh: true }).
 */
export async function POST(req: NextRequest) {
  if (!rateLimit(`login:${clientIp(req)}`, 10, 10 * 60_000)) return Response.json({ error: "Too many attempts." }, { status: 429 });
  if (!firebaseAdminConfigured) return Response.json({ error: "Firebase Admin is not configured." }, { status: 503 });
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host"))) return Response.json({ error: "Bad origin." }, { status: 403 });

  const { idToken } = (await req.json().catch(() => ({}))) as { idToken?: string };
  if (!idToken) return Response.json({ error: "Missing token." }, { status: 400 });

  try {
    const t = await adminAuth().verifyIdToken(idToken, true);
    if (!t.email || !t.email_verified || !isAllowlisted(t.email)) {
      return Response.json({ error: "This account isn’t an EUTOPIA admin." }, { status: 403 });
    }
    // Only accept recent sign-ins for minting a session.
    if (Date.now() / 1000 - t.auth_time > 5 * 60) return Response.json({ error: "Please sign in again." }, { status: 401 });

    if (t.admin !== true) {
      const user = await adminAuth().getUser(t.uid);
      await adminAuth().setCustomUserClaims(t.uid, { ...(user.customClaims ?? {}), admin: true });
      return Response.json({ refresh: true });
    }

    const expiresIn = SESSION_DAYS * 24 * 60 * 60 * 1000;
    const session = await adminAuth().createSessionCookie(idToken, { expiresIn });
    return Response.json(
      { ok: true, email: t.email },
      { headers: { "Set-Cookie": serialize(SESSION_COOKIE, session, cookieOptions(expiresIn / 1000)) } },
    );
  } catch (e) {
    console.error("[admin/session]", e);
    return Response.json({ error: "Sign-in failed. Please try again." }, { status: 401 });
  }
}

/** GET → who is signed in (for the admin UI). */
export async function GET(req: NextRequest) {
  const admin = await verifyAdminSession(req.cookies.get(SESSION_COOKIE)?.value);
  return admin ? Response.json({ admin }) : Response.json({ admin: null }, { status: 401 });
}

/** DELETE → sign out: clears the cookie and revokes the user's refresh tokens. */
export async function DELETE(req: NextRequest) {
  const admin = await verifyAdminSession(req.cookies.get(SESSION_COOKIE)?.value, { checkRevoked: false });
  if (admin) await adminAuth().revokeRefreshTokens(admin.uid).catch((err) => console.error("[admin/session] revokeRefreshTokens failed", err));
  const r = Response.json({ ok: true });
  r.headers.append("Set-Cookie", serialize(SESSION_COOKIE, "", cookieOptions(0)));
  return r;
}

function serialize(name: string, value: string, o: ReturnType<typeof cookieOptions>) {
  return [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${o.path}`,
    `Max-Age=${Math.floor(o.maxAge)}`,
    o.httpOnly ? "HttpOnly" : "",
    o.secure ? "Secure" : "",
    `SameSite=${o.sameSite === "strict" ? "Strict" : "Lax"}`,
  ]
    .filter(Boolean)
    .join("; ");
}
