/**
 * Google Drive 폴더 초기 설정 스크립트
 * 참가신청서·대진표이미지 루트 폴더 생성 후 .env.local 자동 업데이트
 *
 * 실행: node scripts/setup-drive.mjs
 */

import { google } from "googleapis";
import { readFileSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

// ── 환경변수 로드 ─────────────────────────────────────────────────────────────
function loadEnv() {
  const lines = readFileSync(resolve(ROOT, ".env.local"), "utf-8").split("\n");
  const env = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx < 0) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    env[key] = val.replace(/\\n/g, "\n");
  }
  return env;
}

// ── .env.local 특정 키 업데이트 ──────────────────────────────────────────────
function patchEnvLocal(patches) {
  const envPath = resolve(ROOT, ".env.local");
  let content = readFileSync(envPath, "utf-8");
  for (const [key, value] of Object.entries(patches)) {
    content = content.replace(new RegExp(`^${key}=.*$`, "m"), `${key}=${value}`);
  }
  writeFileSync(envPath, content, "utf-8");
}

// ── 폴더 생성 또는 기존 폴더 ID 반환 ─────────────────────────────────────────
async function getOrCreateFolder(drive, name) {
  // 이미 존재하는지 확인
  const res = await drive.files.list({
    q: `name='${name}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: "files(id, name, webViewLink)",
    spaces: "drive",
  });

  if (res.data.files?.length > 0) {
    const f = res.data.files[0];
    console.log(`   이미 존재: ${name} (${f.id})`);
    return f.id;
  }

  // 새로 생성
  const created = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
    },
    fields: "id, name, webViewLink",
  });

  console.log(`   생성 완료: ${name} (${created.data.id})`);
  return created.data.id;
}

// ── 서비스 계정에게 폴더 공유 권한 부여 ──────────────────────────────────────
async function shareWithServiceAccount(drive, fileId, serviceAccountEmail) {
  await drive.permissions.create({
    fileId,
    requestBody: {
      role: "writer",
      type: "user",
      emailAddress: serviceAccountEmail,
    },
    sendNotificationEmail: false,
  });
}

// ── 메인 ─────────────────────────────────────────────────────────────────────
async function main() {
  const env = loadEnv();

  if (!env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !env.GOOGLE_PRIVATE_KEY) {
    console.error("❌ 서비스 계정 정보가 .env.local에 없습니다.");
    process.exit(1);
  }

  // 사용자 OAuth 방식이 아닌 서비스 계정이므로
  // 폴더를 서비스 계정 Drive에 생성 후 → 서비스 계정이 직접 접근
  // 단, 사용자가 열람하려면 별도 공유 필요
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: env.GOOGLE_PRIVATE_KEY,
    },
    scopes: ["https://www.googleapis.com/auth/drive"],
  });

  const drive = google.drive({ version: "v3", auth });

  console.log("📁 Drive 폴더 생성 중...\n");

  // 루트 폴더 2개 생성
  const FOLDERS = [
    { name: "스포츠대진표_참가신청서", envKey: "DRIVE_APPLICATIONS_FOLDER_ID" },
    { name: "스포츠대진표_대진표이미지", envKey: "DRIVE_BRACKETS_FOLDER_ID" },
  ];

  const results = {};

  for (const folder of FOLDERS) {
    process.stdout.write(`  [${folder.name}] `);
    try {
      const folderId = await getOrCreateFolder(drive, folder.name);
      results[folder.envKey] = folderId;
    } catch (e) {
      console.error(`\n❌ 폴더 생성 실패 (${folder.name}):`, e.message);
      // Drive 할당량 초과 문제 안내
      if (e.message?.includes("storageQuota")) {
        console.error("   → 서비스 계정의 Drive 저장공간이 가득 찼습니다.");
        console.error("   → 아래 '수동 생성' 방법을 참고하세요.");
      }
      process.exit(1);
    }
  }

  // .env.local 업데이트
  patchEnvLocal(results);
  console.log("\n⚙️  .env.local 업데이트 완료");
  console.log(`   DRIVE_APPLICATIONS_FOLDER_ID=${results["DRIVE_APPLICATIONS_FOLDER_ID"]}`);
  console.log(`   DRIVE_BRACKETS_FOLDER_ID=${results["DRIVE_BRACKETS_FOLDER_ID"]}`);

  console.log("\n🎉 완료!");
  console.log("\n⚠️  폴더가 서비스 계정 소유의 Drive에 생성되었습니다.");
  console.log("   본인 Google Drive에서 열람하려면 각 폴더를 공유받아야 합니다.");
  console.log("   (앱 동작에는 영향 없음 — 서비스 계정이 직접 파일을 읽고 씁니다)");
}

main().catch((err) => {
  console.error("\n❌ 오류:", err.message ?? err);

  if (err.message?.includes("storageQuota") || err.message?.includes("quota")) {
    console.error("\n📌 서비스 계정 Drive 할당량 초과 — 수동 생성 방법:");
    console.error("   1. drive.google.com 에서 폴더 2개 직접 생성");
    console.error("      · 스포츠대진표_참가신청서");
    console.error("      · 스포츠대진표_대진표이미지");
    console.error("   2. 각 폴더 → 공유 → 서비스 계정 이메일을 편집자로 추가:");
    console.error("      sports-bracket-server@sports-bracket-492921.iam.gserviceaccount.com");
    console.error("   3. 폴더 URL의 ID를 복사해서 알려주시면 .env.local에 직접 입력해드립니다.");
    console.error("      https://drive.google.com/drive/folders/[여기가 폴더ID]");
  }

  process.exit(1);
});
