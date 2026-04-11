"use client";

import { signIn } from "next-auth/react";

const ROLES = [
  {
    role: "TEACHER" as const,
    name: "담당교사",
    badge: "TEACHER",
    badgeColor: "bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400",
    borderColor: "border-green-200 dark:border-green-800 hover:border-green-400 dark:hover:border-green-600",
    icon: "🏫",
    desc: "Google 계정으로 로그인하면 자동으로 부여됩니다.",
    items: [
      "전체 종목 대진표 조회 (60초 자동 갱신)",
      "대진표 이미지 다운로드",
      "참가신청서 파일 업로드",
      "종목별 공지사항 확인",
    ],
  },
  {
    role: "MANAGER" as const,
    name: "종목 관리자",
    badge: "MANAGER",
    badgeColor: "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400",
    borderColor: "border-blue-200 dark:border-blue-800 hover:border-blue-400 dark:hover:border-blue-600",
    icon: "📋",
    desc: "전체 관리자가 Google Sheets [역할] 시트에 등록합니다.",
    items: [
      "대진표 생성 (토너먼트·리그전·링크전)",
      "경기 결과 입력 및 자동 순위 계산",
      "대진표 이미지 저장 (Google Drive)",
      "종목별 공지사항 작성·수정·삭제",
    ],
  },
  {
    role: "ADMIN" as const,
    name: "전체 관리자",
    badge: "ADMIN",
    badgeColor: "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400",
    borderColor: "border-purple-200 dark:border-purple-800 hover:border-purple-400 dark:hover:border-purple-600",
    icon: "🔑",
    desc: "서버 환경변수 ADMIN_EMAILS에 이메일을 등록합니다.",
    items: [
      "전체 참가신청 현황 및 통계 조회",
      "참가신청서 서류 확인 처리",
      "종목 관리자(MANAGER) 권한 부여",
      "Google Drive 원본 파일 열람",
    ],
  },
];

const isDev = process.env.NEXT_PUBLIC_IS_DEV === "true";

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M43.611 20.083H42V20H24v8h11.303C33.973 32.22 29.418 35 24 35c-6.075 0-11-4.925-11-11s4.925-11 11-11c2.809 0 5.368 1.063 7.31 2.797l5.657-5.657C33.89 7.332 29.226 5 24 5 12.954 5 4 13.954 4 25s8.954 20 20 20c11.045 0 20-8.954 20-20 0-1.341-.138-2.65-.389-3.917z" fill="#FFC107"/>
      <path d="M6.306 15.69l6.571 4.819C14.655 16.108 19.001 13 24 13c2.809 0 5.368 1.063 7.31 2.797l5.657-5.657C33.89 7.332 29.226 5 24 5 16.318 5 9.656 9.337 6.306 15.69z" fill="#FF3D00"/>
      <path d="M24 45c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 36.091 26.715 37 24 37c-5.399 0-9.947-3.647-11.548-8.571l-6.522 5.025C9.505 40.556 16.227 45 24 45z" fill="#4CAF50"/>
      <path d="M43.611 20.083H42V20H24v8h11.303a11.04 11.04 0 01-3.744 5.153l.003-.002 6.19 5.238C37.773 39.179 44 35 44 25c0-1.341-.138-2.65-.389-3.917z" fill="#1976D2"/>
    </svg>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* 헤더 */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between">
          <a href="/" className="text-base sm:text-lg font-bold text-blue-700 dark:text-blue-400">← 스포츠클럽 축제</a>
          <p className="text-gray-500 dark:text-gray-400 text-sm">관리자 로그인</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 sm:space-y-10">
        {/* Google 로그인 */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 sm:p-8 text-center">
          <p className="text-gray-600 dark:text-gray-300 mb-6 text-sm sm:text-base">
            Google 계정으로 로그인하면 역할에 따라 자동으로 대시보드로 이동합니다.
          </p>
          <button
            onClick={() => signIn("google", { callbackUrl: "/login/redirect" })}
            className="inline-flex items-center justify-center gap-3 px-6 sm:px-8 py-3 border border-gray-300 dark:border-gray-600 rounded-lg text-sm sm:text-base font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <GoogleIcon />
            Google 계정으로 로그인
          </button>
        </div>

        {/* 역할별 안내 + 개발용 로그인 */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200">역할별 기능 안내</h2>
            {isDev && (
              <span className="text-xs bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-400 px-2 py-0.5 rounded-full font-medium">
                개발 모드
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ROLES.map(({ role, name, badge, badgeColor, borderColor, icon, desc, items }) => (
              <div
                key={badge}
                className={`bg-white dark:bg-gray-800 rounded-xl border-2 p-5 transition-colors ${borderColor}`}
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-2xl">{icon}</span>
                  <div>
                    <p className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100">{name}</p>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${badgeColor}`}>
                      {badge}
                    </span>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-3 pb-3 border-b border-gray-100 dark:border-gray-700">{desc}</p>
                <ul className="space-y-1.5 mb-4">
                  {items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                      <span className="text-blue-400 mt-0.5 shrink-0">•</span>
                      {item}
                    </li>
                  ))}
                </ul>

                {isDev && (
                  <button
                    onClick={() =>
                      signIn("dev-role", { role, callbackUrl: "/login/redirect" })
                    }
                    className="w-full mt-1 py-2 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
                  >
                    {name}으로 로그인 (개발용)
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 dark:text-gray-500 pb-6">
          로그인 문제 또는 권한 관련 문의는 대회 운영 담당자에게 연락해주세요.
        </p>
      </div>
    </div>
  );
}
