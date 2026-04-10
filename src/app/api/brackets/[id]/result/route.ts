/**
 * PATCH /api/brackets/[id]/result — 경기 결과 입력 (MANAGER)
 * 1. [경기결과] 시트 업데이트
 * 2. 토너먼트: 다음 라운드 슬롯 자동 업데이트
 * 3. 리그/링크전: 순위 재계산
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  getBracketById,
  getMatchesByBracket,
  updateMatchResult,
} from "@/lib/google/sheets";
import { updateTournamentResult, computeStandings } from "@/lib/bracket";
import type { ApiResponse, TournamentData, LeagueData, LinkData } from "@/types";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  const body = await request.json() as {
    matchId: string;
    scoreA: number;
    scoreB: number;
  };
  const { matchId, scoreA, scoreB } = body;
  if (!matchId || scoreA === undefined || scoreB === undefined) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "matchId, scoreA, scoreB 필드가 필요합니다." },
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

  // 승자 결정 (동점 처리: 관리자가 별도 입력 — 현재는 scoreA 기준)
  const winner = scoreA > scoreB
    ? findTeamInBracket(bracket.bracketData, matchId, "A")
    : scoreB > scoreA
    ? findTeamInBracket(bracket.bracketData, matchId, "B")
    : "";

  await updateMatchResult(matchId, scoreA, scoreB, winner);

  // 브래킷 데이터 업데이트
  if (bracket.bracketType === "tournament") {
    const updated = updateTournamentResult(bracket.bracketData as TournamentData, {
      matchId,
      winner,
    });
    bracket.bracketData = updated;
  }

  // 리그 순위 재계산
  if (bracket.bracketType === "league" || bracket.bracketType === "link") {
    const allMatches = await getMatchesByBracket(params.id);
    const data = bracket.bracketData as LeagueData | LinkData;

    if (data.type === "league") {
      data.standings = computeStandings(data.teams, allMatches);
    } else if (data.type === "link") {
      for (const group of data.groups) {
        const groupMatchIds = new Set(
          group.schedule.flat().map((m) => m.matchId)
        );
        const groupMatches = allMatches.filter((m) => groupMatchIds.has(m.matchId));
        group.standings = computeStandings(group.teams, groupMatches);
      }
    }
  }

  return NextResponse.json<ApiResponse<{ ok: true }>>({ ok: true, data: { ok: true } });
}

/** 대진 구조에서 matchId로 특정 팀(A/B)을 찾아 반환 */
function findTeamInBracket(
  data: TournamentData | LeagueData | LinkData,
  matchId: string,
  side: "A" | "B"
): string {
  if (data.type === "tournament") {
    for (const round of data.rounds) {
      const m = round.matches.find((x) => x.matchId === matchId);
      if (m) return side === "A" ? (m.teamA ?? "") : (m.teamB ?? "");
    }
  }
  if (data.type === "league") {
    for (const round of data.schedule) {
      const m = round.find((x) => x.matchId === matchId);
      if (m) return side === "A" ? m.teamA : m.teamB;
    }
  }
  if (data.type === "link") {
    for (const group of data.groups) {
      for (const round of group.schedule) {
        const m = round.find((x) => x.matchId === matchId);
        if (m) return side === "A" ? m.teamA : m.teamB;
      }
    }
  }
  return "";
}
