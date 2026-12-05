import { NextResponse, type NextRequest } from "next/server";

// Hitro (optimistično) preverjanje: brez piškotka seje ni dostopa do zaščitenih strani.
// Pravo preverjanje seje se vedno izvede na strežniku (lib/auth.ts -> requireUser).
const PROTECTED = ["/dashboard", "/inquiries", "/services", "/settings"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (needsAuth && !request.cookies.get("lp_session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/inquiries/:path*", "/services/:path*", "/settings/:path*"],
};
