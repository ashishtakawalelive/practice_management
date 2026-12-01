import { NextResponse, type NextRequest } from "next/server";
import { PORTAL_COOKIE, SESSION_COOKIE, verifyPortalSession, verifySession } from "@/lib/session";

const PUBLIC = ["/login", "/signup"];
// Machine endpoints authenticate themselves (e.g. CRON_SECRET), not with the login cookie.
const MACHINE = ["/api/cron/"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // The landing page and the user guide hold no firm data: open to everyone, signed in or not.
  if (pathname === "/" || pathname === "/guide") return NextResponse.next();
  // A shared link often picks up the sentence's full stop ("/guide."): send it to the guide.
  if (pathname === "/guide.") return NextResponse.redirect(new URL("/guide", req.url));
  if (MACHINE.some((p) => pathname.startsWith(p))) return NextResponse.next();

  // Client portal: its own sign-in and cookie, fully separate from staff sessions.
  if (pathname === "/portal" || pathname.startsWith("/portal/")) {
    const portal = await verifyPortalSession(req.cookies.get(PORTAL_COOKIE)?.value);
    const isLogin = pathname === "/portal/login";
    if (!portal && !isLogin) return NextResponse.redirect(new URL("/portal/login", req.url));
    if (portal && isLogin) return NextResponse.redirect(new URL("/portal", req.url));
    return NextResponse.next();
  }

  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const isPublic = PUBLIC.some((p) => pathname.startsWith(p));

  if (!session && !isPublic) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (session && isPublic) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)"],
};
