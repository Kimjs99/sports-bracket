/**
 * PATCH /api/brackets/[id]/round-schedule
 * 라운드별 경기 일정(날짜·장소·경기별 시작시간) 저장 (MANAGER·ADMIN)
 * bracketData.roundSchedules JSON 필드 업데이트
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getBracketById, updateBracketData } from "@/lib/google/sheets";
import type { ApiResponse, RoundSchedule } from "@/types";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "MANAGER" && session.user.role !== "ADMIN")) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json() as { roundSchedules: RoundSchedule[] };
    if (!Array.isArray(body.roundSchedules)) {
      return NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "roundSchedules 배열이 필요합니다." },
        { status: 400 }
      );
    }

    const bracket = await getBracketById(params.id);
    if (!bracket) {
      return NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "대진표를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 기존 bracketData에 roundSchedules 병합 후 저장
    const updated = { ...bracket.bracketData, roundSchedules: body.roundSchedules };
    await updateBracketData(params.id, updated);

    return NextResponse.json<ApiResponse<{ ok: true }>>({ ok: true, data: { ok: true } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}
