import { NextResponse, type NextRequest } from 'next/server';
import { matchProtectedRoute } from '@/lib/auth/access';

/**
 * Route protection — FIRST layer only.
 *
 * ── READ THIS BEFORE TRUSTING IT ────────────────────────────────────────────
 * Next.js middleware runs on the Edge runtime, which has no TCP sockets and
 * therefore no MySQL. This file CANNOT verify a session; all it can see is
 * whether a session cookie is present. A forged cookie value sails straight
 * through.
 *
 * That is fine, because it is not the security boundary. Its job is to save a
 * signed-out visitor a wasted page render and send them to the login screen.
 *
 * THE ACTUAL BOUNDARY is `requireSession()` / `requireAdmin()` / `requireGate()`
 * from lib/auth/session.ts, called inside each protected Server Component and
 * every gated Route Handler. Those hit the database and resolve the opaque
 * token to a real user and role.
 *
 * So: adding a path here does NOT protect it. Adding the guard to the page does.
 * The admin check in particular is only enforced in the page — the flag lives in
 * the database and is unreachable from here.
 */

const SESSION_COOKIE = 'taxiq_session';

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const rule = matchProtectedRoute(pathname);
  if (!rule) return NextResponse.next();

  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (!hasSessionCookie) {
    const loginUrl = new URL('/sign-up-login-screen', request.url);
    // Bounce back to the requested page after a successful sign-in. Only a
    // relative path is carried, so this cannot be turned into an open redirect.
    loginUrl.searchParams.set('next', `${pathname}${search}`);
    const res = NextResponse.redirect(loginUrl);
    res.headers.set('Cache-Control', 'no-store, private');
    return res;
  }

  // Cookie present. Whether it is VALID, and whether the user holds the admin
  // flag for an adminOnly route, is decided by the page's own guard.
  const res = NextResponse.next();
  res.headers.set('Cache-Control', 'no-store, private');
  return res;
}

export const config = {
  matcher: [
    '/user-dashboard/:path*',
    '/my-documents/:path*',
    '/my-documents',
    '/profile/:path*',
    '/account/:path*',
    '/user-preferences/:path*',
    '/firm-dashboard/:path*',
    '/firm-management/:path*',
    '/firm-subscription/:path*',
    '/admin-insights/:path*',
    '/super-admin/:path*',
  ],
};
