/**
 * Vercel 서버리스 환경에서 Puppeteer를 실행하기 위한 유틸리티
 *
 * 로컬 개발: puppeteer-core + 시스템 Chrome
 * Vercel 프로덕션: puppeteer-core + @sparticuz/chromium (Lambda 호환 빌드)
 */
import type { Browser } from "puppeteer-core";

let _browser: Browser | null = null;

export async function getBrowser(): Promise<Browser> {
  if (_browser) return _browser;

  const puppeteer = await import("puppeteer-core");

  if (process.env.VERCEL_ENV) {
    // Vercel 환경: @sparticuz/chromium 사용
    const chromium = await import("@sparticuz/chromium");
    _browser = await puppeteer.default.launch({
      args: chromium.default.args,
      // @sparticuz/chromium v130+는 defaultViewport를 별도 제공하지 않음
      defaultViewport: { width: 1200, height: 800 },
      executablePath: await chromium.default.executablePath(),
      headless: true,
    });
  } else {
    // 로컬 개발: 시스템 Chrome 사용
    _browser = await puppeteer.default.launch({
      executablePath:
        process.platform === "win32"
          ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
          : process.platform === "darwin"
          ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
          : "/usr/bin/google-chrome",
      headless: true,
    });
  }

  return _browser;
}

/**
 * 브래킷 뷰어 HTML을 PNG로 렌더링
 * @param html 렌더링할 HTML 문자열
 * @returns PNG Buffer
 */
export async function renderToPng(html: string): Promise<Buffer> {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 2 });
    await page.setContent(html, { waitUntil: "networkidle0" });

    // 대진표 컨테이너만 캡처
    const element = await page.$("#bracket-container");
    if (!element) {
      throw new Error("대진표 컨테이너(#bracket-container)를 찾을 수 없습니다.");
    }

    const screenshot = await element.screenshot({ type: "png" });
    return Buffer.from(screenshot);
  } finally {
    await page.close();
  }
}
