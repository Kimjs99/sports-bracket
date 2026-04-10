/**
 * E2E — 담당교사 화면 및 파일 업로드 (E-4 × E-6 협업 시나리오)
 */
import { test, expect } from "@playwright/test";

test.describe("담당교사 라우트 보호", () => {
  test("미인증 → /teacher/dashboard 접근 시 /login 리다이렉트", async ({ page }) => {
    await page.goto("/teacher/dashboard");
    await expect(page).toHaveURL(/\/login|\/api\/auth\/error/);
  });

  test("미인증 → /teacher/upload 접근 시 /login 리다이렉트", async ({ page }) => {
    await page.goto("/teacher/upload");
    await expect(page).toHaveURL(/\/login|\/api\/auth\/error/);
  });
});

test.describe("파일 업로드 API 계약 검증", () => {
  test("인증 없이 파일 업로드 → 401/403 반환", async ({ request }) => {
    const res = await request.post("/api/attachments/upload", {
      multipart: {
        file: {
          name: "test.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("dummy"),
        },
        sport: "축구",
        schoolName: "테스트중학교",
      },
    });
    expect([401, 403]).toContain(res.status());
  });
});

test.describe("반응형 레이아웃 — /help 페이지", () => {
  test("모바일(360px) 뷰포트에서 사용 안내 페이지 정상 렌더링", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/help");
    await expect(page.getByRole("heading", { name: "사용 안내" })).toBeVisible();
  });

  test("데스크탑(1440px) 뷰포트에서 사용 안내 페이지 정상 렌더링", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/help");
    await expect(page.getByRole("heading", { name: "사용 안내" })).toBeVisible();
  });
});
