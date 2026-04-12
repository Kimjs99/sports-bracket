/**
 * PATCH /api/brackets/[id]/result — 경기 결과 입력 (MANAGER)
 * 1. [경기결과] 시트 업데이트
 * 2. bracketData 갱신 (토너먼트: 다음 라운드 슬롯 / 리그·링크: 순위 재계산)
 * 3. 갱신된 bracketData를 [대진표] 시트에 저장 → GET 시 최신 상태 반환
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  getBracketById,
  getMatchesByBracket,
  updateMatchResult,
  updateBracketData,
} from "@/lib/google/sheets";
import { updateTournamentResult, computeStandings } from "@/lib/bracket";
import type { ApiResponse, TournamentData, LeagueData, LinkData } from "@/types";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "MANAGER" && session.user.role !== "ADMIN")) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  try {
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

    // 승자 결정 (동점: 관리자가 연장전·승부차기 결과를 입력해야 하므로 winner="" 허용)
    const winner =
      scoreA > scoreB
        ? findTeam(bracket.bracketData, matchId, "A")
        : scoreB > scoreA
        ? findTeam(bracket.bracketData, matchId, "B")
        : "";

    // 1. [경기결과] 시트에 점수·승자 저장
    await updateMatchResult(matchId, scoreA, scoreB, winner);

    // 2. bracketData 갱신
    if (bracket.bracketType === "tournament") {
      bracket.bracketData = updateTournamentResult(
        bracket.bracketData as TournamentData,
        { matchId, winner }
      );
    }

    if (bracket.bracketType === "league" || bracket.bracketType === "link") {
      const allMatches = await getMatchesByBracket(params.id);
      const data = bracket.bracketData as LeagueData | LinkData;

      if (data.type === "league") {
        for (const round of data.schedule) {
          const m = round.find((x) => x.matchId === matchId);
          if (m) { m.status = "completed"; break; }
        }
        data.standings = computeStandings(data.teams, allMatches);
      }

      if (data.type === "link") {
        for (const group of data.groups) {
          for (const round of group.schedule) {
            const m = round.find((x) => x.matchId === matchId);
            if (m) { m.status = "completed"; }
          }
          const groupMatchIds = new Set(group.schedule.flat().map((m) => m.matchId));
          const groupMatches = allMatches.filter((m) => groupMatchIds.has(m.matchId));
          group.standings = computeStandings(group.teams, groupMatches);
        }
      }
    }

    // 3. 갱신된 bracketData를 [대진표] 시트에 저장
    await updateBracketData(params.id, bracket.bracketData);

    return NextResponse.json<ApiResponse<{ ok: true }>>({ ok: true, data: { ok: true } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}

/** 대진 구조에서 matchId에 해당하는 팀(A 또는 B)을 반환 */
function findTeam(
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
