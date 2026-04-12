/**
 * E-2: Google Sheets API 래퍼 (SheetsClient)
 * 서비스 계정 자격증명으로 인증. 각 시트별 CRUD 헬퍼 제공.
 */
import { google } from "googleapis";
import type {
  Application,
  Bracket,
  Match,
  Notice,
  BracketData,
  SchoolLevel,
  UserRole,
} from "@/types";

// ===================================================
// 인증
// ===================================================
function getAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: [
      "https://www.googleapis.com/auth/spreadsheets",
      "https://www.googleapis.com/auth/drive.file",
    ],
  });
}

function getSheetsClient() {
  return google.sheets({ version: "v4", auth: getAuth() });
}

const SPREADSHEET_ID = process.env.SPREADSHEET_ID!;

// ===================================================
// 시트명 상수
// ===================================================
const SHEET = {
  APPLICATIONS: "참가신청",
  BRACKETS: "대진표",
  RESULTS: "경기결과",
  NOTICES: "공지",
  ROLES: "역할",           // 이메일 → MANAGER 역할 목록
  ROLE_CODES: "역할코드",  // 역할별 고정 접근 코드
} as const;

// ===================================================
// 유틸리티
// ===================================================
function toBool(val: string): boolean {
  return val?.toUpperCase() === "TRUE";
}

// ===================================================
// [참가신청] 시트
// ===================================================
export async function getApplications(): Promise<Application[]> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.APPLICATIONS}!A2:J`,
  });
  const rows = res.data.values ?? [];
  return rows.map((r) => ({
    submissionId: r[0],
    submittedAt: r[1],
    schoolLevel: r[2] as SchoolLevel,
    schoolName: r[3],
    sport: r[4],
    teacherName: r[5],
    teacherEmail: r[6],
    teamCount: Number(r[7]),
    applicationDocUrl: r[8] ?? "",
    docConfirmed: toBool(r[9]),
  }));
}

export async function appendApplication(app: Omit<Application, "submissionId" | "docConfirmed">): Promise<string> {
  const sheets = getSheetsClient();
  const submissionId = `FORM_${Date.now()}`;
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.APPLICATIONS}!A:J`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [[
        submissionId,
        app.submittedAt,
        app.schoolLevel,
        app.schoolName,
        app.sport,
        app.teacherName,
        app.teacherEmail,
        app.teamCount,
        app.applicationDocUrl,
        "FALSE",
      ]],
    },
  });
  return submissionId;
}

export async function confirmApplication(submissionId: string): Promise<void> {
  const sheets = getSheetsClient();
  // submission_id로 행 번호 탐색
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.APPLICATIONS}!A:A`,
  });
  const rows = res.data.values ?? [];
  const rowIndex = rows.findIndex((r) => r[0] === submissionId);
  if (rowIndex < 0) throw new Error(`신청 ID를 찾을 수 없습니다: ${submissionId}`);

  const targetRow = rowIndex + 1; // 1-based (헤더 포함)
  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.APPLICATIONS}!J${targetRow}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [["TRUE"]] },
  });
}

// ===================================================
// [대진표] 시트
// ===================================================
export async function getBrackets(sport?: string, schoolLevel?: SchoolLevel): Promise<Bracket[]> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.BRACKETS}!A2:J`,
  });
  const rows = res.data.values ?? [];
  const brackets: Bracket[] = rows
    .filter((r) => r && r.length > 0 && r[0]) // 빈 행 제거
    .map((r) => ({
      bracketId: r[0],
      sport: r[1],
      schoolLevel: r[2] as SchoolLevel,
      bracketType: r[3] as Bracket["bracketType"],
      bracketData: (() => { try { return JSON.parse(r[4] ?? "{}") as BracketData; } catch { return {} as BracketData; } })(),
      createdAt: r[5],
      imageUrl: r[6] || null,  // "" → null 정규화
      eventDate: r[7] || null,
      eventTime: r[8] || null,
      venue: r[9] || null,
    }));

  return brackets.filter((b) => {
    if (sport && b.sport !== sport) return false;
    if (schoolLevel && b.schoolLevel !== schoolLevel) return false;
    return true;
  });
}

export async function getBracketById(bracketId: string): Promise<Bracket | null> {
  const all = await getBrackets();
  return all.find((b) => b.bracketId === bracketId) ?? null;
}

