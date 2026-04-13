/**
 * E2E — 대진표 생성·결과 입력 (E-3 × E-4 협업 시나리오)
 *
 * 전제: MANAGER 세션 쿠키가 주입된 상태.
 * 실환경 테스트 시 아래 storageState 경로에 인증된 세션을 저장 후 실행:
 *   npx playwright codegen http://localhost:3000/login --save-storage=e2e/.auth/manager.json
 */
import { test, expect } from "@playwright/test";

// 인증 세션 주입 — 실환경에서 주석 해제
// test.use({ storageState: "e2e/.auth/manager.json" });

test.describe("대진표 생성 폼 UI 검증 (비인증 — 리다이렉트 확인)", () => {
  test("미인증 → /manager/bracket/create 접근 시 /login 리다이렉트", async ({ page }) => {
    await page.goto("/manager/bracket/create");
    await expect(page).toHaveURL(/\/login|\/api\/auth\/error/);
  });
});

test.describe("대진표 생성 API 계약 검증", () => {
  test("POST /api/brackets — 인증 없이 요청 시 401/403 반환", async ({ request }) => {
    const res = await request.post("/api/brackets", {
      data: {
        sport: "축구",
        schoolLevel: "중학교",
        bracketType: "tournament",
        teams: ["A팀", "B팀", "C팀", "D팀"],
      },
    });
    expect([401, 403]).toContain(res.status());
  });

  test("GET /api/brackets — 인증 없이 요청 허용 (공개 조회)", async ({ request }) => {
    const res = await request.get("/api/brackets?sport=축구&level=중학교");
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json).toHaveProperty("ok");
  });

  test("GET /api/sports — 종목 목록 반환", async ({ request }) => {
    const res = await request.get("/api/sports");
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(Array.isArray(json.data)).toBe(true);
    expect(json.data.length).toBeGreaterThan(0);
  });

  test("GET /api/schools — 쿼리 파라미터 없이 요청", async ({ request }) => {
    const res = await request.get("/api/schools");
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json).toHaveProperty("ok");
  });

  test("PATCH /api/brackets/:id/result — 인증 없이 요청 시 401/403 반환", async ({ request }) => {
    const res = await request.patch("/api/brackets/DUMMY_ID/result", {
      data: { matchId: "M_000", scoreA: 2, scoreB: 1 },
    });
    expect([401, 403]).toContain(res.status());
  });
});

test.describe("공지 API 계약 검증", () => {
  test("GET /api/notices — 인증 없이 공지 목록 조회 허용", async ({ request }) => {
    const res = await request.get("/api/notices?sport=축구");
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json).toHaveProperty("ok");
  });

  test("POST /api/notices — 인증 없이 작성 시 401/403", async ({ request }) => {
    const res = await request.post("/api/notices", {
      data: { sport: "축구", title: "테스트", content: "내용" },
    });
    expect([401, 403]).toContain(res.status());
  });
});
