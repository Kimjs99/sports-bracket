# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 저장소

- **GitHub:** https://github.com/Kimjs99/sports-bracket
- **기본 브랜치:** `master`
- **gh CLI (Windows):** PATH에 미등록 시 전체 경로 사용 — `"/c/Program Files/GitHub CLI/gh.exe"`

## 개발 명령어

```bash
npm run dev          # 개발 서버 (http://localhost:3000)
npm run build        # 프로덕션 빌드
npm run lint         # ESLint 검사
npx tsc --noEmit     # 타입 검사 (e2e/, playwright.config.ts 제외)

# E2E 테스트
npm install && npx playwright install chromium
npm run test:e2e                                         # 전체 실행
npm run test:e2e:ui                                      # UI 모드
npx playwright test e2e/auth.spec.ts                     # 단일 파일
npx playwright test e2e/auth.spec.ts --project=chromium  # 특정 프로젝트
```

`.env.local.example`을 복사해 `.env.local`에 환경변수를 설정해야 `npm run dev`가 정상 동작합니다.

개발 모드 역할 로그인을 활성화하려면 `.env.local`에 `NEXT_PUBLIC_IS_DEV=true`를 추가합니다. 이 값이 있으면 `/login` 페이지에 역할 직접 선택 버튼이 표시됩니다 (`CredentialsProvider` "dev-role" 방식, `src/lib/auth.ts`).

## 아키텍처 개요

Next.js 14 App Router 기반. 데이터베이스 없이 **Google Sheets를 유일한 데이터 저장소**로 사용합니다.

### 요청 흐름

```
브라우저 → middleware.ts (역할 검사) → App Router Page (server/client)
                                      → API Route → lib/google/sheets.ts (Sheets)
                                                  → lib/google/drive.ts  (Drive)

/          → 공개 서버 컴포넌트 (인증 불필요, PublicHeader + PublicBracketPanel)
/login/redirect → 서버 컴포넌트 — 세션 역할 읽어 해당 대시보드로 redirect
```

### 역할 · 라우트 대응

| 역할 | 라우트 prefix | 권한 부여 방식 |
|------|--------------|----------------|
| `ADMIN` | `/admin` | `ADMIN_EMAILS` 환경변수 |
| `MANAGER` | `/manager` | Sheets [역할] 시트 B열 |
| `TEACHER` | `/teacher` | 위 두 조건 미해당 시 기본값 |

역할은 JWT 최초 발급 시(`jwt` 콜백, `lib/auth.ts`) 한 번 결정됩니다. `_managerCache`는 5분 TTL 인메모리 캐시로, Sheets 미연결 환경(로컬 개발)에서는 자동으로 `TEACHER`로 fallback됩니다. 역할을 변경하려면 사용자가 재로그인해야 합니다.

`middleware.ts`의 `ROUTE_ROLES` 맵에서 prefix → 허용 역할 배열로 관리합니다. `/`·`/login`·`/help`·`/api/public/*`는 보호하지 않습니다.

### 데이터 레이어 핵심 규칙

- `[대진표]` 시트의 `bracket_data` 열 — 브라켓 구조(팀 배정·다음 라운드 진출) JSON. 경기 결과 입력 후 `updateBracketData()`로 갱신됩니다.
- `[경기결과]` 시트 — 점수·승패의 원본 감사 레코드. bracket_data 재구성 시 이 시트를 기준으로 합니다.
- 대진표 목록 조회는 `/api/brackets?sport=&level=` 쿼리 파라미터 방식. `/api/brackets/[id]`와 같은 레벨 dynamic segment 충돌을 피하기 위한 설계입니다.
- 전체 시트를 읽어 서버에서 필터링하는 방식. 학교 수 200개 이하 규모에서는 성능 문제 없습니다.

### 학교급 · 종목

`SchoolLevel = "초등학교" | "중학교" | "고등학교"` (`src/types/index.ts`).

종목 목록은 `SPORTS_LIST` 환경변수(콤마 구분)로 관리하며 `/api/sports`가 반환합니다. 그러나 아래 5개 파일은 `SPORTS` 배열을 **하드코딩**하고 있어 API와 불일치합니다. 종목 목록 변경 시 이 파일들도 함께 수정해야 합니다.

- `src/app/manager/bracket/create/page.tsx`
- `src/app/manager/notices/page.tsx`
- `src/app/teacher/dashboard/page.tsx`
- `src/app/teacher/upload/page.tsx`
- `src/app/page.tsx` (DEFAULT_SPORTS fallback)

### 대진표 엔진 (`src/lib/bracket/`)

세 파일이 독립적이며 `index.ts`에서 일괄 re-export합니다.

- `tournament.ts` — `generateTournament` / `updateTournamentResult`
  - 팀 수가 2의 거듭제곱이 아닐 경우 `round: 0` 예선 라운드 생성 후 본선(`round: 1+`) 배치. BracketViewer는 `round === 0`을 감지해 별도 카드로 렌더링합니다.
  - 예선 승자 슬롯 공식: `byeTeams = round1MatchCount * 2 - prelimMatchCount`, `slotIdx = byeTeams + foundMatchIdx`
  - 본선은 `nextPow2` 슬롯 수로 고정, bye 자동 삽입
  - 결과 입력 시 `Math.floor(matchIdx/2)` 슬롯에 winner 진출
- `league.ts` — `generateLeague` / `computeStandings`
  - Berger 테이블 라운드 로빈. `Array.from(map.values())` 사용 필수 (ES target 제약)
  - 순위: 승점 → 득실차 → 득점 → 상대전적
