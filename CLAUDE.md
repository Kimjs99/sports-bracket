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

# E2E 테스트 (설치 후 실행)
npm install && npx playwright install chromium
npm run test:e2e         # 전체 실행
npm run test:e2e:ui      # UI 모드
npx playwright test e2e/auth.spec.ts   # 단일 파일 실행
```

`.env.local.example`을 복사해 `.env.local`에 환경변수를 설정해야 `npm run dev`가 정상 동작합니다.

## 아키텍처 개요

Next.js 14 App Router 기반. 데이터베이스 없이 **Google Sheets를 유일한 데이터 저장소**로 사용합니다.

### 요청 흐름

```
브라우저 → middleware.ts (역할 검사) → App Router Page
                                      → API Route → lib/google/sheets.ts (Sheets)
                                                  → lib/google/drive.ts  (Drive)
```

### 역할 · 라우트 대응

| 역할 | 라우트 prefix | 권한 부여 방식 |
|------|--------------|----------------|
| `ADMIN` | `/admin` | `ADMIN_EMAILS` 환경변수 |
| `MANAGER` | `/manager` | Sheets [역할] 시트 B열 |
| `TEACHER` | `/teacher` | 위 두 조건 미해당 시 기본값 |

`middleware.ts`의 `ROUTE_ROLES` 맵에서 prefix → 허용 역할 배열로 관리합니다. 역할은 JWT 최초 발급 시(`jwt` 콜백) 한 번 결정되고 5분 TTL 캐시(`_managerCache`)를 사용합니다. Sheets 미연결 환경(로컬 개발)에서는 자동으로 `TEACHER`로 fallback됩니다.

### 데이터 레이어 핵심 규칙

- `[대진표]` 시트의 `bracket_data` JSON — **읽기 전용 초기 구조 캐시**. 경기 결과를 여기에 쓰지 않습니다.
- 경기 점수·승패·순위의 원본은 항상 `[경기결과]` 시트입니다.
- 대진표 목록 조회는 `/api/brackets?sport=&level=` 쿼리 파라미터 방식. `/api/brackets/[id]`와 같은 레벨 dynamic segment 충돌을 피하기 위한 설계입니다.

### 대진표 엔진 (`src/lib/bracket/`)

세 파일이 독립적이며 `index.ts`에서 일괄 re-export합니다.

- `tournament.ts` — `generateTournament` / `updateTournamentResult`
  - `nextPow2`로 슬롯 수 계산 후 bye 삽입, 전 라운드 슬롯 사전 생성
  - 결과 입력 시 `Math.floor(matchIdx/2)` 슬롯에 winner 진출
- `league.ts` — `generateLeague` / `computeStandings`
  - Berger 테이블 라운드 로빈. `Array.from(map.values())` 사용 필수 (ES target 제약)
  - 순위: 승점 → 득실차 → 득점 → 상대전적
- `link.ts` — `generateLink`
  - 팀을 라운드 로빈으로 조 편성 후 각 조에 `generateLeague` 호출

### 이미지 내보내기 (`src/lib/puppeteer.ts`, `src/lib/bracket/toHtml.ts`)

Vercel 서버리스에서 `VERCEL_ENV` 감지 후 `@sparticuz/chromium` 사용, 로컬에서는 시스템 Chrome 사용. `next.config.mjs`의 `serverComponentsExternalPackages` 설정이 필수입니다. `toHtml.ts`가 대진표를 self-contained HTML로 변환하고 `renderToPng()`가 `#bracket-container` 엘리먼트를 캡처합니다.

### Forms 동기화 (`/api/sync/forms`)

Google Apps Script가 `X-Sync-Secret` 헤더와 함께 호출합니다. NextAuth 세션이 없으므로 `requireSessionAndOrigin()` 대신 시크릿 헤더 단독 검증을 사용합니다. `FORMS_SYNC_SECRET` 환경변수와 일치해야 합니다.

### Mutating API 보호 패턴

상태 변경 API 라우트는 `lib/csrf.ts`의 `requireSessionAndOrigin()`을 호출해 Origin 헤더 + 세션을 동시에 검증합니다. `/api/sync/forms`는 예외(시크릿 헤더 방식).

## 환경변수

`.env.local.example` 참조. Drive 파일 공유 범위를 특정 도메인으로 제한하려면 `DRIVE_SHARE_DOMAIN=school.kr`을 설정합니다. 미설정 시 링크 공유(anyone)로 동작합니다.

## E2E 테스트 구조

`e2e/` 디렉터리는 메인 `tsconfig.json`에서 제외되어 있으며 `e2e/tsconfig.json`으로 독립 관리합니다. 실제 Google OAuth가 필요한 인증 시나리오는 `npx playwright codegen`으로 세션을 `e2e/.auth/*.json`에 저장한 뒤 `storageState`를 주입해 실행합니다.

## Google Forms 연동

`scripts/apps-script-sync.js`를 Google Apps Script 편집기에 붙여넣고 다음을 교체합니다:
- `FIELD_MAP` — 실제 Forms 질문 ID
- `SYNC_URL` — 배포된 `/api/sync/forms` URL
- `SYNC_SECRET` — `FORMS_SYNC_SECRET` 환경변수와 동일한 값

트리거: 폼 제출 시 `onFormSubmit` 실행으로 설정.
