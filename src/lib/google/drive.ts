/**
 * E-2: Google Drive API 래퍼 (DriveClient)
 * 서비스 계정 자격증명으로 인증. 폴더 관리 및 파일 업로드/다운로드 URL 제공.
 */
import { google } from "googleapis";
import { Readable } from "stream";
import type { drive_v3 } from "googleapis";

/**
 * Drive 파일 공유 권한 생성
 * DRIVE_SHARE_DOMAIN 환경변수가 설정된 경우 해당 도메인으로 제한, 미설정 시 anyone(링크 공유)
 */
async function grantReadPermission(drive: drive_v3.Drive, fileId: string): Promise<void> {
  const domain = process.env.DRIVE_SHARE_DOMAIN;
  const requestBody: drive_v3.Schema$Permission = domain
    ? { role: "reader", type: "domain", domain }
    : { role: "reader", type: "anyone" };
  await drive.permissions.create({
    fileId,
    requestBody,
    supportsAllDrives: true,  // 공유 드라이브 파일 권한 설정 지원
  });
}

function getAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/drive.file"],
  });
}

function getDriveClient() {
  return google.drive({ version: "v3", auth: getAuth() });
}

// ===================================================
// 폴더 유틸리티
// ===================================================

/**
 * 부모 폴더 내에서 이름으로 폴더를 찾거나 생성
 */
export async function getOrCreateFolder(name: string, parentId: string): Promise<string> {
  const drive = getDriveClient();
  const res = await drive.files.list({
    q: `name='${name}' and mimeType='application/vnd.google-apps.folder' and '${parentId}' in parents and trashed=false`,
    fields: "files(id, name)",
    spaces: "drive",
    includeItemsFromAllDrives: true,  // 공유 드라이브 포함 검색
    supportsAllDrives: true,
  });
  const existing = res.data.files?.[0];
  if (existing?.id) return existing.id;

  const created = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId],
    },
    fields: "id",
    supportsAllDrives: true,  // 공유 드라이브에 폴더 생성 지원
  });
  return created.data.id!;
}

/**
 * 폴더 내 파일 목록 조회
 */
export async function listFiles(folderId: string): Promise<{ id: string; name: string; webViewLink: string }[]> {
  const drive = getDriveClient();
  const res = await drive.files.list({
    q: `'${folderId}' in parents and trashed=false`,
    fields: "files(id, name, webViewLink)",
    orderBy: "createdTime desc",
    includeItemsFromAllDrives: true,
    supportsAllDrives: true,
  });
  return (res.data.files ?? []).map((f) => ({
    id: f.id!,
    name: f.name!,
    webViewLink: f.webViewLink ?? "",
  }));
}

// ===================================================
// 파일 업로드
// ===================================================

/**
 * 참가신청서 업로드
 * @param fileBuffer 파일 버퍼
 * @param fileName 저장 파일명 (예: 20260501_○○중학교_참가신청서.pdf)
 * @param mimeType MIME 타입
 * @param sport 종목명 (폴더 분류용)
 * @returns 공유 링크 URL
 */
export async function uploadApplicationDoc(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  sport: string
): Promise<string> {
  const drive = getDriveClient();
  const rootId = process.env.DRIVE_APPLICATIONS_FOLDER_ID!;
  const sportFolderId = await getOrCreateFolder(sport, rootId);

  const res = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [sportFolderId],
    },
    media: {
      mimeType,
      body: Readable.from(fileBuffer),
    },
    fields: "id, webViewLink",
    supportsAllDrives: true,  // 공유 드라이브 업로드 지원
  });

  const fileId = res.data.id!;
  await grantReadPermission(drive, fileId);

  return res.data.webViewLink ?? `https://drive.google.com/file/d/${fileId}/view`;
}

/**
 * 대진표 이미지 업로드
 * @param pngBuffer PNG 버퍼
 * @param fileName 저장 파일명 (예: 20260501_축구_중학교_대진표.png)
 * @param sport 종목명
 * @returns 공유 링크 URL
 */
export async function uploadBracketImage(
  pngBuffer: Buffer,
  fileName: string,
  sport: string
): Promise<string> {
  const drive = getDriveClient();
  const rootId = process.env.DRIVE_BRACKETS_FOLDER_ID!;
  const sportFolderId = await getOrCreateFolder(sport, rootId);

  const res = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [sportFolderId],
    },
    media: {
      mimeType: "image/png",
      body: Readable.from(pngBuffer),
    },
    fields: "id, webViewLink",
    supportsAllDrives: true,  // 공유 드라이브 업로드 지원
  });

  const fileId = res.data.id!;
  await grantReadPermission(drive, fileId);

  return res.data.webViewLink ?? `https://drive.google.com/file/d/${fileId}/view`;
}
