import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifyAdminSession } from "@/lib/auth";
import { isMaintenanceOn } from "@/lib/db";
import { firebaseAdminConfigured } from "@/lib/firebase/admin";

const MAINT_COOKIE = "eu_maint";
/** Admins browsing a public page are served its preview twin (hidden things shown and tagged). */
const PREVIEW: Record<string, string> = { "/": "/preview", "/studio": "/preview/studio", "/experiences": "/preview/experiences" };

/**
 * Runs before every page request (Node runtime).
 *  1. /admin/* (except /admin/login) needs a valid admin session, or redirects to login.
 *  2. Maintenance mode: visitors get the maintenance page (503); admins pass through and
 *     get an `eu_maint` cookie so the site can show them a banner. /admin is always reachable.
 * Every admin API route re-checks the session itself; this only guards the pages.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const cookie = req.cookies.get(SESSION_COOKIE)?.value;

  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") return NextResponse.next();
    // checkRevoked=false keeps page loads fast; the API routes do the full revocation check.
    const admin = await verifyAdminSession(cookie, { checkRevoked: false });
    if (!admin) {
      const url = new URL("/admin/login", req.url);
      if (pathname !== "/admin") url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  const isPreviewPath = pathname === "/preview" || pathname.startsWith("/preview/");
  const previewTarget = Object.hasOwn(PREVIEW, pathname) ? PREVIEW[pathname] : null;

  if (isPreviewPath) {
    // Never reachable by non-admins (or when the store/auth is not configured).
    const admin = cookie && firebaseAdminConfigured ? await verifyAdminSession(cookie, { checkRevoked: false }) : null;
    if (!admin) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    return NextResponse.next({ headers: { "Cache-Control": "private, no-store" } });
  }

  if (pathname === "/maintenance" || !firebaseAdminConfigured) return NextResponse.next();

  const on = await isMaintenanceOn(); // cached ~30 s, fails open

  // Resolve admin once, and only when it matters (maintenance on, or a previewable page with a session).
  const admin = cookie && (on || previewTarget) ? await verifyAdminSession(cookie, { checkRevoked: false }) : null;

  const finish = (res: NextResponse) => {
    if (admin && previewTarget) res.headers.set("Cache-Control", "private, no-store");
    if (on) res.cookies.set(MAINT_COOKIE, "1", { path: "/", sameSite: "strict", maxAge: 60 * 60 });
    else if (req.cookies.has(MAINT_COOKIE)) res.cookies.delete(MAINT_COOKIE);
    return res;
  };

  if (!on || admin) {
    if (admin && previewTarget) {
      const url = req.nextUrl.clone();
      url.pathname = previewTarget;
      return finish(NextResponse.rewrite(url));
    }
    return finish(NextResponse.next());
  }
  const res = NextResponse.rewrite(new URL("/maintenance", req.url), { status: 503 });
  res.headers.set("Retry-After", "1800");
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export const config = {
  // Pages only: skip Next internals, API routes and static files.
  matcher: ["/((?!api|_next/static|_next/image|media|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|svg|webp|avif|mp4|webm|woff2|ico|ics)$).*)"],
};
