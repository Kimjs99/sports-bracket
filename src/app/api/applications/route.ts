/**
 * GET /api/applications — 참가신청 현황 조회 (ADMIN)
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getApplications } from "@/lib/google/sheets";
import type { ApiResponse, Application } from "@/types";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }
  const applications = await getApplications();
  return NextResponse.json<ApiResponse<Application[]>>({ ok: true, data: applications });
}
