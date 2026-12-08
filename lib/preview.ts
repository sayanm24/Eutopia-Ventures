import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { SESSION_COOKIE, verifyAdminSession } from "@/lib/auth";

/** Defence in depth behind proxy.ts: preview pages 404 for anyone who is not a signed-in admin. */
export async function requirePreviewAdmin() {
  const jar = await cookies();
  // verifySessionCookie reads Date.now() (token expiry). With cacheComponents that read must be
  // marked request-time, or the prerender of /preview/* fails with "unstable value Date.now()".
  await io();
  const admin = await verifyAdminSession(jar.get(SESSION_COOKIE)?.value, { checkRevoked: false });
  if (!admin) notFound();
  return admin;
}
