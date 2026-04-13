/**
 * GET /api/public/stats — 공개 참가현황 통계 (인증 불필요)
 * 종목별 · 학교급별 신청 집계를 반환합니다.
 */
import { NextResponse } from "next/server";
import { getApplications } from "@/lib/google/sheets";
import type { SchoolLevel } from "@/types";

export interface SchoolEntry {
  schoolName: string;
  schoolLevel: SchoolLevel;
  teamCount: number;
  confirmed: boolean;
}

export interface SportStat {
  sport: string;
  total: number;
  byLevel: Record<SchoolLevel, number>;
  confirmed: number;
  schools: SchoolEntry[];
}

export interface PublicStats {
  totalSchools: number;
  sports: SportStat[];
  updatedAt: string;
}

export async function GET() {
  try {
    const applications = await getApplications();

    const sportMap = new Map<string, SportStat>();

    for (const app of applications) {
      if (!sportMap.has(app.sport)) {
        sportMap.set(app.sport, {
          sport: app.sport,
          total: 0,
          byLevel: { 초등학교: 0, 중학교: 0, 고등학교: 0 },
          confirmed: 0,
          schools: [],
        });
      }
      const stat = sportMap.get(app.sport)!;
      stat.total += 1;
      stat.byLevel[app.schoolLevel] = (stat.byLevel[app.schoolLevel] ?? 0) + 1;
      if (app.docConfirmed) stat.confirmed += 1;
      stat.schools.push({
        schoolName: app.schoolName,
        schoolLevel: app.schoolLevel,
        teamCount: app.teamCount,
        confirmed: app.docConfirmed,
      });
    }

    const sports = Array.from(sportMap.values());
    const totalSchools = new Set(applications.map((a) => `${a.schoolName}_${a.schoolLevel}`)).size;

    const data: PublicStats = {
      totalSchools,
      sports,
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json({ ok: true, data });
  } catch {
    // Sheets 미연결(로컬 개발) 등 오류 시 빈 데이터 반환
    return NextResponse.json({
      ok: true,
      data: { totalSchools: 0, sports: [], updatedAt: new Date().toISOString() },
    });
  }
}
