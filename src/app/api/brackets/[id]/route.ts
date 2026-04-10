/**
 * GET /api/brackets/[id] — 대진표 단건 조회 (ALL)
 */
import { NextResponse } from "next/server";
import { getBracketById } from "@/lib/google/sheets";
import type { ApiResponse, Bracket } from "@/types";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const bracket = await getBracketById(params.id);
  if (!bracket) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: `대진표를 찾을 수 없습니다: ${params.id}` },
      { status: 404 }
    );
  }
  return NextResponse.json<ApiResponse<Bracket>>({ ok: true, data: bracket });
}
