/**
 * PUT    /api/notices/[id] — 공지 수정 (MANAGER)
 * DELETE /api/notices/[id] — 공지 삭제 (MANAGER)
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { updateNotice, deleteNotice } from "@/lib/google/sheets";
import type { ApiResponse } from "@/types";

async function requireManager() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") return null;
  return session;
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  if (!(await requireManager())) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }
  try {
    const body = await request.json() as { title?: string; content?: string };
    await updateNotice(params.id, body);
    return NextResponse.json<ApiResponse<null>>({ ok: true, data: null });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  if (!(await requireManager())) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }
  try {
    await deleteNotice(params.id);
    return NextResponse.json<ApiResponse<null>>({ ok: true, data: null });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}
