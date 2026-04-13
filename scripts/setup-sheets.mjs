/**
 * Google Sheets 초기 설정 스크립트
 * 기존 스프레드시트에 시트 생성 + 헤더 + 사용안내 시트 구성
 *
 * 실행: node scripts/setup-sheets.mjs
 */

import { google } from "googleapis";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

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

// ── 데이터 시트 정의 ──────────────────────────────────────────────────────────
const SHEETS = [
  {
    title: "참가신청",
    headers: [
      "신청ID", "신청일시", "학교급", "학교명",
      "종목", "담당교사명", "담당교사이메일", "참가팀수",
      "신청서파일URL", "서류확인여부",
    ],
  },
  {
    title: "대진표",
    headers: [
      "대진표ID", "종목", "학교급", "대진방식",
      "대진데이터", "생성일시", "이미지URL",
    ],
  },
  {
    title: "경기결과",
    headers: [
      "경기ID", "대진표ID", "라운드", "A팀",
      "B팀", "A팀점수", "B팀점수", "승리팀",
      "경기상태", "기록일시",
    ],
  },
  {
    title: "공지",
    headers: ["공지ID", "종목", "제목", "내용", "작성자", "작성일시"],
  },
  {
    title: "역할",
    headers: ["이메일", "역할"],
  },
  {
    title: "역할코드",
    headers: ["role", "code", "updatedAt"],
  },
];

