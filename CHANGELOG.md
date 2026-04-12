# Changelog

All notable changes to this project will be documented in this file.

## [v0.5.0] - 2026-04-12

### ✨ Features

- 공개 대시보드 사이드바 레이아웃 전면 재설계 — `PublicSidebarLayout` 신규 구현 (데스크톱 좌측 사이드바 + 모바일 탭 바, h-screen 고정 높이 레이아웃)
- `OverviewPanel` — 종목별 참가 현황 그리드, 4-stat 요약 카드 (총 참가교·종목·일정·확인 완료)
- `SportDetailPanel` — 종목 선택 시 학교급 필터 + `SchoolList` + 대진표 뷰어 표시
- `SchoolList` 컴포넌트 — 참가교 목록 아코디언, 학교급별 그룹화, 확인 완료(✅) 표시
- `SidebarCalendar` 컴포넌트 — 월별 미니 캘린더, 대진 일정 종목 색상 점 표시, 날짜 클릭 시 해당 종목으로 이동
- `SchoolEntry` 인터페이스 — PII(교사명·이메일) 미포함 공개 안전 참가교 데이터 타입, `/api/public/stats` 응답에 `schools` 배열 추가
- `GET /api/public/schedules` — 대진 일정 공개 API, `eventDate` 설정된 브래킷 날짜순 반환 (인증 불필요)
- `PATCH /api/brackets/[id]/schedule` — 대진 일정(날짜·시간·장소) 수정 API (MANAGER·ADMIN 역할)
- 브래킷 일정 필드 (`eventDate`, `eventTime`, `venue`) — `Bracket` 타입 + Sheets `[대진표]` 시트 H/I/J 컬럼 추가
- `manager/bracket/create` — 대진표 생성 시 일정(날짜·시간·장소) 선택 필드 추가
- `manager/bracket/[id]` — 인라인 일정 편집 UI (수정/저장/취소 버튼), 이미지 저장 오류 메시지 표시
- `PublicHeader` — `fullWidth` prop 추가, 사이드바 레이아웃에서 전체 너비 헤더 지원
- `/api/admin/reset` — ADMIN 전용 전체 데이터 초기화 API (`clearAllData()`)
- `/login/redirect` — 서버 컴포넌트, 세션 역할에 따라 해당 대시보드로 자동 리다이렉트

### 🐛 Bug Fixes

- `handleExport` try/catch/finally 누락 — 네트워크 오류 시 `exporting` 상태가 영구적으로 `true`로 고착되던 문제 수정 (`manager/bracket/[id]/page.tsx`)
- `PATCH /api/brackets/[id]/schedule` — ADMIN 역할이 403으로 차단되던 문제 수정 (MANAGER·ADMIN 모두 허용)
- `handleSaveSchedule` 실패 시 오류 메시지 미표시 — `schedError` 상태 추가, 사용자에게 실패 메시지 표시
- `getBrackets()` 빈 행 파싱 오류 — 빈 Sheets 행 필터링, `bracket_data` JSON.parse try/catch, `imageUrl || null` (`""` → null) 정규화
- `SidebarCalendar` — `schedules.length > 0` 조건부 렌더링 제거, 일정 없어도 캘린더 항상 표시

### 📝 Documentation

- `CLAUDE.md` 전면 업데이트 — 공개 대시보드 섹션 `PublicSidebarLayout` 구조 반영, Sheets 컬럼 범위 A:J 명시, 대진 일정 API 섹션 신규 추가, `requireSessionAndOrigin()` 미구현 주의사항 기록
- `~/.claude/commands/harness.md` — 신규 업데이트 점검 스킬(A~F 6개 카테고리 체크리스트, git diff 자동 감지) 추가

---

## [v0.4.0] - 2026-04-11

### ✨ Features

