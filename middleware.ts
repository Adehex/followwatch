import { NextRequest, NextResponse } from "next/server";

// Note: middleware runs on the Edge runtime, which can't use `jose`'s
// Node crypto path or Prisma — so this layer only checks that *a* session
// cookie is present as a fast, cheap gate. Every page and API route still
// verifies the token's signature and loads the real user server-side via
// lib/auth/session.ts before touching any data. Defense in depth, not the
// only line of defense.
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/unfollowers",
  "/followers",
  "/relationships",
  "/analytics",
  "/settings",
];

export function middleware(request: NextRequest) {
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    request.nextUrl.pathname.startsWith(prefix)
  );
  if (!isProtected) return NextResponse.next();

  const hasSession = request.cookies.has("followwatch_session");
  if (!hasSession) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/unfollowers/:path*", "/followers/:path*", "/relationships/:path*", "/analytics/:path*", "/settings/:path*"],
};
