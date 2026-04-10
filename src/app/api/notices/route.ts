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
  } catch {
    return NextResponse.json<ApiResponse<Notice[]>>({ ok: true, data: [] });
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

  const body = await request.json() as { sport: string; title: string; content: string };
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
}
