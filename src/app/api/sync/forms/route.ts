/**
 * POST /api/sync/forms — Google Forms 응답 동기화 (SYSTEM)
 * Apps Script에서 X-Sync-Secret 헤더를 포함하여 호출
 *
 * 예상 body:
 * {
 *   submittedAt: string,
 *   schoolLevel: "초등학교" | "중학교" | "고등학교",
 *   schoolName: string,
 *   sport: string,
 *   teacherName: string,
 *   teacherEmail: string,
 *   teamCount: number
 * }
 */
import { NextResponse } from "next/server";
import { getApplications, appendApplication } from "@/lib/google/sheets";
import type { ApiResponse, SchoolLevel } from "@/types";

export async function POST(request: Request) {
  // 시크릿 검증
  const secret = request.headers.get("x-sync-secret");
  if (!secret || secret !== process.env.FORMS_SYNC_SECRET) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "인증 실패" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json() as {
      submittedAt?: string;
      schoolLevel?: string;
      schoolName?: string;
      sport?: string;
      teacherName?: string;
      teacherEmail?: string;
      teamCount?: number;
    };

    // 필수 필드 검증
    const { submittedAt, schoolLevel, schoolName, sport, teacherName, teacherEmail } = body;
    if (!schoolLevel || !schoolName || !sport || !teacherName || !teacherEmail) {
      return NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "필수 필드가 누락되었습니다." },
        { status: 400 }
      );
    }

    // 중복 신청 방지: 학교명 + 종목 복합키
    const existing = await getApplications();
    const duplicate = existing.some(
      (a) => a.schoolName === schoolName && a.sport === sport
    );
    if (duplicate) {
      return NextResponse.json<ApiResponse<{ skipped: true }>>(
        { ok: true, data: { skipped: true } },
        { status: 200 }
      );
    }

    const submissionId = await appendApplication({
      submittedAt: submittedAt ?? new Date().toISOString(),
      schoolLevel: schoolLevel as SchoolLevel,
      schoolName,
      sport,
      teacherName,
      teacherEmail,
      teamCount: body.teamCount ?? 1,
      applicationDocUrl: "",
    });

    return NextResponse.json<ApiResponse<{ submissionId: string }>>(
      { ok: true, data: { submissionId } },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}
