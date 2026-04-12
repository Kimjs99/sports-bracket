/**
 * GET /api/admin/role-codes — 역할별 코드 조회 (ADMIN)
 * PATCH /api/admin/role-codes — 역할 코드 변경 (ADMIN)
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getRoleCodes, updateRoleCode } from "@/lib/google/sheets";
import type { ApiResponse, UserRole } from "@/types";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json<ApiResponse<never>>({ ok: false, message: "권한이 없습니다." }, { status: 403 });
  }
  try {
    const codes = await getRoleCodes();
    return NextResponse.json<ApiResponse<typeof codes>>({ ok: true, data: codes });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json<ApiResponse<never>>({ ok: false, message: "권한이 없습니다." }, { status: 403 });
  }
  try {
    const { role, code } = await request.json() as { role: UserRole; code: string };
    if (!role || !code || code.length < 6) {
      return NextResponse.json<ApiResponse<never>>({ ok: false, message: "role과 6자 이상의 code가 필요합니다." }, { status: 400 });
    }
    await updateRoleCode(role, code);
    return NextResponse.json<ApiResponse<{ ok: true }>>({ ok: true, data: { ok: true } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}
