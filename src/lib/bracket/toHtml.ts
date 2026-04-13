/**
 * 대진표 데이터를 Puppeteer 캡처용 독립 HTML로 변환
 * - 외부 의존 없이 인라인 CSS로 렌더링
 * - id="bracket-container" 엘리먼트를 캡처 대상으로 사용
 */
import type { BracketData, TournamentData, LeagueData, LinkData } from "@/types";

export function bracketToHtml(data: BracketData, title: string): string {
  let body = "";

  if (data.type === "tournament") body = tournamentHtml(data);
  else if (data.type === "league") body = leagueHtml(data);
  else body = linkHtml(data);

  return /* html */ `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif; background: #fff; padding: 24px; }
  h1 { font-size: 16px; font-weight: 700; color: #111827; margin-bottom: 20px; }
  /* 토너먼트 */
  .rounds { display: flex; gap: 48px; align-items: flex-start; }
  .round { display: flex; flex-direction: column; gap: 16px; }
  .round-title { font-size: 11px; font-weight: 600; color: #6b7280; text-align: center; margin-bottom: 8px; }
  .match { border: 1px solid #d1d5db; border-radius: 6px; width: 140px; overflow: hidden; }
  .match-team { padding: 6px 10px; font-size: 11px; color: #111827; border-bottom: 1px solid #e5e7eb; }
  .match-team:last-child { border-bottom: none; }
  .match-team.bye { color: #9ca3af; }
  .match.done { border-color: #3b82f6; }
  /* 리그 */
  table { border-collapse: collapse; width: 100%; font-size: 12px; }
  th { background: #f9fafb; padding: 6px 10px; font-weight: 600; color: #6b7280; text-align: center; border-bottom: 1px solid #e5e7eb; }
  td { padding: 6px 10px; text-align: center; border-bottom: 1px solid #f3f4f6; color: #374151; }
  td:first-child { text-align: left; font-weight: 500; }
  tr:first-child td { background: #eff6ff; }
  .points { font-weight: 700; color: #1d4ed8; }
  /* 링크전 */
  .groups { display: flex; gap: 24px; flex-wrap: wrap; }
  .group { flex: 1; min-width: 260px; }
  .group-title { font-size: 13px; font-weight: 600; color: #374151; margin-bottom: 8px; }
</style>
</head>
<body>
<div id="bracket-container" style="display:inline-block; min-width:400px;">
  <h1>${escHtml(title)}</h1>
  ${body}
</div>
</body>
</html>`;
}

function escHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function tournamentHtml(data: TournamentData): string {
  const roundsHtml = data.rounds.map((round) => {
    const total = data.rounds.length;
    const label = round.round === total ? "결승" : `${round.round}라운드`;
    const matchesHtml = round.matches
      .map((m) => {
        const isBye = m.status === "bye";
        const isDone = m.status === "completed";
        return `<div class="match${isDone ? " done" : ""}">
  <div class="match-team${isBye ? " bye" : ""}">${escHtml(isBye ? "부전승" : (m.teamA ?? "TBD"))}</div>
  <div class="match-team">${escHtml(isBye ? "" : (m.teamB ?? "TBD"))}</div>
</div>`;
      })
      .join("\n");
    return `<div class="round"><div class="round-title">${label}</div>${matchesHtml}</div>`;
  });
  return `<div class="rounds">${roundsHtml.join("\n")}</div>`;
}

function leagueHtml(data: LeagueData): string {
  const rows = data.standings
    .map(
      (s, i) => `<tr>
  <td>${i + 1}</td>
  <td>${escHtml(s.team)}</td>
  <td>${s.played}</td>
  <td>${s.won}</td>
  <td>${s.drawn}</td>
  <td>${s.lost}</td>
  <td>${s.goalsFor}</td>
  <td>${s.goalsAgainst}</td>
  <td>${s.goalsFor - s.goalsAgainst}</td>
  <td class="points">${s.points}</td>
</tr>`
    )
    .join("\n");
  return `<table>
<tr><th>#</th><th>팀</th><th>경기</th><th>승</th><th>무</th><th>패</th><th>득점</th><th>실점</th><th>득실</th><th>승점</th></tr>
${rows}
</table>`;
}

function linkHtml(data: LinkData): string {
  const groupsHtml = data.groups
    .map(
      (g) => `<div class="group">
  <div class="group-title">${escHtml(g.groupName)}</div>
  ${leagueHtml({ type: "league", teams: g.teams, schedule: g.schedule, standings: g.standings })}
</div>`
    )
    .join("\n");

  const knockoutHtml = data.knockout
    ? `<div style="margin-top:24px"><div class="group-title">녹아웃 토너먼트</div>${tournamentHtml(data.knockout)}</div>`
    : `<div style="margin-top:16px;font-size:12px;color:#9ca3af;">조별 리그 완료 후 토너먼트 대진이 생성됩니다.</div>`;

  return `<div class="groups">${groupsHtml}</div>${knockoutHtml}`;
}
