/**
 * E-3: 링크전 (그룹 + 녹아웃) 알고리즘
 * Sprint 2에서 구현 완성 예정. 현재는 인터페이스/시그니처 스캐폴딩.
 */
import type { LinkData, LinkGroup } from "@/types";
import { generateLeague } from "./league";

/**
 * 링크전 대진표 생성
 * @param teams 전체 참가 팀 목록
 * @param groupCount 조 수
 * @returns LinkData (knockout은 조별 리그 완료 후 생성)
 */
export function generateLink(teams: string[], groupCount: number): LinkData {
  if (groupCount < 2) throw new Error("최소 2개 조가 필요합니다.");
  if (teams.length < groupCount * 2) {
    throw new Error("각 조에 최소 2팀이 필요합니다.");
  }

  // 균등 배분: 순서대로 조에 배정
  const groups: LinkGroup[] = Array.from({ length: groupCount }, (_, i) => ({
    groupName: String.fromCharCode(65 + i) + "조",
    teams: [],
    schedule: [],
    standings: [],
  }));

  teams.forEach((team, idx) => {
    groups[idx % groupCount].teams.push(team);
  });

  // 각 조 리그 스케줄 생성
  groups.forEach((group) => {
    const leagueData = generateLeague(group.teams);
    group.schedule = leagueData.schedule;
    group.standings = leagueData.standings;
  });

  return { type: "link", groups, knockout: null };
}
