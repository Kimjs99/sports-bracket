/**
 * E-3: 토너먼트 (싱글 엘리미네이션) 알고리즘
 */
import type { TournamentData, TournamentMatch, Match } from "@/types";
import { generateMatchId, nextPow2 } from "./utils";

export function generateTournament(teams: string[]): TournamentData {
  if (teams.length < 2) throw new Error("최소 2팀이 필요합니다.");
  if (teams.length > 32) throw new Error("최대 32팀까지 지원합니다.");

  const size = nextPow2(teams.length);
  const byes = size - teams.length;
  const seeded: (string | null)[] = [...teams, ...Array(byes).fill(null)];

  const firstRoundMatches: TournamentMatch[] = [];
  for (let i = 0; i < seeded.length; i += 2) {
    const teamA = seeded[i];
    const teamB = seeded[i + 1];
    const isBye = teamA === null || teamB === null;
    firstRoundMatches.push({
      matchId: generateMatchId("T"),
      teamA,
      teamB,
      status: isBye ? "bye" : "pending",
    });
  }

  const totalRounds = Math.log2(size);
  const rounds = [{ round: 1, matches: firstRoundMatches }];
  let prevCount = firstRoundMatches.length;

  for (let r = 2; r <= totalRounds; r++) {
    prevCount = prevCount / 2;
    const matches: TournamentMatch[] = Array.from({ length: prevCount }, () => ({
      matchId: generateMatchId("T"),
      teamA: null,
      teamB: null,
      status: "pending" as const,
    }));
    rounds.push({ round: r, matches });
  }

  return { type: "tournament", teams, rounds };
}

/**
 * 경기 결과 입력 후 다음 라운드 슬롯 자동 업데이트
 * - 승자가 다음 라운드 해당 슬롯(teamA 또는 teamB)으로 진출
 * - 같은 라운드의 모든 경기가 완료되면 다음 라운드 상태를 in_progress로 변경
 */
export function updateTournamentResult(
  data: TournamentData,
  result: Pick<Match, "matchId" | "winner">
): TournamentData {
  const rounds = data.rounds.map((r) => ({
    ...r,
    matches: r.matches.map((m) => ({ ...m })),
  }));

  // 결과를 입력할 경기 위치 탐색
  let foundRoundIdx = -1;
  let foundMatchIdx = -1;

  for (let ri = 0; ri < rounds.length; ri++) {
    const mi = rounds[ri].matches.findIndex((m) => m.matchId === result.matchId);
    if (mi >= 0) {
      foundRoundIdx = ri;
      foundMatchIdx = mi;
      break;
    }
  }
  if (foundRoundIdx < 0) return data;

  // 현재 라운드 경기 완료 표시
  rounds[foundRoundIdx].matches[foundMatchIdx].status = "completed";

  const winner = result.winner;
  if (!winner) return { ...data, rounds };

  // 다음 라운드 슬롯에 승자 배정
  const nextRoundIdx = foundRoundIdx + 1;
  if (nextRoundIdx < rounds.length) {
    // 현재 경기의 라운드 내 인덱스 기준으로 다음 라운드 슬롯 결정
    const slotInNext = Math.floor(foundMatchIdx / 2);
    const isTeamA = foundMatchIdx % 2 === 0;
    const nextMatch = rounds[nextRoundIdx].matches[slotInNext];

    if (isTeamA) {
      nextMatch.teamA = winner;
    } else {
      nextMatch.teamB = winner;
    }

    // 두 슬롯 모두 채워졌으면 경기 상태를 pending → in_progress
    if (nextMatch.teamA && nextMatch.teamB) {
      nextMatch.status = "pending";
    }
  }

  return { ...data, rounds };
}
