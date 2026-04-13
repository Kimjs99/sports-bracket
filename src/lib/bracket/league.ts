/**
 * E-3: 리그전 (풀 라운드 로빈) 알고리즘
 */
import type { LeagueData, LeagueMatch, Standing, Match } from "@/types";
import { generateMatchId } from "./utils";

export function generateLeague(teams: string[]): LeagueData {
  if (teams.length < 2) throw new Error("최소 2팀이 필요합니다.");

  const list = teams.length % 2 === 0 ? [...teams] : [...teams, "BYE"];
  const n = list.length;
  const rounds: LeagueMatch[][] = [];

  for (let r = 0; r < n - 1; r++) {
    const roundMatches: LeagueMatch[] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a !== "BYE" && b !== "BYE") {
        roundMatches.push({
          matchId: generateMatchId("L"),
          teamA: a,
          teamB: b,
          status: "pending",
        });
      }
    }
    rounds.push(roundMatches);
    // 로테이션: 첫 번째 팀 고정, 나머지 시계방향
    list.splice(1, 0, list.pop()!);
  }

  const standings: Standing[] = teams.map((team) => ({
    team,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
  }));

  return { type: "league", teams, schedule: rounds, standings };
}

/**
 * 경기 결과 목록을 받아 순위표 재계산
 * 정렬: 승점 → 득실차 → 득점 → 상대전적 순
 */
export function computeStandings(teams: string[], matches: Match[]): Standing[] {
  const map = new Map<string, Standing>(
    teams.map((t) => [
      t,
      { team: t, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    ])
  );

  for (const m of matches) {
    if (m.status !== "completed" || m.scoreA === null || m.scoreB === null) continue;
    const a = map.get(m.teamA);
    const b = map.get(m.teamB);
    if (!a || !b) continue;

    a.played++;
    b.played++;
    a.goalsFor += m.scoreA;
    a.goalsAgainst += m.scoreB;
    b.goalsFor += m.scoreB;
    b.goalsAgainst += m.scoreA;

    if (m.scoreA > m.scoreB) {
      a.won++;
      a.points += 3;
      b.lost++;
    } else if (m.scoreA < m.scoreB) {
      b.won++;
      b.points += 3;
      a.lost++;
    } else {
      a.drawn++;
      b.drawn++;
      a.points++;
      b.points++;
    }
  }

  const standings = Array.from(map.values());

  // 상대전적 계산 (동점 팀 간 승점)
  const headToHead = (teamA: string, teamB: string): number => {
    const relevant = matches.filter(
      (m) =>
        m.status === "completed" &&
        ((m.teamA === teamA && m.teamB === teamB) ||
          (m.teamA === teamB && m.teamB === teamA))
    );
    let pts = 0;
    for (const m of relevant) {
      if (m.scoreA === null || m.scoreB === null) continue;
      if (m.teamA === teamA) {
        pts += m.scoreA > m.scoreB ? 3 : m.scoreA === m.scoreB ? 1 : 0;
      } else {
        pts += m.scoreB > m.scoreA ? 3 : m.scoreB === m.scoreA ? 1 : 0;
      }
    }
    return pts;
  };

  return standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.goalsFor - a.goalsAgainst;
    const gdB = b.goalsFor - b.goalsAgainst;
    if (gdB !== gdA) return gdB - gdA;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    // 상대전적
    return headToHead(b.team, a.team) - headToHead(a.team, b.team);
  });
}
