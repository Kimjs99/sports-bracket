import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { UserRole } from "@/types";

const ROUTE_ROLES: Record<string, UserRole[]> = {
  "/admin": ["ADMIN"],
  "/manager": ["MANAGER", "ADMIN"],
  "/teacher": ["TEACHER", "MANAGER", "ADMIN"],
};

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token as { role?: UserRole; pending?: boolean } | null;
    const role = (token?.role ?? "") as UserRole;

    // pending 상태: 코드 미검증 → /login/verify로 리디렉션
    if (token?.pending && !pathname.startsWith("/login")) {
      return NextResponse.redirect(new URL("/login/verify", req.url));
    }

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
  matcher: ["/admin/:path*", "/manager/:path*", "/teacher/:path*", "/login/verify"],
};
