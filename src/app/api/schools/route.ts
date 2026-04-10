/**
 * GET /api/schools?level=중학교 — 학교 목록 조회 (ALL)
 */
import { NextResponse } from "next/server";
import { getApplications } from "@/lib/google/sheets";
import type { ApiResponse, School, SchoolLevel } from "@/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const level = searchParams.get("level") as SchoolLevel | null;

  let apps;
  try {
    apps = await getApplications();
  } catch {
    return NextResponse.json<ApiResponse<School[]>>({ ok: true, data: [] });
  }
  const seen = new Set<string>();
  const schools: School[] = [];

  for (const app of apps) {
    if (level && app.schoolLevel !== level) continue;
    const key = `${app.schoolName}_${app.schoolLevel}`;
    if (!seen.has(key)) {
      seen.add(key);
      schools.push({ name: app.schoolName, level: app.schoolLevel });
    }
  }

  return NextResponse.json<ApiResponse<School[]>>({ ok: true, data: schools });
}
