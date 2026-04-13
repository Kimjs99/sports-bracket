/**
 * E2E — 인증·역할별 접근 제어 (E-1 담당 시나리오)
 *
 * 실제 Google OAuth는 Playwright에서 자동화 불가.
 * 테스트용 NextAuth mock session을 활용하거나
 * NEXTAUTH_URL, NEXTAUTH_SECRET 설정 후 수동 로그인 세션 쿠키를 주입하는 방식으로 실행.
 *
 * 아래 테스트는 미인증 상태의 라우트 보호(리다이렉트)와
 * /login 페이지 렌더링을 검증한다.
 */
import { test, expect } from "@playwright/test";

test.describe("미인증 상태 라우트 보호", () => {
  test("미인증 → /admin 접근 시 /login으로 리다이렉트", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/login|\/api\/auth\/error/);
  });

  test("미인증 → /manager 접근 시 /login으로 리다이렉트", async ({ page }) => {
    await page.goto("/manager/setup");
    await expect(page).toHaveURL(/\/login|\/api\/auth\/error/);
  });

  test("미인증 → /teacher 접근 시 /login으로 리다이렉트", async ({ page }) => {
    await page.goto("/teacher/dashboard");
    await expect(page).toHaveURL(/\/login|\/api\/auth\/error/);
  });

  test("/login 페이지 Google 로그인 버튼 렌더링", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("button", { name: /Google/i })).toBeVisible();
  });

  test("/help 페이지는 미인증 접근 허용", async ({ page }) => {
    await page.goto("/help");
    await expect(page).toHaveURL(/\/help/);
    await expect(page.getByRole("heading", { name: "사용 안내" })).toBeVisible();
  });
});
