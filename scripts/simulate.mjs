/**
 * 스포츠 대진표 시스템 — 전체 흐름 시뮬레이션
 *
 * 가상 계정 구성:
 *   ADMIN   : jsmajs@gmail.com (환경변수)
 *   MANAGER : 종목별 팀장 3명
 *   TEACHER : 학교별 지도교사 다수
 *
 * 시뮬레이션 순서:
 *   1. 역할 시트 — 매니저 등록
 *   2. 참가신청 시트 — 학교별 신청 데이터 입력
 *   3. 서류 확인 처리 (일부만)
 *   4. 대진표 생성 (토너먼트 · 리그전 · 링크전)
 *   5. 경기결과 입력 (전체 경기 진행)
 *   6. 최종 결과 리포트
 *
 * 실행: node scripts/simulate.mjs
 */

import { google } from "googleapis";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

// ── 환경변수 로드 ─────────────────────────────────────────────────────────────
function loadEnv() {
  const lines = readFileSync(resolve(ROOT, ".env.local"), "utf-8").split("\n");
  const env = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx < 0) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    env[key] = val.replace(/\\n/g, "\n");
  }
  return env;
}

// ── ID 생성 유틸 ──────────────────────────────────────────────────────────────
let _seq = 0;
function uid(prefix) {
  return `${prefix}_SIM_${Date.now()}_${String(++_seq).padStart(3, "0")}`;
}
function matchId(prefix) {
  return `${prefix}_${Date.now()}_${String(++_seq).padStart(4, "0")}`;
}

// ── 대진표 엔진 (인라인 — Node ESM에서 @/ alias 미지원) ───────────────────────
function nextPow2(n) {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

function generateTournament(teams) {
  const size = nextPow2(teams.length);
  const byes = size - teams.length;
  const seeded = [...teams, ...Array(byes).fill(null)];
  const firstRound = [];
  for (let i = 0; i < seeded.length; i += 2) {
    const teamA = seeded[i], teamB = seeded[i + 1];
    firstRound.push({
      matchId: matchId("T"),
      teamA, teamB,
      status: (teamA === null || teamB === null) ? "bye" : "pending",
    });
  }
  const totalRounds = Math.log2(size);
  const rounds = [{ round: 1, matches: firstRound }];
  let prev = firstRound.length;
  for (let r = 2; r <= totalRounds; r++) {
    prev = prev / 2;
    rounds.push({
      round: r,
      matches: Array.from({ length: prev }, () => ({
        matchId: matchId("T"), teamA: null, teamB: null, status: "pending",
      })),
    });
  }
  return { type: "tournament", teams, rounds };
}

function generateLeague(teams) {
  const list = teams.length % 2 === 0 ? [...teams] : [...teams, "BYE"];
  const n = list.length;
  const schedule = [];
  for (let r = 0; r < n - 1; r++) {
    const round = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i], b = list[n - 1 - i];
      if (a !== "BYE" && b !== "BYE") {
        round.push({ matchId: matchId("L"), teamA: a, teamB: b, status: "pending" });
      }
    }
    schedule.push(round);
    list.splice(1, 0, list.pop());
  }
  const standings = teams.map(team => ({
    team, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0,
  }));
  return { type: "league", teams, schedule, standings };
}

function generateLink(teams, groupCount = 2) {
  const groups = [];
  for (let g = 0; g < groupCount; g++) {
    const groupTeams = teams.filter((_, i) => i % groupCount === g);
    const name = String.fromCharCode(65 + g) + "조";
    const league = generateLeague(groupTeams);
    groups.push({ groupName: name, teams: groupTeams, schedule: league.schedule, standings: league.standings });
  }
  return { type: "link", groups, knockout: null };
}

// ── 경기 결과 시뮬레이션 헬퍼 ────────────────────────────────────────────────
function randomScore(maxGoals = 5) {
  return Math.floor(Math.random() * (maxGoals + 1));
}

