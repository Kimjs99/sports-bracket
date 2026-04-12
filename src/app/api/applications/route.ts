/**
 * GET  /api/applications — 참가신청 현황 조회 (ADMIN)
 * POST /api/applications — 참가신청 제출 (TEACHER)
 *   - multipart/form-data: schoolLevel, schoolName, sport, teamCount, teacherName, teacherEmail, file
 *   - Drive 업로드 → 공유 링크 → [참가신청] 시트 저장
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getApplications, appendApplication } from "@/lib/google/sheets";
import { uploadApplicationDoc } from "@/lib/google/drive";
import type { ApiResponse, Application, SchoolLevel } from "@/types";

const ALLOWED_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }
  try {
    const applications = await getApplications();
    return NextResponse.json<ApiResponse<Application[]>>({ ok: true, data: applications });
  } catch {
    return NextResponse.json<ApiResponse<Application[]>>({ ok: true, data: [] });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "로그인이 필요합니다." },
      { status: 401 }
    );
  }

  const formData = await request.formData();
  const schoolLevel = formData.get("schoolLevel") as SchoolLevel | null;
  const schoolName  = formData.get("schoolName")  as string | null;
  const sport       = formData.get("sport")        as string | null;
  const teamCount   = formData.get("teamCount")    as string | null;
  const teacherName = formData.get("teacherName")  as string | null;
  const teacherEmail= formData.get("teacherEmail") as string | null;
  const file        = formData.get("file")         as File | null;

  if (!schoolLevel || !schoolName || !sport || !teamCount) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "schoolLevel, schoolName, sport, teamCount 필드가 필요합니다." },
      { status: 400 }
    );
  }

  if (file) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "PDF, JPG, PNG 파일만 업로드 가능합니다." },
        { status: 400 }
      );
    }
    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "파일 크기는 10MB를 초과할 수 없습니다." },
        { status: 400 }
      );
    }
  }

  // Drive 업로드(파일 있을 때만) + Sheets 저장
  try {
    let applicationDocUrl = "";
    if (file) {
      const ext = file.name.split(".").pop() ?? "pdf";
      const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const fileName = `${date}_${schoolName}_참가신청서.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      applicationDocUrl = await uploadApplicationDoc(buffer, fileName, file.type, sport);
    }

    // 교사 정보: 폼 제출값 우선, 없으면 세션에서 보완
    const resolvedTeacherName  = (teacherName  ?? "").trim() || (session.user.name  ?? "");
    const resolvedTeacherEmail = (teacherEmail ?? "").trim() || (session.user.email ?? "");

    // [참가신청] 시트 저장
    const submissionId = await appendApplication({
      submittedAt: new Date().toISOString(),
      schoolLevel,
      schoolName,
      sport,
      teacherName: resolvedTeacherName,
      teacherEmail: resolvedTeacherEmail,
      teamCount: Number(teamCount),
      applicationDocUrl,
    });

    return NextResponse.json<ApiResponse<{ submissionId: string; docUrl: string }>>(
      { ok: true, data: { submissionId, docUrl: applicationDocUrl } },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message },
      { status: 500 }
    );
  }
}