- 다크모드 전면 적용 — `next-themes` ThemeProvider + `suppressHydrationWarning`, 모든 페이지 라이트/다크 전환 (14d5cb3)
- 모바일 반응형 레이아웃 — `Sidebar`(md+ 사이드바) + `MobileNav`(모바일 가로 탭 바) 분리 구현 (14d5cb3)
- 공개 대시보드(`/`) 신규 구현 — 인증 불필요, `PublicHeader` + `PublicBracketPanel` (14d5cb3)
- 토너먼트 예선 라운드 — 비2의거듭제곱 팀 수 시 `round: 0` 예선 생성, BracketViewer 별도 카드 렌더링 (14d5cb3)
- 전역 폰트 사이즈 확대 — `html { font-size: 17px }` (14d5cb3)

### 🐛 Bug Fixes

- 다크모드 CSS 명시도 오버라이드 — Tailwind `dark:` 미작동 문제를 `.dark .classname` 셀렉터(명시도 0,2,0)로 해결, 전체 배경·카드·입력창·텍스트·스크롤바 일괄 적용 (afd406e)

---

## [v0.3.0] - 2026-04-11

### ✨ Features

- `SchoolLevel` 타입에 `"초등학교"` 추가 — 초·중·고 3단계 완성 (`src/types/index.ts`) (0f4b54d)
- `admin/dashboard`, `manager/bracket/create`, `teacher/[sport]`, `SchoolSportSelector` 등 4개 컴포넌트 학교급 배열 일괄 업데이트 (0f4b54d)

### 📝 Documentation

- `.env.local.example` — 누락된 `SPREADSHEET_ID` 항목 추가 (0f4b54d)
- `CLAUDE.md` — 환경변수 전체 목록 표 작성, `SchoolLevel` 타입 명시, `SPORTS` 하드코딩 불일치 경고, E2E 실행 명령어 보완 (0f4b54d)

### 🔧 Chores

- `package-lock.json` — `@playwright/test` 1.59.1 lockfile 추가 (0f4b54d)

---

## [v0.2.1] - 2026-04-10

### 🐛 Bug Fixes

- API 라우트 — Sheets 미연결 환경에서 빈 배열 fallback 반환 (`brackets`, `notices`, `schools`) (48282df)
- E2E auth 테스트 — NextAuth 미설정 시 `/api/auth/error` 리다이렉트도 허용 (48282df)
- E2E forms-sync 테스트 — `FORMS_SYNC_SECRET` 미설정 시 400 검증 테스트 skip 처리 (48282df)

### ✅ Tests

- E2E 전체 결과: 20 passed, 1 skipped (env-conditional), 0 failed (48282df)

---

## [v0.2.0] - 2026-04-10

### ✨ Features

- Sprint 0~4 전체 구현 커밋 — 인증·데이터 레이어·대진표 엔진·UI·이미지 내보내기·공지·Forms 동기화 통합 (59c2447)

### ✅ Tests

- Playwright E2E 4개 spec, 16개 시나리오 — 인증·API 계약·Forms 보안·반응형 검증 (59c2447)

### 📝 Documentation

- `CHANGELOG.md` 최초 생성 — v0.1.0 Sprint 0~4 구현 이력 기록 (59c2447)
- `CLAUDE.md` 생성 — 개발 명령어·아키텍처·데이터 레이어 규칙·E2E 테스트 구조 문서화 (59c2447)
- `.env.local.example` 생성 — 환경변수 8종 및 `DRIVE_SHARE_DOMAIN` 설명 포함 (59c2447)

### 🔧 Chores

- `package.json` — `@playwright/test` devDependency 추가, `test:e2e` / `test:e2e:ui` 스크립트 등록 (59c2447)
- `tsconfig.json` — `e2e/`, `playwright.config.ts` 메인 빌드 제외 (59c2447)
- `playwright.config.ts` — chromium + Pixel 5 mobile 2개 프로젝트 설정 (59c2447)
- `scripts/apps-script-sync.js` — Google Forms → `/api/sync/forms` 웹훅 트리거 코드 (59c2447)

### 🔐 Security

- `src/lib/google/drive.ts` — `DRIVE_SHARE_DOMAIN` env 기반 도메인 제한 공유 (`grantReadPermission` 헬퍼) (59c2447)

---

## [v0.1.0] - 2026-04-10

### ✨ Features

