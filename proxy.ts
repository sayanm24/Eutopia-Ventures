import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifyAdminSession } from "@/lib/auth";

/**
 * Runs before every page request (Node runtime).
 *  1. /admin/* (except /admin/login) needs a valid admin session, or redirects to login.
 * Every admin API route re-checks the session itself; this only guards the pages.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const cookie = req.cookies.get(SESSION_COOKIE)?.value;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    // checkRevoked=false keeps page loads fast; the API routes do the full revocation check.
    const admin = await verifyAdminSession(cookie, { checkRevoked: false });
    if (!admin) {
      const url = new URL("/admin/login", req.url);
      if (pathname !== "/admin") url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  // Pages only: skip Next internals, API routes and static files.
  matcher: ["/((?!api|_next/static|_next/image|media|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|svg|webp|avif|mp4|webm|woff2|ico|ics)$).*)"],
};