- `link.ts` — `generateLink`
  - 팀을 라운드 로빈으로 조 편성 후 각 조에 `generateLeague` 호출
- `utils.ts` — `generateMatchId` (공용 ID 생성)

### 이미지 내보내기 (`src/lib/puppeteer.ts`, `src/lib/bracket/toHtml.ts`)

Vercel 서버리스에서 `VERCEL_ENV` 감지 후 `@sparticuz/chromium` 사용, 로컬에서는 시스템 Chrome 사용. `next.config.mjs`의 `serverComponentsExternalPackages` 설정이 필수입니다. `toHtml.ts`가 대진표를 self-contained HTML로 변환하고 `renderToPng()`가 `#bracket-container` 엘리먼트를 캡처합니다.

### Forms 동기화 (`/api/sync/forms`)

Google Apps Script가 `X-Sync-Secret` 헤더와 함께 호출합니다. NextAuth 세션이 없으므로 `requireSessionAndOrigin()` 대신 시크릿 헤더 단독 검증을 사용합니다. `FORMS_SYNC_SECRET` 환경변수와 일치해야 합니다.

### Mutating API 보호 패턴

상태 변경 API 라우트는 `lib/csrf.ts`의 `requireSessionAndOrigin()`을 호출해 Origin 헤더 + 세션을 동시에 검증합니다. `/api/sync/forms`와 `/api/public/*`는 예외입니다.

### 다크모드 · 테마

`next-themes` ThemeProvider가 `src/components/providers/SessionProvider.tsx`에서 앱 전체를 감쌉니다. Tailwind `darkMode: "class"` 방식이며, `<html>`에 `suppressHydrationWarning`이 필수입니다 (`src/app/layout.tsx`).

SVG 기반 BracketViewer는 Tailwind `dark:` 클래스를 지원하지 않아 CSS 변수(`--bracket-bg`, `--bracket-border` 등)를 `src/app/globals.css`에 정의합니다. `.dark { }` 블록에서 오버라이드합니다.

테마 전환 시 콘텐츠 깜빡임 방지를 위해 ThemeProvider의 `disableTransitionOnChange`를 `true`로 설정합니다.

### 모바일 · 반응형 레이아웃

`DashboardLayout`(`src/components/layout/DashboardLayout.tsx`)은 `Sidebar`와 `MobileNav` 두 컴포넌트를 함께 렌더링합니다.

- `Sidebar`: `hidden md:flex` — md 이상에서만 좌측 사이드바로 표시
- `MobileNav`: `md:hidden` — 모바일에서 Header 아래 가로 스크롤 탭 바로 표시

두 컴포넌트 모두 `src/components/layout/Sidebar.tsx`에서 export합니다.

## 환경변수

`.env.local.example` 참조. 전체 필수 목록:

| 변수 | 설명 |
|------|------|
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth 2.0 클라이언트 |
| `NEXTAUTH_URL` / `NEXTAUTH_SECRET` | NextAuth 설정 |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` / `GOOGLE_PRIVATE_KEY` | Sheets·Drive 서비스 계정 |
| `SPREADSHEET_ID` | Google Sheets 스프레드시트 ID |
| `DRIVE_APPLICATIONS_FOLDER_ID` | 참가신청서 Drive 루트 폴더 ID |
| `DRIVE_BRACKETS_FOLDER_ID` | 대진표 이미지 Drive 루트 폴더 ID |
| `ADMIN_EMAILS` | 관리자 이메일 (콤마 구분) |
| `FORMS_SYNC_SECRET` | Apps Script ↔ `/api/sync/forms` 공유 시크릿 |
| `SPORTS_LIST` | 종목 목록 (콤마 구분, 미설정 시 기본값) |
| `DRIVE_SHARE_DOMAIN` | Drive 파일 공유 도메인 제한 (미설정 시 링크 공유) |
| `NEXT_PUBLIC_IS_DEV` | `"true"` 설정 시 /login 역할 직접 선택 버튼 표시 (개발 전용) |

## E2E 테스트 구조

`e2e/` 디렉터리는 메인 `tsconfig.json`에서 제외되어 있으며 `e2e/tsconfig.json`으로 독립 관리합니다. Playwright는 `npm run dev`를 자동 실행(`webServer`)하므로 별도 서버 기동 불필요합니다.

실제 Google OAuth가 필요한 인증 시나리오는 `npx playwright codegen`으로 세션을 `e2e/.auth/*.json`에 저장한 뒤 `storageState`를 주입해 실행합니다.

API 라우트는 Sheets 미연결 환경에서 빈 배열을 반환하는 fallback이 있어 로컬에서 E2E 테스트 가능합니다 (`20 passed, 1 skipped`가 정상).

## Google Forms 연동

`scripts/apps-script-sync.js`를 Google Apps Script 편집기에 붙여넣고 다음을 교체합니다:
- `FIELD_MAP` — 실제 Forms 질문 ID
- `SYNC_URL` — 배포된 `/api/sync/forms` URL
- `SYNC_SECRET` — `FORMS_SYNC_SECRET` 환경변수와 동일한 값

트리거: 폼 제출 시 `onFormSubmit` 실행으로 설정.

참가교 담당교사가 직접 신청하는 경우 `/teacher/upload` 인앱 폼을 사용합니다. 두 경로 모두 `POST /api/applications`로 수렴합니다.
