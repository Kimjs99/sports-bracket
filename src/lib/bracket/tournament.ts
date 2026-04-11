/**
 * E-3: 토너먼트 (싱글 엘리미네이션) 알고리즘
 *
 * 팀 수가 2의 거듭제곱이 아닌 경우 예선 라운드(round=0)를 생성합니다.
 *   - 상위 시드(byeTeams)는 본선 1라운드로 직행
 *   - 하위 시드(extraTeams×2명)는 예선에서 대결 → 승자가 본선 진출
 *
 * 예시: 5팀
 *   예선: teams[3] vs teams[4]  → 승자(PW0)
 *   본선 1R: teams[0] vs teams[1] / teams[2] vs PW0
 *   본선 결승: 1R 승자 vs 1R 승자
 */
import type { TournamentData, TournamentRound, TournamentMatch, Match } from "@/types";
import { generateMatchId, nextPow2 } from "./utils";

export function generateTournament(teams: string[]): TournamentData {
  if (teams.length < 2) throw new Error("최소 2팀이 필요합니다.");
  if (teams.length > 32) throw new Error("최대 32팀까지 지원합니다.");

  const n = teams.length;
  const p2 = nextPow2(n);

  // 팀 수가 정확히 2의 거듭제곱 → 예선 불필요
  if (p2 === n) {
    return buildMainBracket(teams, n);
  }

  // 예선 라운드 필요
  const prevP2 = p2 / 2;              // 본선 슬롯 수
  const extraTeams = n - prevP2;      // 예선 경기 수 (예선 팀의 절반)
  const byeTeams = prevP2 - extraTeams; // 본선 직행 팀 수

  const directTeams = teams.slice(0, byeTeams);
  const prelimTeams = teams.slice(byeTeams); // 2*extraTeams 명

  // 예선 경기 생성 (round=0)
  const prelimMatches: TournamentMatch[] = [];
  for (let i = 0; i < prelimTeams.length; i += 2) {
    prelimMatches.push({
      matchId: generateMatchId("T"),
      teamA: prelimTeams[i],
      teamB: prelimTeams[i + 1],
      status: "pending",
    });
  }
  const prelimRound: TournamentRound = { round: 0, matches: prelimMatches };

  // 본선 1라운드: 직행팀 먼저, 예선 승자 슬롯은 null(TBD)
  const round1Slots: (string | null)[] = [
    ...directTeams,
    ...Array<null>(extraTeams).fill(null),
  ];
  const round1Matches: TournamentMatch[] = [];
  for (let i = 0; i < round1Slots.length; i += 2) {
    round1Matches.push({
      matchId: generateMatchId("T"),
      teamA: round1Slots[i],
      teamB: round1Slots[i + 1],
      status: "pending",
    });
  }

  const totalMainRounds = Math.log2(prevP2);
  const mainRounds: TournamentRound[] = [{ round: 1, matches: round1Matches }];
  let prevCount = round1Matches.length;
  for (let r = 2; r <= totalMainRounds; r++) {
    prevCount = Math.floor(prevCount / 2);
    mainRounds.push({
      round: r,
      matches: Array.from({ length: prevCount }, () => ({
        matchId: generateMatchId("T"),
        teamA: null,
        teamB: null,
        status: "pending" as const,
      })),
    });
  }

  return { type: "tournament", teams, rounds: [prelimRound, ...mainRounds] };
}

/** 팀 수가 2의 거듭제곱인 경우 — BYE 없이 순수 토너먼트 */
function buildMainBracket(teams: string[], size: number): TournamentData {
  const round1Matches: TournamentMatch[] = [];
  for (let i = 0; i < teams.length; i += 2) {
    round1Matches.push({
      matchId: generateMatchId("T"),
      teamA: teams[i],
      teamB: teams[i + 1],
      status: "pending",
    });
  }

  const totalRounds = Math.log2(size);
  const rounds: TournamentRound[] = [{ round: 1, matches: round1Matches }];
  let prevCount = round1Matches.length;
  for (let r = 2; r <= totalRounds; r++) {
    prevCount = Math.floor(prevCount / 2);
    rounds.push({
      round: r,
      matches: Array.from({ length: prevCount }, () => ({
        matchId: generateMatchId("T"),
        teamA: null,
        teamB: null,
        status: "pending" as const,
      })),
    });
  }

  return { type: "tournament", teams, rounds };
}

/**
 * 경기 결과 입력 후 다음 라운드 슬롯 자동 업데이트
 *
 * 예선(round=0) 승자 → 본선 1라운드의 올바른 슬롯으로 진출
 * 본선 각 라운드 승자 → 다음 라운드 Math.floor(matchIdx/2) 슬롯으로 진출
 */
export function updateTournamentResult(
  data: TournamentData,
  result: Pick<Match, "matchId" | "winner">
): TournamentData {
  const rounds = data.rounds.map((r) => ({
    ...r,
    matches: r.matches.map((m) => ({ ...m })),
  }));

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

  rounds[foundRoundIdx].matches[foundMatchIdx].status = "completed";

  const winner = result.winner;
  if (!winner) return { ...data, rounds };

  const hasPrelim = rounds[0].round === 0;

  if (hasPrelim && foundRoundIdx === 0) {
    // 예선 승자 → 본선 1라운드 슬롯 배정
    // byeTeams = prevP2 - extraTeams = (round1 matches * 2) - prelimMatchCount
    const prelimMatchCount = rounds[0].matches.length;
    const round1MatchCount = rounds[1].matches.length;
    const byeTeams = round1MatchCount * 2 - prelimMatchCount;

    const slotIdx = byeTeams + foundMatchIdx;
    const nextMatchIdx = Math.floor(slotIdx / 2);
    const isTeamA = slotIdx % 2 === 0;

    const nextMatch = rounds[1].matches[nextMatchIdx];
    if (isTeamA) nextMatch.teamA = winner;
    else nextMatch.teamB = winner;

    if (nextMatch.teamA && nextMatch.teamB) nextMatch.status = "pending";
    return { ...data, rounds };
  }

  // 본선 라운드: 승자가 다음 라운드 Math.floor(matchIdx/2) 슬롯으로 진출
  const nextRoundIdx = foundRoundIdx + 1;
  if (nextRoundIdx < rounds.length) {
    const slotInNext = Math.floor(foundMatchIdx / 2);
    const isTeamA = foundMatchIdx % 2 === 0;
    const nextMatch = rounds[nextRoundIdx].matches[slotInNext];

    if (isTeamA) nextMatch.teamA = winner;
    else nextMatch.teamB = winner;

    if (nextMatch.teamA && nextMatch.teamB) nextMatch.status = "pending";
  }

  return { ...data, rounds };
}