#### 인증 · 권한 (E-1)
- Google OAuth 2.0 + NextAuth.js 연동 — 세션에 `role` 필드(ADMIN/MANAGER/TEACHER) 포함 (4652cfd)
- Google Sheets [역할] 시트 기반 동적 역할 조회 — 5분 TTL 캐시 적용 (4652cfd)
- `middleware.ts` 역할별 라우트 보호 — `/admin`, `/manager`, `/teacher` 경로 분리 (4652cfd)
- `ADMIN_EMAILS` 환경변수 fallback으로 로컬 개발 환경 지원 (4652cfd)

#### 데이터 커넥터 (E-2)
- Google Sheets API 래퍼(`SheetsClient`) — 참가신청·대진표·경기결과·공지·역할 시트 전체 CRUD (4652cfd)
- Google Drive API 래퍼(`DriveClient`) — 종목별 폴더 자동 생성, 파일 업로드, 공유 링크 반환 (4652cfd)
- `batchUpdate deleteDimension` 기반 실제 행 삭제 (공지 삭제 등) (4652cfd)
- `DRIVE_SHARE_DOMAIN` 환경변수로 Drive 파일 공유 범위 도메인 제한 지원 (4652cfd)

#### 대진표 엔진 (E-3)
- 토너먼트(싱글 엘리미네이션) — `nextPow2` 부전승(bye) 자동 처리, 전 라운드 슬롯 사전 생성 (4652cfd)
- 토너먼트 결과 입력 — 승자 자동 다음 라운드 진출 (`Math.floor(matchIdx/2)` 슬롯 배정) (4652cfd)
- 리그전 — Berger 테이블 라운드 로빈 스케줄 생성 (4652cfd)
- 리그전 순위 계산 — 승점 → 득실차 → 득점 → 상대전적 4단계 정렬 (4652cfd)
- 링크전 — 라운드 로빈 조 편성 후 조별 리그 자동 생성 (4652cfd)
- 공통 상태 타입: `pending / in_progress / completed / bye` (4652cfd)

#### UI 컴포넌트 (E-4)
- `BracketViewer` — SVG 기반 토너먼트 트리 시각화, `React.memo` 최적화 적용 (4652cfd)
- `LeagueTable` — 리그 순위표 컴포넌트 (4652cfd)
- `LinkBracket` — 링크전 복합 뷰 (조별 리그 + 토너먼트) (4652cfd)
- `SchoolSportSelector` — 학교급·학교명·종목 단계 선택 컴포넌트 (4652cfd)
- `MatchResultInput` — 경기 결과 입력 모달 (4652cfd)
- `NoticeBoard` — 공지 게시판 목록·상세 컴포넌트 (4652cfd)
- `DashboardLayout`, `Header`, `Sidebar` — 공통 레이아웃 (4652cfd)
- `SessionProvider` — NextAuth 세션 컨텍스트 전역 주입 (4652cfd)
- SWR 60초 폴링 — admin·manager·teacher 5개 페이지 적용 (4652cfd)

#### 역할별 화면 (E-4)
- `/admin/dashboard` — 종목·학교급별 참가 현황 집계 대시보드 (4652cfd)
- `/admin/applications` — 참가신청 목록, 서류 Drive 링크, 확인 처리 (4652cfd)
- `/manager/setup` — 학교급·학교명·종목 선택 (4652cfd)
- `/manager/bracket/create` — 대진 방식·팀 목록 입력, 대진표 생성 (4652cfd)
- `/manager/bracket/[id]` — 대진표 관리, 경기 결과 입력, 이미지 저장 (4652cfd)
- `/manager/notices` — 공지 작성·수정·삭제 (4652cfd)
- `/teacher/dashboard` — 학교별 전체 종목 대진표 요약 (4652cfd)
- `/teacher/[sport]` — 종목별 대진표 상세, 이미지 다운로드 (4652cfd)
- `/teacher/upload` — 참가신청서 파일 업로드 (4652cfd)
- `/help` — 역할별 사용 안내, Sheets 초기 설정 가이드 (4652cfd)