export async function appendBracket(
  bracket: Omit<Bracket, "bracketId" | "createdAt" | "imageUrl">
): Promise<string> {
  const sheets = getSheetsClient();
  const bracketId = `BKT_${Date.now()}`;
  const createdAt = new Date().toISOString();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.BRACKETS}!A:J`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [[
        bracketId,
        bracket.sport,
        bracket.schoolLevel,
        bracket.bracketType,
        JSON.stringify(bracket.bracketData),
        createdAt,
        "",                           // G: imageUrl
        bracket.eventDate ?? "",      // H: eventDate
        bracket.eventTime ?? "",      // I: eventTime
        bracket.venue ?? "",          // J: venue
      ]],
    },
  });
  return bracketId;
}

/** 대진 일정(날짜·시간·장소) 업데이트 */
export async function updateBracketSchedule(
  bracketId: string,
  schedule: { eventDate: string; eventTime: string; venue: string }
): Promise<void> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.BRACKETS}!A:A`,
  });
  const rows = res.data.values ?? [];
  const rowIndex = rows.findIndex((r) => r[0] === bracketId);
  if (rowIndex < 0) throw new Error(`대진표 ID를 찾을 수 없습니다: ${bracketId}`);

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.BRACKETS}!H${rowIndex + 1}:J${rowIndex + 1}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [[schedule.eventDate, schedule.eventTime, schedule.venue]] },
  });
}

/** 대진표 bracketData JSON 컬럼(E열) 업데이트 */
export async function updateBracketData(bracketId: string, bracketData: BracketData): Promise<void> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.BRACKETS}!A:A`,
  });
  const rows = res.data.values ?? [];
  const rowIndex = rows.findIndex((r) => r[0] === bracketId);
  if (rowIndex < 0) throw new Error(`대진표 ID를 찾을 수 없습니다: ${bracketId}`);

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.BRACKETS}!E${rowIndex + 1}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [[JSON.stringify(bracketData)]] },
  });
}

export async function updateBracketImageUrl(bracketId: string, imageUrl: string): Promise<void> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.BRACKETS}!A:A`,
  });
  const rows = res.data.values ?? [];
  const rowIndex = rows.findIndex((r) => r[0] === bracketId);
  if (rowIndex < 0) throw new Error(`대진표 ID를 찾을 수 없습니다: ${bracketId}`);

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.BRACKETS}!G${rowIndex + 1}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [[imageUrl]] },
  });
}

// ===================================================
// [경기결과] 시트
// ===================================================
export async function getMatchesByBracket(bracketId: string): Promise<Match[]> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.RESULTS}!A2:J`,
  });
  const rows = res.data.values ?? [];
  return rows
    .filter((r) => r[1] === bracketId)
    .map((r) => ({
      matchId: r[0],
      bracketId: r[1],
      round: Number(r[2]),
      teamA: r[3],
      teamB: r[4],
      scoreA: r[5] !== "" ? Number(r[5]) : null,
      scoreB: r[6] !== "" ? Number(r[6]) : null,
      winner: r[7] ?? null,
      status: r[8] as Match["status"],
      recordedAt: r[9] ?? null,
    }));
}

export async function appendMatches(matches: Match[]): Promise<void> {
  const sheets = getSheetsClient();
  const rows = matches.map((m) => [
    m.matchId,
    m.bracketId,
    m.round,
    m.teamA,
    m.teamB,
    m.scoreA ?? "",
    m.scoreB ?? "",
    m.winner ?? "",
    m.status,
    m.recordedAt ?? "",
  ]);
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.RESULTS}!A:J`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: rows },
  });
}

export async function updateMatchResult(
  matchId: string,
  scoreA: number,
  scoreB: number,
  winner: string
): Promise<void> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.RESULTS}!A:A`,
  });
  const rows = res.data.values ?? [];
  const rowIndex = rows.findIndex((r) => r[0] === matchId);
  if (rowIndex < 0) throw new Error(`경기 ID를 찾을 수 없습니다: ${matchId}`);

  const targetRow = rowIndex + 1;
  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.RESULTS}!F${targetRow}:J${targetRow}`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [[scoreA, scoreB, winner, "completed", new Date().toISOString()]],
    },
  });
}

