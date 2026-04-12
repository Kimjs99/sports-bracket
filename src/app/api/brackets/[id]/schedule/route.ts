/**
 * PATCH /api/brackets/[id]/schedule — 대진 일정(날짜·시간·장소) 수정 (MANAGER)
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { updateBracketSchedule } from "@/lib/google/sheets";
import type { ApiResponse } from "@/types";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "MANAGER" && session.user.role !== "ADMIN")) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json() as {
      eventDate?: string;
      eventTime?: string;
      venue?: string;
    };

    await updateBracketSchedule(params.id, {
      eventDate: body.eventDate ?? "",
      eventTime: body.eventTime ?? "",
      venue: body.venue ?? "",
    });

    return NextResponse.json<ApiResponse<{ ok: true }>>({ ok: true, data: { ok: true } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}