// ── 사용안내 시트 내용 ────────────────────────────────────────────────────────
// [행, 열(0-based)] 형식. 열: 0=A, 1=B, 2=C
const GUIDE_ROWS = [
  // ── 전체 개요 ──
  ["스포츠 대진표 관리 시스템 — 스프레드시트 사용 안내"],
  [""],
  ["이 스프레드시트는 학교 체육대회 대진표 관리 웹 애플리케이션의 유일한 데이터 저장소입니다."],
  ["앱이 자동으로 데이터를 읽고 씁니다. 직접 수정이 필요한 경우 아래 안내를 참고하세요."],
  ["마지막 업데이트: 2026-04-11"],
  [""],
  ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
  [""],

  // ── 시트 구성 ──
  ["[ 시트 구성 요약 ]"],
  ["시트명", "역할", "쓰기 주체", "직접 수정 가능 여부"],
  ["참가신청", "학교별 참가신청 접수 현황", "앱 자동 / Google Forms", "서류확인여부(J열)만 가능"],
  ["대진표", "생성된 대진표 구조 저장", "앱 자동", "직접 수정 금지"],
  ["경기결과", "경기 점수·승패 원본 기록", "앱 자동", "직접 수정 금지"],
  ["공지", "종목별 공지사항", "앱 자동", "비상시 직접 수정 가능"],
  ["역할", "MANAGER 권한 부여 이메일 목록 (레거시)", "관리자 직접 입력", "참고용"],
  ["역할코드", "역할별 접근 코드 관리", "앱 /admin/codes 페이지", "직접 수정 가능"],
  [""],
  ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
  [""],

  // ── 참가신청 ──
  ["[ 참가신청 시트 ]"],
  [""],
  ["역할"],
  ["  학교에서 Google Forms로 제출하거나 담당교사가 앱에서 직접 업로드한 참가신청 내역을 저장합니다."],
  ["  관리자는 이 시트를 통해 전체 신청 현황을 확인하고 서류를 검토합니다."],
  [""],
  ["컬럼 설명"],
  ["열", "컬럼명", "형식 / 예시", "설명"],
  ["A", "신청ID", "FORM_1712345678", "신청 고유번호. 앱이 자동 생성 (수정 금지)"],
  ["B", "신청일시", "2026-04-11T09:00:00.000Z", "ISO 8601 형식. 앱이 자동 기록 (수정 금지)"],
  ["C", "학교급", "초등학교 / 중학교 / 고등학교", "세 값 중 하나만 입력 가능"],
  ["D", "학교명", "화접중학교", "학교 전체 이름"],
  ["E", "종목", "축구", "환경변수 SPORTS_LIST에 등록된 종목명과 일치해야 함"],
  ["F", "담당교사명", "홍길동", "신청한 담당 교사 이름"],
  ["G", "담당교사이메일", "teacher@school.kr", "Google 로그인 이메일과 동일해야 본인 신청 조회 가능"],
  ["H", "참가팀수", "4", "숫자. 대진표 생성 시 팀 수 참고용"],
  ["I", "신청서파일URL", "https://drive.google.com/...", "Google Drive 공유 링크. 앱이 자동 기록"],
  ["J", "서류확인여부", "TRUE / FALSE", "관리자가 서류 확인 후 TRUE로 변경. 기본값 FALSE"],
  [""],
  ["주의사항"],
  ["  · A~I열은 앱이 자동으로 채웁니다. 직접 수정하면 앱 동작에 문제가 생길 수 있습니다."],
  ["  · J열(서류확인여부)은 앱에서 버튼으로 처리하거나 이 시트에서 직접 TRUE 입력 가능합니다."],
  ["  · 같은 학교명 + 종목 조합의 중복 신청은 앱에서 자동으로 차단됩니다."],
  [""],
  ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
  [""],

  // ── 대진표 ──
  ["[ 대진표 시트 ]"],
  [""],
  ["역할"],
  ["  대진표 생성 시 초기 구조(팀 배정, 라운드 구성)를 스냅샷으로 저장합니다."],
  ["  경기 진행 중 실시간 점수나 결과는 이 시트가 아닌 [경기결과] 시트에 기록됩니다."],
  [""],
  ["컬럼 설명"],
  ["열", "컬럼명", "형식 / 예시", "설명"],
  ["A", "대진표ID", "BKT_1712345678", "대진표 고유번호. 앱이 자동 생성 (수정 금지)"],
  ["B", "종목", "배구", "해당 대진표의 종목"],
  ["C", "학교급", "중학교", "초등학교 / 중학교 / 고등학교 중 하나"],
  ["D", "대진방식", "tournament / league / link", "토너먼트·리그전·링크전 중 하나"],
  ["E", "대진데이터", "{\"type\":\"tournament\",...}", "전체 대진 구조 JSON. 앱이 자동 생성 (절대 수정 금지)"],
  ["F", "생성일시", "2026-04-11T09:00:00.000Z", "ISO 8601 형식. 앱이 자동 기록"],
  ["G", "이미지URL", "https://drive.google.com/...", "PNG 이미지 Drive 링크. 이미지 저장 전에는 빈 값"],
  [""],
  ["대진방식 설명"],
  ["  · tournament (토너먼트) : 싱글 엘리미네이션. 지면 탈락, 이기면 다음 라운드 진출"],
  ["  · league (리그전)       : 전 팀이 서로 한 번씩 경기. 승점 합산으로 최종 순위 결정"],
  ["  · link (링크전)         : 조별 리그 후 각 조 상위 팀이 토너먼트로 최종 우승 결정"],
  [""],
  ["주의사항"],
  ["  · E열(대진데이터) JSON은 절대 수정하지 마세요. 앱이 이 데이터로 화면을 렌더링합니다."],
  ["  · 경기 결과(점수, 승패)는 이 시트가 아닌 [경기결과] 시트가 원본입니다."],
  ["  · 대진표 삭제가 필요하면 앱에서 처리하거나 관련 [경기결과] 행도 함께 삭제해야 합니다."],
  [""],
  ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
  [""],

  // ── 경기결과 ──
  ["[ 경기결과 시트 ]"],
  [""],
  ["역할"],
  ["  모든 경기의 점수·승패·상태를 기록하는 원본 데이터입니다."],
  ["  리그전 순위 계산, 토너먼트 다음 라운드 진출 처리 등 모든 집계가 이 시트를 기준으로 합니다."],
  ["  대진표 생성 시 경기 행이 자동으로 삽입되고, 결과 입력 시 해당 행이 업데이트됩니다."],
  [""],
  ["컬럼 설명"],
  ["열", "컬럼명", "형식 / 예시", "설명"],
  ["A", "경기ID", "m_BKT_001_1_0", "경기 고유번호. 대진표 생성 시 자동 생성 (수정 금지)"],
  ["B", "대진표ID", "BKT_1712345678", "[대진표] 시트의 대진표ID와 연결되는 외래키"],
  ["C", "라운드", "1", "경기 라운드 번호 (1부터 시작)"],
  ["D", "A팀", "화접중학교", "A팀 이름"],
  ["E", "B팀", "○○중학교", "B팀 이름. 부전승(bye)인 경우 BYE로 표시"],
  ["F", "A팀점수", "3", "결과 입력 전에는 빈 값"],
  ["G", "B팀점수", "1", "결과 입력 전에는 빈 값"],
  ["H", "승리팀", "화접중학교", "결과 입력 전에는 빈 값"],
  ["I", "경기상태", "pending / in_progress / completed / bye", "경기 진행 단계"],
  ["J", "기록일시", "2026-04-11T14:30:00.000Z", "결과 입력 시각. 입력 전에는 빈 값"],
  [""],
  ["경기상태 값 설명"],
  ["  · pending     : 아직 시작 전 (기본값)"],
  ["  · in_progress : 경기 진행 중"],
  ["  · completed   : 경기 종료, 결과 입력 완료"],
  ["  · bye         : 부전승 (팀 수가 홀수일 때 자동 배정)"],
  [""],
  ["주의사항"],
  ["  · 이 시트의 모든 데이터는 앱이 자동으로 관리합니다. 직접 수정하지 마세요."],
  ["  · 점수 수정이 필요하면 앱의 경기결과 입력 화면을 사용하세요."],
  ["  · 리그전 순위는 이 시트 기준으로 실시간 재계산됩니다 (승점→득실차→득점→상대전적 순)."],
  [""],
  ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
  [""],

  // ── 공지 ──
  ["[ 공지 시트 ]"],
  [""],
  ["역할"],
  ["  매니저가 작성한 종목별 공지사항을 저장합니다."],
  ["  담당교사는 앱의 해당 종목 화면에서 이 공지를 조회합니다."],
  [""],
  ["컬럼 설명"],
  ["열", "컬럼명", "형식 / 예시", "설명"],
  ["A", "공지ID", "NTC_1712345678", "공지 고유번호. 앱이 자동 생성 (수정 금지)"],
  ["B", "종목", "축구", "공지 대상 종목. 해당 종목 교사에게만 표시됨"],
  ["C", "제목", "1차 경기 일정 안내", "공지 제목"],
  ["D", "내용", "4월 15일 오전 10시...", "공지 본문. 줄바꿈 포함 가능"],
  ["E", "작성자", "홍길동", "작성한 매니저의 이름 (로그인 세션 기준)"],
  ["F", "작성일시", "2026-04-11T09:00:00.000Z", "ISO 8601 형식. 앱이 자동 기록"],
  [""],
  ["주의사항"],
  ["  · 공지 작성·수정·삭제는 앱의 공지 관리 화면을 사용하는 것을 권장합니다."],
  ["  · 비상시 이 시트에서 직접 내용을 수정해도 앱에 즉시 반영됩니다."],
  ["  · B열(종목)은 환경변수 SPORTS_LIST에 등록된 값과 정확히 일치해야 앱에서 조회됩니다."],
  ["  · 행 삭제 시 앱의 공지 목록에서도 즉시 사라집니다."],
  [""],
  ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
  [""],

  // ── 역할 ──
  ["[ 역할 시트 ]"],
  [""],
  ["역할"],
  ["  특정 사용자에게 MANAGER(매니저) 권한을 부여하는 이메일 목록입니다."],
  ["  앱 서버가 5분마다 이 시트를 읽어 로그인한 사용자의 역할을 결정합니다."],
  [""],
  ["컬럼 설명"],
  ["열", "컬럼명", "형식 / 예시", "설명"],
  ["A", "이메일", "manager@school.kr", "Google 계정 이메일 (대소문자 구분 없음)"],
  ["B", "역할", "MANAGER", "현재는 MANAGER만 사용. 반드시 대문자로 입력"],
  [""],
  ["권한 체계"],
  ["  · ADMIN   : 환경변수 ADMIN_EMAILS에 등록된 이메일. 전체 관리 권한"],
  ["  ·           /admin 경로 접근 가능 (참가신청 확인, 전체 현황 조회)"],
  ["  · MANAGER : 이 시트 B열에 MANAGER로 등록된 이메일. 대진표 관리 권한"],
  ["  ·           /manager 경로 접근 가능 (대진표 생성·수정, 경기결과 입력, 공지 작성)"],
  ["  · TEACHER : 위 두 조건 모두 해당 없는 모든 로그인 사용자. 조회 전용"],
  ["  ·           /teacher 경로 접근 가능 (대진표 조회, 이미지 다운로드, 참가신청서 업로드)"],
  [""],
  ["입력 예시"],
  ["이메일", "역할"],
  ["sports-manager@school.kr", "MANAGER"],
  ["teacher-kim@school.kr", "MANAGER"],
  [""],
  ["주의사항"],
  ["  · 역할 변경 후 해당 사용자는 재로그인해야 새 권한이 적용됩니다 (캐시 5분 TTL)."],
  ["  · ADMIN 권한은 이 시트가 아닌 서버 환경변수(ADMIN_EMAILS)로만 부여할 수 있습니다."],
  ["  · 이메일을 삭제하면 해당 사용자는 다음 로그인 시 TEACHER로 강등됩니다."],
  ["  · B열 값은 반드시 MANAGER (대문자)로 입력하세요. 오타 시 권한 부여가 되지 않습니다."],
  [""],
  ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
  [""],

  // ── 데이터 흐름 ──
  ["[ 데이터 흐름 ]"],
  [""],
  ["참가신청 흐름"],
  ["  1. 담당교사가 Google Forms 제출 또는 앱에서 신청서 파일 업로드"],
  ["  2. [참가신청] 시트에 행 자동 추가 (서류확인여부 = FALSE)"],
  ["  3. 관리자가 앱 또는 이 시트에서 서류확인여부를 TRUE로 변경"],
  [""],
  ["대진표 생성 흐름"],
  ["  1. 매니저가 앱에서 종목·학교급·대진방식·팀 목록 입력"],
  ["  2. [대진표] 시트에 행 추가 (대진데이터 JSON 포함)"],
  ["  3. [경기결과] 시트에 초기 경기 행 자동 삽입 (status = pending)"],
  [""],
  ["경기결과 입력 흐름"],
  ["  1. 매니저가 앱에서 경기 결과 입력 (점수 입력)"],
  ["  2. [경기결과] 시트 해당 행의 점수·승리팀·상태 업데이트"],
  ["  3. 토너먼트: 승자가 다음 라운드로 자동 진출"],
  ["  4. 리그전: 순위표 실시간 재계산"],
  [""],
  ["이미지 내보내기 흐름"],
  ["  1. 매니저가 앱에서 '이미지 저장' 버튼 클릭"],
  ["  2. 서버가 대진표 HTML 렌더링 후 PNG 생성"],
  ["  3. PNG를 Google Drive 업로드"],
  ["  4. [대진표] 시트 G열(이미지URL) 업데이트"],
  ["  5. 담당교사가 앱에서 이미지 다운로드 가능"],
];

