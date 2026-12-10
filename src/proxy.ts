import { NextResponse, type NextRequest } from "next/server";

// Auth.js session cookie names (the second is used over HTTPS, e.g. on Vercel)
const SESSION_COOKIES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
];

/**
 * Coarse gate only: bounces visitors with no session cookie to /login.
 * It cannot tell whether the session is valid, because sessions live in the
 * database. Real checks happen on the server via requireUser/requirePermission.
 */
export default function proxy(request: NextRequest) {
  const hasSessionCookie = SESSION_COOKIES.some((name) =>
    request.cookies.has(name),
  );

  if (!hasSessionCookie) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};