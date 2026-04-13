/**
 * E2E — Forms 동기화 엔드포인트 보안 (E-2 × E-6 협업 시나리오)
 *
 * /api/sync/forms 는 Google Apps Script에서 호출.
 * X-Sync-Secret 헤더 검증 로직을 확인한다.
 */
import { test, expect } from "@playwright/test";

test.describe("Forms 동기화 엔드포인트 보안", () => {
  const VALID_PAYLOAD = {
    submission_id: "TEST_001",
    submitted_at: "2026-05-01 10:00",
    school_level: "중학교",
    school_name: "테스트중학교",
    sport: "축구",
    teacher_name: "홍길동",
    teacher_email: "test@school.kr",
    team_count: 1,
  };

  test("시크릿 헤더 미포함 요청 → 401 반환", async ({ request }) => {
    const res = await request.post("/api/sync/forms", {
      data: VALID_PAYLOAD,
    });
    expect(res.status()).toBe(401);
    const json = await res.json();
    expect(json.ok).toBe(false);
  });

  test("잘못된 시크릿 헤더 → 401 반환", async ({ request }) => {
    const res = await request.post("/api/sync/forms", {
      headers: { "X-Sync-Secret": "WRONG_SECRET" },
      data: VALID_PAYLOAD,
    });
    expect(res.status()).toBe(401);
    const json = await res.json();
    expect(json.ok).toBe(false);
  });

  test("필수 필드 누락 요청 → 400 반환 (시크릿 정상, FORMS_SYNC_SECRET 설정 시)", async ({ request }) => {
    const secret = process.env.FORMS_SYNC_SECRET;
    if (!secret) {
      // 로컬 개발 환경에서 FORMS_SYNC_SECRET 미설정 시 스킵
      test.skip();
      return;
    }
    const res = await request.post("/api/sync/forms", {
      headers: { "X-Sync-Secret": secret },
      data: { sport: "축구" }, // 필수 필드 누락
    });
    expect(res.status()).toBe(400);
  });
});
