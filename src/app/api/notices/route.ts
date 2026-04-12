/**
 * GET  /api/notices?sport=축구 — 공지 목록 (ALL)
 * POST /api/notices            — 공지 작성 (MANAGER)
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getNotices, appendNotice } from "@/lib/google/sheets";
import type { ApiResponse, Notice } from "@/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sport = searchParams.get("sport");
  if (!sport) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "sport 파라미터가 필요합니다." },
      { status: 400 }
    );
  }
  try {
    const notices = await getNotices(sport);
    return NextResponse.json<ApiResponse<Notice[]>>({ ok: true, data: notices });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json() as { sport: string; title: string; content: string };
    if (!body.sport || !body.title || !body.content) {
      return NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "sport, title, content 필드가 필요합니다." },
        { status: 400 }
      );
    }
    const noticeId = await appendNotice({
      sport: body.sport,
      title: body.title,
      content: body.content,
      author: session.user.email ?? "unknown",
    });
    return NextResponse.json<ApiResponse<{ noticeId: string }>>(
      { ok: true, data: { noticeId } },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}