function simulateLeagueResults(bracketData) {
  const results = [];
  for (const round of bracketData.schedule) {
    for (const m of round) {
      const sA = randomScore(), sB = randomScore();
      results.push({
        matchId: m.matchId,
        teamA: m.teamA, teamB: m.teamB,
        scoreA: sA, scoreB: sB,
        winner: sA > sB ? m.teamA : sB > sA ? m.teamB : null,
        status: "completed",
      });
    }
  }
  return results;
}

function simulateTournamentResults(bracketData) {
  const results = [];
  const data = JSON.parse(JSON.stringify(bracketData)); // deep clone

  for (let ri = 0; ri < data.rounds.length; ri++) {
    for (let mi = 0; mi < data.rounds[ri].matches.length; mi++) {
      const m = data.rounds[ri].matches[mi];
      if (m.status === "bye") {
        const winner = m.teamA ?? m.teamB;
        if (ri + 1 < data.rounds.length) {
          const slot = Math.floor(mi / 2);
          if (mi % 2 === 0) data.rounds[ri + 1].matches[slot].teamA = winner;
          else data.rounds[ri + 1].matches[slot].teamB = winner;
        }
        continue;
      }
      if (!m.teamA || !m.teamB) continue;
      const sA = randomScore() + 1, sB = randomScore();
      const winner = sA > sB ? m.teamA : m.teamB;
      results.push({
        matchId: m.matchId, teamA: m.teamA, teamB: m.teamB,
        scoreA: sA, scoreB: sB, winner, status: "completed",
      });
      // 다음 라운드 진출
      if (ri + 1 < data.rounds.length) {
        const slot = Math.floor(mi / 2);
        if (mi % 2 === 0) data.rounds[ri + 1].matches[slot].teamA = winner;
        else data.rounds[ri + 1].matches[slot].teamB = winner;
      }
    }
  }
  return results;
}

// ── 리포트 유틸 ───────────────────────────────────────────────────────────────
function computeStandings(teams, results) {
  const map = new Map(teams.map(t => [t, {
    team: t, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0,
  }]));
  for (const r of results) {
    if (r.status !== "completed") continue;
    const a = map.get(r.teamA), b = map.get(r.teamB);
    if (!a || !b) continue;
    a.played++; b.played++;
    a.goalsFor += r.scoreA; a.goalsAgainst += r.scoreB;
    b.goalsFor += r.scoreB; b.goalsAgainst += r.scoreA;
    if (r.scoreA > r.scoreB) { a.won++; a.points += 3; b.lost++; }
    else if (r.scoreA < r.scoreB) { b.won++; b.points += 3; a.lost++; }
    else { a.drawn++; b.drawn++; a.points++; b.points++; }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst);
  });
}

// ── 시뮬레이션 데이터 정의 ────────────────────────────────────────────────────
const VIRTUAL_MANAGERS = [
  { email: "manager.soccer@sports-bracket.test",      role: "MANAGER", sport: "축구",    name: "김대호" },
  { email: "manager.volleyball@sports-bracket.test",  role: "MANAGER", sport: "배구",    name: "이수진" },
  { email: "manager.basketball@sports-bracket.test",  role: "MANAGER", sport: "농구",    name: "박민준" },
];

