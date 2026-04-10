import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { UserRole } from "@/types";

const ROUTE_ROLES: Record<string, UserRole[]> = {
  "/admin": ["ADMIN"],
  "/manager": ["MANAGER"],
  "/teacher": ["TEACHER"],
};

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const role = (req.nextauth.token?.role ?? "") as UserRole;

    for (const [prefix, allowed] of Object.entries(ROUTE_ROLES)) {
      if (pathname.startsWith(prefix)) {
        if (!allowed.includes(role)) {
          return new NextResponse(null, { status: 403 });
        }
      }
    }
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: ["/admin/:path*", "/manager/:path*", "/teacher/:path*"],
};