#### 파일·이미지 내보내기 (E-5)
- Puppeteer 서버 사이드 PNG 생성 — 한글 폰트 깨짐 방지 목적 html2canvas 대체 (4652cfd)
- `@sparticuz/chromium` Vercel 서버리스 호환 브라우저 설정 (4652cfd)
- `toHtml.ts` — 대진표 3종(토너먼트·리그·링크전) self-contained HTML 변환 (4652cfd)
- `deviceScaleFactor: 2` 고해상도 PNG 캡처 (4652cfd)
- PNG → Drive 업로드 → `image_url` Sheets 갱신 → URL 반환 플로우 (4652cfd)

#### 공지·게시판 / Forms 연동 (E-6)
- 공지 CRUD API — `GET/POST /api/notices`, `PUT/DELETE /api/notices/[id]` (4652cfd)
- 참가신청서 업로드 API — PDF·JPG·PNG 허용, 10MB 제한, MIME 타입 검증 (4652cfd)
- Drive 종목별 폴더 자동 생성 후 저장, 공유 링크 Sheets 기록 (4652cfd)
- `POST /api/sync/forms` — Google Apps Script 웹훅 수신 (4652cfd)
- `X-Sync-Secret` 헤더 공유 시크릿 검증 (4652cfd)
- 중복 신청 방지 — 학교명 + 종목 복합키 검사 (4652cfd)
- `scripts/apps-script-sync.js` — Google Forms 트리거 코드 (4652cfd)

### ✅ Tests

- Playwright E2E 설정 — chromium + Pixel 5 mobile 2개 프로젝트 (4652cfd)
- `e2e/auth.spec.ts` — 미인증 라우트 보호 3종, /login 렌더링, /help 공개 접근 (4652cfd)
- `e2e/bracket.spec.ts` — API 인증 계약(401/403), 공개 엔드포인트 GET, 종목 목록 (4652cfd)
- `e2e/forms-sync.spec.ts` — X-Sync-Secret 검증, 필수 필드 누락 400 처리 (4652cfd)
- `e2e/teacher.spec.ts` — 담당교사 라우트 보호, 파일 업로드 인증, 360px/1440px 반응형 (4652cfd)

### 🔧 Chores

- Next.js 14 App Router + TypeScript + Tailwind CSS 프로젝트 초기화 (4652cfd)
- `next.config.mjs` — 보안 헤더 6종(HSTS, X-Frame-Options, CSP 등) 전체 라우트 적용 (4652cfd)
- `next.config.mjs` — `serverComponentsExternalPackages` Puppeteer·Chromium 등록 (4652cfd)
- `.eslintrc.json` — `argsIgnorePattern: "^_"`, `varsIgnorePattern: "^_"` 설정 (4652cfd)
- `tsconfig.json` — e2e/, playwright.config.ts 메인 빌드에서 제외 (4652cfd)
- `e2e/tsconfig.json` — Playwright 전용 TypeScript 설정 분리 (4652cfd)
- `.env.local.example` — 환경변수 8종 문서화 (4652cfd)
- `package.json` — `test:e2e`, `test:e2e:ui` 스크립트 추가 (4652cfd)

### 🔐 Security

- `lib/csrf.ts` — Origin 헤더 검증 + 세션 체크 통합 헬퍼 `requireSessionAndOrigin()` (4652cfd)
- Drive 파일 공유 범위 최소화 — `DRIVE_SHARE_DOMAIN` 도메인 제한 공유 지원 (4652cfd)
- Forms 동기화 엔드포인트 — `X-Sync-Secret` 공유 시크릿 인증 (4652cfd)
- 역할별 API 인가 — ADMIN/MANAGER/TEACHER 권한 검사 전체 라우트 적용 (4652cfd)

---

> **참고:** v0.1.0은 Sprint 0~4 전체 구현 내용을 포함한 최초 릴리즈입니다.
> git 커밋 히스토리가 초기화 커밋(4652cfd) 1건만 존재하여 모든 변경사항을 단일 버전으로 기록합니다.
> 이후 변경사항은 커밋 단위로 추적됩니다.
