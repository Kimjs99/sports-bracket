/**
 * DELETE /api/admin/reset — 전체 데이터 초기화 (ADMIN 전용)
 * 참가신청·대진표·경기결과·공지 시트의 데이터 행을 모두 삭제합니다.
 * 역할(ROLES) 시트는 삭제하지 않습니다.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { clearAllData } from "@/lib/google/sheets";
import type { ApiResponse } from "@/types";

export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  try {
    await clearAllData();
    return NextResponse.json<ApiResponse<{ message: string }>>({
      ok: true,
      data: { message: "모든 데이터가 초기화되었습니다." },
    });
  } catch (err) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: err instanceof Error ? err.message : "초기화 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