// ── 사용안내 시트 스타일 정의 ─────────────────────────────────────────────────
// 행 인덱스(0-based)별 스타일 지정
function getGuideStyleRequests(sheetId, rows) {
  const requests = [];

  // 제목 행 스타일 규칙 (내용으로 판단)
  const TITLE_BG    = { red: 0.13, green: 0.27, blue: 0.53 }; // 진한 남색 (최상위 제목)
  const SECTION_BG  = { red: 0.27, green: 0.51, blue: 0.71 }; // 파란색 (섹션 제목)
  const TABLE_BG    = { red: 0.85, green: 0.91, blue: 0.97 }; // 연한 파란색 (테이블 헤더)
  const CAUTION_BG  = { red: 1.0,  green: 0.95, blue: 0.8  }; // 연한 노란색 (주의사항 레이블)
  const WHITE       = { red: 1, green: 1, blue: 1 };
  const DARK        = { red: 0.13, green: 0.13, blue: 0.13 };

  rows.forEach((row, i) => {
    const text = row[0] ?? "";

    // 최상위 제목 (첫 줄)
    if (i === 0) {
      requests.push({
        repeatCell: {
          range: { sheetId, startRowIndex: i, endRowIndex: i + 1 },
          cell: {
            userEnteredFormat: {
              backgroundColor: TITLE_BG,
              textFormat: { bold: true, fontSize: 14, foregroundColor: WHITE },
              padding: { top: 8, bottom: 8, left: 8, right: 8 },
            },
          },
          fields: "userEnteredFormat(backgroundColor,textFormat,padding)",
        },
      });
    }
    // 섹션 제목 [ ... ]
    else if (text.startsWith("[ ") && text.endsWith(" ]")) {
      requests.push({
        repeatCell: {
          range: { sheetId, startRowIndex: i, endRowIndex: i + 1 },
          cell: {
            userEnteredFormat: {
              backgroundColor: SECTION_BG,
              textFormat: { bold: true, fontSize: 11, foregroundColor: WHITE },
              padding: { top: 4, bottom: 4, left: 8, right: 8 },
            },
          },
          fields: "userEnteredFormat(backgroundColor,textFormat,padding)",
        },
      });
    }
    // 테이블 헤더 행 (열, 컬럼명, ... 또는 이메일, 역할)
    else if (
      (text === "열" && row[1] === "컬럼명") ||
      (text === "시트명" && row[1] === "역할") ||
      (text === "이메일" && row[1] === "역할")
    ) {
      requests.push({
        repeatCell: {
          range: { sheetId, startRowIndex: i, endRowIndex: i + 1 },
          cell: {
            userEnteredFormat: {
              backgroundColor: TABLE_BG,
              textFormat: { bold: true, foregroundColor: DARK },
            },
          },
          fields: "userEnteredFormat(backgroundColor,textFormat)",
        },
      });
    }
    // 소제목 (역할, 컬럼 설명, 주의사항, 대진방식 설명 등)
    else if (
      ["역할", "컬럼 설명", "주의사항", "대진방식 설명", "경기상태 값 설명",
       "권한 체계", "입력 예시", "참가신청 흐름", "대진표 생성 흐름",
       "경기결과 입력 흐름", "이미지 내보내기 흐름"].includes(text)
    ) {
      requests.push({
        repeatCell: {
          range: { sheetId, startRowIndex: i, endRowIndex: i + 1 },
          cell: {
            userEnteredFormat: {
              backgroundColor: CAUTION_BG,
              textFormat: { bold: true, foregroundColor: DARK },
            },
          },
          fields: "userEnteredFormat(backgroundColor,textFormat)",
        },
      });
    }
  });

  return requests;
}