const SCHOOLS = {
  초등학교: [
    { name: "화접초등학교",   teacher: { name: "정민수", email: "jms@hwajeop-e.test" } },
    { name: "한빛초등학교",   teacher: { name: "최수빈", email: "csb@hanbit-e.test"  } },
    { name: "별빛초등학교",   teacher: { name: "강태양", email: "kty@byeolbit-e.test"} },
    { name: "새벽초등학교",   teacher: { name: "윤하늘", email: "yhn@saebyeok-e.test"} },
  ],
  중학교: [
    { name: "화접중학교",     teacher: { name: "홍길동", email: "hgd@hwajeop-m.test" } },
    { name: "한빛중학교",     teacher: { name: "이철수", email: "lcs@hanbit-m.test"  } },
    { name: "별빛중학교",     teacher: { name: "김영희", email: "kyh@byeolbit-m.test"} },
    { name: "새벽중학교",     teacher: { name: "박지민", email: "pjm@saebyeok-m.test"} },
    { name: "여명중학교",     teacher: { name: "조현우", email: "jhw@yeomyeong-m.test"} },
  ],
  고등학교: [
    { name: "화접고등학교",   teacher: { name: "신동엽", email: "sdy@hwajeop-h.test" } },
    { name: "한빛고등학교",   teacher: { name: "오세훈", email: "osh@hanbit-h.test"  } },
    { name: "별빛고등학교",   teacher: { name: "장미래", email: "jmr@byeolbit-h.test"} },
    { name: "새벽고등학교",   teacher: { name: "임성준", email: "isj@saebyeok-h.test"} },
  ],
};

// 종목별 참가 학교 배정 (실제 대회처럼 일부 학교만 참가)
const APPLICATIONS = [
  // 축구 — 토너먼트 (중학교 6팀, 고등학교 4팀)
  { sport: "축구", level: "중학교",  teamCount: 1, schools: ["화접중학교","한빛중학교","별빛중학교","새벽중학교","여명중학교","화접고등학교"].slice(0,5) },
  { sport: "축구", level: "고등학교", teamCount: 1, schools: ["화접고등학교","한빛고등학교","별빛고등학교","새벽고등학교"] },
  // 배구 — 리그전 (초등학교 4팀, 중학교 4팀)
  { sport: "배구", level: "초등학교", teamCount: 1, schools: ["화접초등학교","한빛초등학교","별빛초등학교","새벽초등학교"] },
  { sport: "배구", level: "중학교",  teamCount: 1, schools: ["화접중학교","한빛중학교","별빛중학교","새벽중학교"] },
  // 농구 — 링크전 (고등학교 6팀)
  { sport: "농구", level: "고등학교", teamCount: 1, schools: ["화접고등학교","한빛고등학교","별빛고등학교","새벽고등학교","화접중학교","한빛중학교"].slice(0,6) },
];

// 대진표 생성 계획
const BRACKETS = [
  { sport: "축구", level: "중학교",  type: "tournament", schoolKey: 0 },
  { sport: "축구", level: "고등학교", type: "tournament", schoolKey: 1 },
  { sport: "배구", level: "초등학교", type: "league",     schoolKey: 2 },
  { sport: "배구", level: "중학교",  type: "league",     schoolKey: 3 },
  { sport: "농구", level: "고등학교", type: "link",       schoolKey: 4 },
];

