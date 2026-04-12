/**
 * POST /api/attachments/upload — 참가신청서 업로드 (TEACHER)
 * - PDF·JPG·PNG 허용, 10MB 제한
 * - Drive 종목별 폴더에 저장 후 공유 링크 반환
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { uploadApplicationDoc } from "@/lib/google/drive";
import type { ApiResponse } from "@/types";

const ALLOWED_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "TEACHER") {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "권한이 없습니다." },
      { status: 403 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json<ApiResponse<never>>(
      { ok: false, message: "multipart/form-data 형식으로 전송하세요." },
      { status: 400 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const sport = formData.get("sport") as string | null;
    const schoolName = formData.get("schoolName") as string | null;

    if (!file || !sport || !schoolName) {
      return NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "file, sport, schoolName 필드가 필요합니다." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "PDF, JPG, PNG 파일만 업로드 가능합니다." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json<ApiResponse<never>>(
        { ok: false, message: "파일 크기는 10MB를 초과할 수 없습니다." },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop() ?? "pdf";
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const fileName = `${date}_${schoolName}_참가신청서.${ext}`;

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileUrl = await uploadApplicationDoc(buffer, fileName, file.type, sport);

    return NextResponse.json<ApiResponse<{ url: string }>>(
      { ok: true, data: { url: fileUrl } },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "파일 업로드 중 오류가 발생했습니다.";
    return NextResponse.json<ApiResponse<never>>({ ok: false, message }, { status: 500 });
  }
}
