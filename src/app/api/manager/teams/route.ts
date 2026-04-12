/**
 * GET /api/manager/teams?sport=축구&level=중학교
 * 해당 종목·학교급 참가신청 학교 + 팀 목록 조회 (MANAGER·ADMIN)
 * PII 미포함: 교사명·이메일 제외
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getApplications } from "@/lib/google/sheets";
import type { ApiResponse, SchoolLevel } from "@/types";

export interface TeamEntry {
  schoolName: string;
  schoolLevel: SchoolLevel;
  teamCount: number;
  docConfirmed: boolean;
  teamNames: string[];  // teamCount=1 → ["학교명"], 2 → ["학교명A","학교명B"]
}

function buildTeamNames(schoolName: string, teamCount: number): string[] {
  if (teamCount <= 1) return [schoolName];
  return Array.from({ length: teamCount }, (_, i) =>
    `${schoolName}${String.fromCharCode(65 + i)}`   // A, B, C …
  );
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "MANAGER" && session.user.role !== "ADMIN")) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const sport = searchParams.get("sport");
  const level = searchParams.get("level") as SchoolLevel | null;

  if (!sport || !level) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "sport, level 파라미터가 필요합니다." },
      { status: 400 }
    );
  }

  try {
    const applications = await getApplications();
    const filtered = applications.filter(
      (a) => a.sport === sport && a.schoolLevel === level
    );

    // 학교명 기준 중복 제거 — 동일 학교 다중 신청 시 teamCount 합산
    const bySchool = new Map<string, { teamCount: number; docConfirmed: boolean }>();
    for (const app of filtered) {
      const existing = bySchool.get(app.schoolName);
      if (existing) {
        existing.teamCount += app.teamCount;
        existing.docConfirmed = existing.docConfirmed || app.docConfirmed;
      } else {
        bySchool.set(app.schoolName, {
          teamCount: app.teamCount,
          docConfirmed: app.docConfirmed,
        });
      }
    }

    const teams: TeamEntry[] = Array.from(bySchool.entries()).map(([schoolName, info]) => ({
      schoolName,
      schoolLevel: level,
      teamCount: info.teamCount,
      docConfirmed: info.docConfirmed,
      teamNames: buildTeamNames(schoolName, info.teamCount),
    }));

    return NextResponse.json<ApiResponse<TeamEntry[]>>({ ok: true, data: teams });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}