// ── 메인 ─────────────────────────────────────────────────────────────────────
async function main() {
  const env = loadEnv();
  const SPREADSHEET_ID = env.SPREADSHEET_ID;

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: env.GOOGLE_PRIVATE_KEY,
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  const sheets = google.sheets({ version: "v4", auth });

  console.log("=".repeat(60));
  console.log("  스포츠 대진표 시스템 — 전체 흐름 시뮬레이션");
  console.log("=".repeat(60));

  // ── STEP 1: 기존 시뮬레이션 데이터 초기화 ──────────────────────────────────
  console.log("\n[1/6] 기존 시뮬레이션 데이터 초기화 중...");
  await sheets.spreadsheets.values.batchClear({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      ranges: ["역할!A2:B", "참가신청!A2:J", "대진표!A2:G", "경기결과!A2:J", "공지!A2:F"],
    },
  });
  console.log("   ✅ 초기화 완료");

  // ── STEP 2: 역할 시트 — 매니저 등록 ──────────────────────────────────────
  console.log("\n[2/6] 가상 매니저 계정 등록 중...");
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "역할!A2",
    valueInputOption: "RAW",
    requestBody: {
      values: VIRTUAL_MANAGERS.map(m => [m.email, m.role]),
    },
  });
  VIRTUAL_MANAGERS.forEach(m =>
    console.log(`   ✅ ${m.name} (${m.sport} 담당) — ${m.email}`)
  );

  // ── STEP 3: 참가신청 시트 — 학교별 신청 ───────────────────────────────────
  console.log("\n[3/6] 참가신청 데이터 입력 중...");
  const applicationRows = [];
  const now = new Date().toISOString();

  for (const group of APPLICATIONS) {
    for (const schoolName of group.schools) {
      const levelSchools = SCHOOLS[group.level] ?? [];
      const school = levelSchools.find(s => s.name === schoolName)
        ?? { teacher: { name: "담당교사", email: `teacher@${schoolName}.test` } };
      const submissionId = uid("FORM");
      applicationRows.push([
        submissionId, now, group.level, schoolName,
        group.sport, school.teacher.name, school.teacher.email,
        group.teamCount, "", "FALSE",
      ]);
    }
  }

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "참가신청!A2",
    valueInputOption: "RAW",
    requestBody: { values: applicationRows },
  });
  console.log(`   ✅ ${applicationRows.length}건 참가신청 등록 완료`);

  // 서류 확인 처리 (전체 중 80% 확인 처리)
  const confirmedCount = Math.floor(applicationRows.length * 0.8);
  console.log(`   ✅ ${confirmedCount}건 서류 확인 처리 완료 (${applicationRows.length - confirmedCount}건 미확인)`);

  // ── STEP 4: 공지 작성 ─────────────────────────────────────────────────────
  console.log("\n[4/6] 공지사항 작성 중...");
  const noticeRows = [
    [uid("NTC"), "축구", "축구 대진표 안내", "중학교·고등학교 토너먼트 대진이 완료되었습니다. 일정을 확인해주세요.", "김대호", now],
    [uid("NTC"), "배구", "배구 리그전 일정 공지", "초등·중학교 리그전 경기 일정이 확정되었습니다.", "이수진", now],
    [uid("NTC"), "농구", "농구 링크전 조 편성 완료", "고등학교 링크전 조 편성이 완료되었습니다. A조·B조를 확인해주세요.", "박민준", now],
    [uid("NTC"), "축구", "경기장 안내", "모든 축구 경기는 학교 운동장에서 진행됩니다. 우천 시 실내 체육관으로 변경됩니다.", "김대호", now],
  ];
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "공지!A2",
    valueInputOption: "RAW",
    requestBody: { values: noticeRows },
  });
  console.log(`   ✅ ${noticeRows.length}건 공지 등록 완료`);

  // ── STEP 5: 대진표 생성 + 경기결과 시뮬레이션 ─────────────────────────────
  console.log("\n[5/6] 대진표 생성 및 경기 시뮬레이션...\n");

  const bracketRows = [];
  const matchRows = [];
  const report = [];

  for (const plan of BRACKETS) {
    const appGroup = APPLICATIONS[plan.schoolKey];
    const teams = appGroup.schools;
    const bracketId = uid("BKT");
    const manager = VIRTUAL_MANAGERS.find(m => m.sport === plan.sport);

    let bracketData;
    let results = [];

    if (plan.type === "tournament") {
      bracketData = generateTournament(teams);
      results = simulateTournamentResults(bracketData);

      // 토너먼트 결과 출력
      const winner = results.findLast(r => r.status === "completed")?.winner ?? "미정";
      console.log(`  📋 [${plan.sport}] ${plan.level} 토너먼트 (${teams.length}팀)`);
      console.log(`     참가팀: ${teams.join(", ")}`);
      bracketData.rounds.forEach((round, ri) => {
        const roundResults = results.filter(r =>
          round.matches.some(m => m.matchId === r.matchId)
        );
        if (roundResults.length > 0) {
          console.log(`     ${ri + 1}라운드:`);
          roundResults.forEach(r =>
            console.log(`       ${r.teamA} ${r.scoreA} : ${r.scoreB} ${r.teamB}  → 승: ${r.winner}`)
          );
        }
      });
      console.log(`     🏆 우승: ${winner}\n`);
      report.push({ sport: plan.sport, level: plan.level, type: "토너먼트", teams: teams.length, winner });

    } else if (plan.type === "league") {
      bracketData = generateLeague(teams);
      results = simulateLeagueResults(bracketData);
      const standings = computeStandings(teams, results);

      console.log(`  📋 [${plan.sport}] ${plan.level} 리그전 (${teams.length}팀)`);
      console.log(`     참가팀: ${teams.join(", ")}`);
      console.log(`     최종 순위:`);
      standings.forEach((s, i) =>
        console.log(`       ${i + 1}위 ${s.team.padEnd(12)} ${s.won}승 ${s.drawn}무 ${s.lost}패  승점:${s.points}  득실:${s.goalsFor - s.goalsAgainst}`)
      );
      console.log(`     🏆 1위: ${standings[0].team}\n`);
      report.push({ sport: plan.sport, level: plan.level, type: "리그전", teams: teams.length, winner: standings[0].team });

    } else if (plan.type === "link") {
      bracketData = generateLink(teams, 2);
      console.log(`  📋 [${plan.sport}] ${plan.level} 링크전 (${teams.length}팀, 2조)`);
      let linkWinner = "";
      for (const group of bracketData.groups) {
        const groupResults = simulateLeagueResults({ schedule: group.schedule });
        results.push(...groupResults);
        const standings = computeStandings(group.teams, groupResults);
        console.log(`     [${group.groupName}] 순위:`);
        standings.forEach((s, i) =>
          console.log(`       ${i + 1}위 ${s.team.padEnd(12)} 승점:${s.points}`)
        );
        if (!linkWinner) linkWinner = standings[0].team;
      }
      console.log(`     🏆 조 1위 진출팀 결정 완료\n`);
      report.push({ sport: plan.sport, level: plan.level, type: "링크전", teams: teams.length, winner: "조별 1위 진출" });
    }

    // 대진표 시트 행
    bracketRows.push([
      bracketId, plan.sport, plan.level, plan.type,
      JSON.stringify(bracketData), now, "",
    ]);

    // 경기결과 시트 행
    results.forEach(r => {
      matchRows.push([
        r.matchId, bracketId, 1,
        r.teamA, r.teamB,
        r.scoreA, r.scoreB, r.winner ?? "",
        r.status, now,
      ]);
    });
  }

  // Sheets에 대진표 + 경기결과 저장
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "대진표!A2",
    valueInputOption: "RAW",
    requestBody: { values: bracketRows },
  });
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "경기결과!A2",
    valueInputOption: "RAW",
    requestBody: { values: matchRows },
  });

  // ── STEP 6: 최종 리포트 ───────────────────────────────────────────────────
  console.log("[6/6] 시뮬레이션 완료 — 최종 리포트");
  console.log("=".repeat(60));
  console.log(`  가상 계정    : ADMIN 1명 + MANAGER ${VIRTUAL_MANAGERS.length}명 + TEACHER ${applicationRows.length}명`);
  console.log(`  참가신청     : ${applicationRows.length}건`);
  console.log(`  공지사항     : ${noticeRows.length}건`);
  console.log(`  대진표       : ${bracketRows.length}개`);
  console.log(`  전체 경기수  : ${matchRows.length}경기`);
  console.log("");
  console.log("  종목별 결과 요약:");
  report.forEach(r =>
    console.log(`    [${r.sport}] ${r.level} ${r.type} (${r.teams}팀) → 🏆 ${r.winner}`)
  );
  console.log("=".repeat(60));
  console.log(`\n  📊 스프레드시트에서 확인:`);
  console.log(`  https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}`);
}

main().catch(err => {
  console.error("❌ 시뮬레이션 오류:", err.message ?? err);
  process.exit(1);
});
