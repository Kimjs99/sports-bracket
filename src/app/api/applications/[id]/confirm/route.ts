/**
 * PATCH /api/applications/[id]/confirm — 서류 확인 처리 (ADMIN)
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { confirmApplication } from "@/lib/google/sheets";
import type { ApiResponse } from "@/types";

export async function PATCH(_request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  try {
    await confirmApplication(params.id);
    return NextResponse.json<ApiResponse<{ ok: true }>>({ ok: true, data: { ok: true } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "서버 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}
