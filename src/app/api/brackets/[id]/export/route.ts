/**
 * POST /api/brackets/[id]/export — 대진표 이미지 생성(Puppeteer)·Drive 저장 (MANAGER)
 * 1. Sheets에서 대진표 조회
 * 2. HTML 렌더링 → Puppeteer PNG 생성
 * 3. Drive 업로드
 * 4. Sheets image_url 컬럼 갱신
 * 5. 공유 링크 반환
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getBracketById, updateBracketImageUrl } from "@/lib/google/sheets";
import { uploadBracketImage } from "@/lib/google/drive";
import { renderToPng } from "@/lib/puppeteer";
import { bracketToHtml } from "@/lib/bracket/toHtml";
import type { ApiResponse } from "@/types";

// Puppeteer/Chromium 기동 시간을 고려한 함수 최대 실행 시간 (Vercel 유료: 60s, 무료: 10s)
export const maxDuration = 60;

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "MANAGER" && session.user.role !== "ADMIN")) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  try {
    const bracket = await getBracketById(params.id);
    if (!bracket) {
      return NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "대진표를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const title = `${bracket.sport} ${bracket.schoolLevel} 대진표`;
    const html = bracketToHtml(bracket.bracketData, title);
    const pngBuffer = await renderToPng(html);

    const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const fileName = `${date}_${bracket.sport}_${bracket.schoolLevel}_대진표.png`;
    const imageUrl = await uploadBracketImage(pngBuffer, fileName, bracket.sport);

    await updateBracketImageUrl(params.id, imageUrl);

    return NextResponse.json<ApiResponse<{ imageUrl: string }>>(
      { ok: true, data: { imageUrl } },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "이미지 생성 중 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}
