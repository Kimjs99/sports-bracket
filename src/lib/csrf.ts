/**
 * CSRF 보호 유틸리티
 * - API Route에서 state-mutating 요청(POST/PATCH/PUT/DELETE)에 적용
 * - NextAuth의 CSRF 토큰을 활용 (same-origin 검증)
 */
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextResponse } from "next/server";
import type { ApiResponse } from "@/types";

/**
 * Origin 헤더가 허용된 도메인인지 검증
 * Vercel 배포 URL 또는 로컬 개발 환경 허용
 */
export function validateOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // 서버-서버 호출 (Apps Script 등)

  const allowed = [
    process.env.NEXTAUTH_URL ?? "http://localhost:3000",
    "http://localhost:3000",
  ].filter(Boolean);

  return allowed.some((a) => origin.startsWith(a));
}

/**
 * 세션 + Origin 검증을 동시에 수행하는 헬퍼
 * mutating API Route 핸들러 최상단에서 호출
 */
export async function requireSessionAndOrigin(
  request: Request
): Promise<{ ok: true; session: Awaited<ReturnType<typeof getServerSession>> } | { ok: false; response: NextResponse }> {
  if (!validateOrigin(request)) {
    return {
      ok: false,
      response: NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "허용되지 않은 출처입니다." },
        { status: 403 }
      ),
    };
  }

  const session = await getServerSession(authOptions);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "로그인이 필요합니다." },
        { status: 401 }
      ),
    };
  }

  return { ok: true, session };
}
