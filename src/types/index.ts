// ===================================================
// 역할
// ===================================================
export type UserRole = "ADMIN" | "MANAGER" | "TEACHER";

// ===================================================
// 학교 / 종목
// ===================================================
export type SchoolLevel = "초등학교" | "중학교" | "고등학교";

export interface School {
  name: string;
  level: SchoolLevel;
}

export interface Sport {
  id: string;
  name: string; // 예: 축구, 배구, 농구
}

// ===================================================
// 참가 신청 ([참가신청] 시트)
// ===================================================
export interface Application {
  submissionId: string;
  submittedAt: string;        // ISO 8601
  schoolLevel: SchoolLevel;
  schoolName: string;
  sport: string;
  teacherName: string;
  teacherEmail: string;
  teamCount: number;
  applicationDocUrl: string;
  docConfirmed: boolean;
}

// ===================================================
// 대진표 ([대진표] 시트 — 초기 구조 스냅샷)
// ===================================================
export type BracketType = "tournament" | "league" | "link";

export type MatchStatus = "pending" | "in_progress" | "completed" | "bye";

export interface Bracket {
  bracketId: string;
  sport: string;
  schoolLevel: SchoolLevel;
  bracketType: BracketType;
  bracketData: BracketData;   // JSON 직렬화 후 Sheets에 저장
  createdAt: string;
  imageUrl: string | null;
  eventDate: string | null;   // YYYY-MM-DD
  eventTime: string | null;   // HH:MM (24h)
  venue: string | null;       // 장소명
}

// ===================================================
// 대진 구조 (bracketData 내부)
// ===================================================
// ===================================================
// 라운드 경기 일정 (bracketData 내부 저장)
// ===================================================
export interface RoundSchedule {
  round: number;         // 0 = 예선, 1 이상 = 본선 라운드 (리그는 1-indexed)
  date?: string;         // YYYY-MM-DD
  venue?: string;
  matchTimes?: MatchTime[];
}

export interface MatchTime {
  matchId: string;
  time?: string;         // HH:MM
}

export interface TournamentData {
  type: "tournament";
  teams: string[];
  rounds: TournamentRound[];
  roundSchedules?: RoundSchedule[];
}

export interface TournamentRound {
  round: number;
  matches: TournamentMatch[];
}

export interface TournamentMatch {
  matchId: string;
  teamA: string | null; // null = TBD
  teamB: string | null;
  status: MatchStatus;
}

export interface LeagueData {
  type: "league";
  teams: string[];
  schedule: LeagueMatch[][];  // schedule[round][matchIndex]
  standings: Standing[];
  roundSchedules?: RoundSchedule[];
}

export interface LeagueMatch {
  matchId: string;
  teamA: string;
  teamB: string;
  status: MatchStatus;
}

export interface Standing {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export interface LinkData {
  type: "link";
  groups: LinkGroup[];
  knockout: TournamentData | null; // 조별 리그 완료 후 생성
}

export interface LinkGroup {
  groupName: string;    // A조, B조 ...
  teams: string[];
  schedule: LeagueMatch[][];
  standings: Standing[];
}

export type BracketData = TournamentData | LeagueData | LinkData;

// ===================================================
// 경기 결과 ([경기결과] 시트 — 순위 계산 원본)
// ===================================================
export interface Match {
  matchId: string;
  bracketId: string;
  round: number;
  teamA: string;
  teamB: string;
  scoreA: number | null;
  scoreB: number | null;
  winner: string | null;
  status: MatchStatus;
  recordedAt: string | null;
}

// ===================================================
// 공지 ([공지] 시트)
// ===================================================
export interface Notice {
  noticeId: string;
  sport: string;
  title: string;
  content: string;
  author: string;
  createdAt: string;
}

// ===================================================
// API 응답 래퍼
// ===================================================
export interface ApiSuccess<T> {
  ok: true;
  data: T;
}

export interface ApiError {
  ok: false;
  message: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ===================================================
// NextAuth 세션 확장
// ===================================================
declare module "next-auth" {
  interface Session {
    user: {
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role: UserRole;
      pending?: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: UserRole;
    pending?: boolean;
  }
}