// ===================================================
// [공지] 시트
// ===================================================
export async function getNotices(sport: string): Promise<Notice[]> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.NOTICES}!A2:F`,
  });
  const rows = res.data.values ?? [];
  return rows
    .filter((r) => r[1] === sport)
    .map((r) => ({
      noticeId: r[0],
      sport: r[1],
      title: r[2],
      content: r[3],
      author: r[4],
      createdAt: r[5],
    }));
}

export async function appendNotice(notice: Omit<Notice, "noticeId" | "createdAt">): Promise<string> {
  const sheets = getSheetsClient();
  const noticeId = `NTC_${Date.now()}`;
  const createdAt = new Date().toISOString();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.NOTICES}!A:F`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [[noticeId, notice.sport, notice.title, notice.content, notice.author, createdAt]],
    },
  });
  return noticeId;
}

export async function updateNotice(
  noticeId: string,
  patch: { title?: string; content?: string }
): Promise<void> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.NOTICES}!A2:F`,
  });
  const rows = res.data.values ?? [];
  const rowIndex = rows.findIndex((r) => r[0] === noticeId);
  if (rowIndex < 0) throw new Error(`공지 ID를 찾을 수 없습니다: ${noticeId}`);

  const targetRow = rowIndex + 2; // 헤더(1) + findIndex 0-based
  const current = rows[rowIndex];
  const newTitle = patch.title ?? current[2];
  const newContent = patch.content ?? current[3];

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.NOTICES}!C${targetRow}:D${targetRow}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [[newTitle, newContent]] },
  });
}

export async function deleteNotice(noticeId: string): Promise<void> {
  const sheets = getSheetsClient();
  // batchUpdate deleteDimension으로 실제 행 삭제
  const metaRes = await sheets.spreadsheets.get({
    spreadsheetId: SPREADSHEET_ID,
    ranges: [`${SHEET.NOTICES}!A:A`],
    fields: "sheets(properties(sheetId,title))",
  });
  const sheetId = metaRes.data.sheets?.[0]?.properties?.sheetId ?? 0;

  const idRes = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.NOTICES}!A:A`,
  });
  const rows = idRes.data.values ?? [];
  const rowIndex = rows.findIndex((r) => r[0] === noticeId);
  if (rowIndex < 0) throw new Error(`공지 ID를 찾을 수 없습니다: ${noticeId}`);

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId,
              dimension: "ROWS",
              startIndex: rowIndex,   // 0-based (헤더 포함)
              endIndex: rowIndex + 1,
            },
          },
        },
      ],
    },
  });
}

// ===================================================
// 전체 데이터 초기화 (역할 시트 제외)
// ===================================================
export async function clearAllData(): Promise<void> {
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.batchClear({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      ranges: [
        `${SHEET.APPLICATIONS}!A2:Z`,
        `${SHEET.BRACKETS}!A2:Z`,
        `${SHEET.RESULTS}!A2:Z`,
        `${SHEET.NOTICES}!A2:Z`,
      ],
    },
  });
}

// ===================================================
// [역할] 시트 — MANAGER 이메일 목록 조회
// ===================================================
export async function getManagerEmails(): Promise<string[]> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.ROLES}!A2:B`,
  });
  const rows = res.data.values ?? [];
  return rows
    .filter((r) => r[1]?.toUpperCase() === "MANAGER")
    .map((r) => r[0]);
}

// ===================================================
// [역할코드] 시트 — 역할별 고정 접근 코드 관리
// ===================================================
export async function getValidRoleByCode(inputCode: string): Promise<UserRole | null> {
  const sheets = getSheetsClient();
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `역할코드!A2:B`,
    });
    const rows = res.data.values ?? [];
    for (const row of rows) {
      if (row[1] && row[1].trim() === inputCode.trim()) {
        return row[0] as UserRole;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function getRoleCodes(): Promise<{ role: UserRole; code: string; updatedAt: string }[]> {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `역할코드!A2:C`,
  });
  const rows = res.data.values ?? [];
  return rows.map((r) => ({
    role: r[0] as UserRole,
    code: r[1] ?? "",
    updatedAt: r[2] ?? "",
  }));
}

export async function updateRoleCode(role: UserRole, code: string): Promise<void> {
  const sheets = getSheetsClient();
  // 역할 행 위치 탐색
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `역할코드!A:A`,
  });
  const rows = res.data.values ?? [];
  const rowIndex = rows.findIndex((r) => r[0] === role);
  if (rowIndex < 0) {
    // 없으면 append
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: `역할코드!A:C`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [[role, code, new Date().toISOString()]] },
    });
  } else {
    const targetRow = rowIndex + 1;
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `역할코드!A${targetRow}:C${targetRow}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [[role, code, new Date().toISOString()]] },
    });
  }
}