// ── 메인 ─────────────────────────────────────────────────────────────────────
async function main() {
  const env = loadEnv();
  const spreadsheetId = env.SPREADSHEET_ID;

  if (!spreadsheetId) {
    console.error("❌ SPREADSHEET_ID가 .env.local에 없습니다.");
    process.exit(1);
  }

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: env.GOOGLE_PRIVATE_KEY,
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  const sheets = google.sheets({ version: "v4", auth });

  // 1. 현재 시트 목록 조회
  console.log("📋 기존 시트 확인 중...");
  const metaRes = await sheets.spreadsheets.get({ spreadsheetId });
  const existingTitles = metaRes.data.sheets.map((s) => s.properties.title);
  console.log("   기존 시트:", existingTitles.join(", ") || "(없음)");

  // 2. 없는 데이터 시트 추가
  const allSheetTitles = [...SHEETS.map((s) => s.title), "사용안내"];
  const toAdd = allSheetTitles.filter((t) => !existingTitles.includes(t));

  if (toAdd.length > 0) {
    console.log(`\n📄 시트 추가 중: ${toAdd.join(", ")}`);
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: toAdd.map((title) => ({
          addSheet: {
            properties: {
              title,
              gridProperties: { rowCount: 1000, columnCount: 10 },
            },
          },
        })),
      },
    });
  }

  // 3. 최신 시트 ID 맵
  const metaRes2 = await sheets.spreadsheets.get({ spreadsheetId });
  const sheetIdMap = {};
  for (const s of metaRes2.data.sheets) {
    sheetIdMap[s.properties.title] = s.properties.sheetId;
  }

  // 4. 데이터 시트 헤더 입력
  console.log("\n📝 데이터 시트 헤더 입력 중...");
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: "RAW",
      data: SHEETS.map((s) => ({
        range: `${s.title}!A1`,
        values: [s.headers],
      })),
    },
  });

  // 5. 데이터 시트 헤더 스타일
  console.log("🎨 데이터 시트 헤더 스타일 적용 중...");
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: SHEETS.flatMap((s) => {
        const sheetId = sheetIdMap[s.title];
        return [
          {
            repeatCell: {
              range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.27, green: 0.51, blue: 0.71 },
                  textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
                },
              },
              fields: "userEnteredFormat(backgroundColor,textFormat)",
            },
          },
          {
            updateSheetProperties: {
              properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
              fields: "gridProperties.frozenRowCount",
            },
          },
        ];
      }),
    },
  });

  // 6. 사용안내 시트 내용 입력
  console.log("📖 사용안내 시트 작성 중...");
  const guideSheetId = sheetIdMap["사용안내"];

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: "사용안내!A1",
    valueInputOption: "RAW",
    requestBody: { values: GUIDE_ROWS },
  });

  // 7. 사용안내 시트 스타일
  console.log("🎨 사용안내 시트 스타일 적용 중...");
  const styleRequests = getGuideStyleRequests(guideSheetId, GUIDE_ROWS);

  // A열 너비 넓게
  styleRequests.push({
    updateDimensionProperties: {
      range: { sheetId: guideSheetId, dimension: "COLUMNS", startIndex: 0, endIndex: 1 },
      properties: { pixelSize: 320 },
      fields: "pixelSize",
    },
  });
  // B열
  styleRequests.push({
    updateDimensionProperties: {
      range: { sheetId: guideSheetId, dimension: "COLUMNS", startIndex: 1, endIndex: 2 },
      properties: { pixelSize: 200 },
      fields: "pixelSize",
    },
  });
  // C열
  styleRequests.push({
    updateDimensionProperties: {
      range: { sheetId: guideSheetId, dimension: "COLUMNS", startIndex: 2, endIndex: 3 },
      properties: { pixelSize: 280 },
      fields: "pixelSize",
    },
  });
  // D열
  styleRequests.push({
    updateDimensionProperties: {
      range: { sheetId: guideSheetId, dimension: "COLUMNS", startIndex: 3, endIndex: 4 },
      properties: { pixelSize: 380 },
      fields: "pixelSize",
    },
  });

  // 사용안내 시트를 첫 번째 탭으로 이동
  styleRequests.push({
    updateSheetProperties: {
      properties: { sheetId: guideSheetId, index: 0 },
      fields: "index",
    },
  });

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: styleRequests },
  });

  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
  console.log("\n🎉 완료!");
  console.log(`📊 스프레드시트: ${url}`);
  console.log("\n구성된 시트:");
  console.log("   📖 [사용안내] — 각 시트 설명, 컬럼 안내, 데이터 흐름");
  SHEETS.forEach((s) => {
    console.log(`   ✅ [${s.title}] — ${s.headers.length}개 컬럼`);
  });
}

main().catch((err) => {
  console.error("❌ 오류:", err.message ?? err);
  process.exit(1);
});
