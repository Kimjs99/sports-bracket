/**
 * GET  /api/brackets?sport=축구&level=중학교 — 대진표 목록 (ALL)
 * POST /api/brackets                         — 대진표 생성 (MANAGER)
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getBrackets, appendBracket, appendMatches } from "@/lib/google/sheets";
import { generateTournament } from "@/lib/bracket/tournament";
import { generateLeague } from "@/lib/bracket/league";
import { generateLink } from "@/lib/bracket/link";
// ReturnType 참조용 — 실제 함수는 위에서 import됨
import type { ApiResponse, Bracket, BracketType, SchoolLevel, Match } from "@/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sport = searchParams.get("sport") ?? undefined;
  const level = (searchParams.get("level") ?? undefined) as SchoolLevel | undefined;

  if (!sport) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "sport 파라미터가 필요합니다." },
      { status: 400 }
    );
  }

  try {
    const brackets = await getBrackets(sport, level);
    return NextResponse.json<ApiResponse<Bracket[]>>({ ok: true, data: brackets });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "MANAGER" && session.user.role !== "ADMIN")) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  const body = await request.json() as {
    sport: string;
    schoolLevel: SchoolLevel;
    bracketType: BracketType;
    teams: string[];
    groupCount?: number;
    eventDate?: string;
    eventTime?: string;
    venue?: string;
  };

  const { sport, schoolLevel, bracketType, teams, groupCount, eventDate, eventTime, venue } = body;
  if (!sport || !schoolLevel || !bracketType || !teams?.length) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "sport, schoolLevel, bracketType, teams 필드가 필요합니다." },
      { status: 400 }
    );
  }

  let bracketData;
  try {
    if (bracketType === "tournament") {
      bracketData = generateTournament(teams);
    } else if (bracketType === "league") {
      bracketData = generateLeague(teams);
    } else {
      bracketData = generateLink(teams, groupCount ?? 2);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "대진표 생성에 실패했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 400 });
  }

  const bracketId = await appendBracket({
    sport,
    schoolLevel,
    bracketType,
    bracketData,
    eventDate: eventDate ?? null,
    eventTime: eventTime ?? null,
    venue: venue ?? null,
  });

  // 경기결과 시트에 초기 매치 레코드 삽입 (전 종류)
  const matches: Match[] = [];

  if (bracketType === "tournament") {
    const td = bracketData as ReturnType<typeof generateTournament>;
    for (const round of td.rounds) {
      for (const m of round.matches) {
        matches.push({
          matchId: m.matchId,
          bracketId,
          round: round.round,
          teamA: m.teamA ?? "",
          teamB: m.teamB ?? "",
          scoreA: null,
          scoreB: null,
          winner: null,
          status: m.status,
          recordedAt: null,
        });
      }
    }
  }

  if (bracketType === "league") {
    const ld = bracketData as ReturnType<typeof generateLeague>;
    for (let r = 0; r < ld.schedule.length; r++) {
      for (const m of ld.schedule[r]) {
        matches.push({
          matchId: m.matchId,
          bracketId,
          round: r + 1,
          teamA: m.teamA,
          teamB: m.teamB,
          scoreA: null,
          scoreB: null,
          winner: null,
          status: "pending",
          recordedAt: null,
        });
      }
    }
  }

  if (bracketType === "link") {
    const lk = bracketData as ReturnType<typeof generateLink>;
    for (const group of lk.groups) {
      for (let r = 0; r < group.schedule.length; r++) {
        for (const m of group.schedule[r]) {
          matches.push({
            matchId: m.matchId,
            bracketId,
            round: r + 1,
            teamA: m.teamA,
            teamB: m.teamB,
            scoreA: null,
            scoreB: null,
            winner: null,
            status: "pending",
            recordedAt: null,
          });
        }
      }
    }
  }

  if (matches.length) await appendMatches(matches);

  return NextResponse.json<ApiResponse<{ bracketId: string }>>(
    { ok: true, data: { bracketId } },
    { status: 201 }
  );
}
