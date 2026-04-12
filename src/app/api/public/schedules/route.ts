/**
 * GET /api/public/schedules — 대진 일정 목록 (인증 불필요)
 * eventDate가 설정된 모든 브래킷의 일정 정보를 반환합니다.
 */
import { NextResponse } from "next/server";
import { getBrackets } from "@/lib/google/sheets";

export interface ScheduleItem {
  bracketId: string;
  sport: string;
  schoolLevel: string;
  bracketType: string;
  eventDate: string;      // YYYY-MM-DD
  eventTime: string | null;
  venue: string | null;
}

export async function GET() {
  try {
    const brackets = await getBrackets();
    const schedules: ScheduleItem[] = brackets
      .filter((b) => !!b.eventDate)
      .map((b) => ({
        bracketId: b.bracketId,
        sport: b.sport,
        schoolLevel: b.schoolLevel,
        bracketType: b.bracketType,
        eventDate: b.eventDate!,
        eventTime: b.eventTime ?? null,
        venue: b.venue ?? null,
      }))
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate));

    return NextResponse.json({ ok: true, data: schedules });
  } catch {
    return NextResponse.json({ ok: true, data: [] });
  }
}
