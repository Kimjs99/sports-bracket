/**
 * GET /api/sports — 종목 목록 조회 (ALL)
 * 환경 변수 SPORTS_LIST(콤마 구분) 또는 기본값 사용
 */
import { NextResponse } from "next/server";
import type { ApiResponse, Sport } from "@/types";

const DEFAULT_SPORTS = ["축구", "배구", "농구", "배드민턴", "탁구"];

export async function GET() {
  const sportNames = process.env.SPORTS_LIST
    ? process.env.SPORTS_LIST.split(",").map((s) => s.trim()).filter(Boolean)
    : DEFAULT_SPORTS;

  const sports: Sport[] = sportNames.map((name, i) => ({
    id: `sport_${i + 1}`,
    name,
  }));

  return NextResponse.json<ApiResponse<Sport[]>>({ ok: true, data: sports });
}
