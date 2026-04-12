"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import type { UserRole } from "@/types";

const ROLE_DASHBOARD: Record<UserRole, string> = {
  ADMIN: "/admin/dashboard",
  MANAGER: "/manager/bracket/create",
  TEACHER: "/teacher/dashboard",
};

const ROLE_LABEL: Record<UserRole, string> = {
  ADMIN: "전체 관리자",
  MANAGER: "종목 관리자",
  TEACHER: "담당교사",
};

export function PublicHeader({ fullWidth = false }: { fullWidth?: boolean }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const isLoading = status === "loading";

  const role = session?.user?.role as UserRole | undefined;
  const dashboardHref = role ? ROLE_DASHBOARD[role] : null;

  return (
    <header className="sticky top-0 z-40 glass-header shrink-0">
      <div className={`${fullWidth ? "px-4 sm:px-6" : "max-w-4xl mx-auto px-4 sm:px-6"} h-14 sm:h-16 flex items-center justify-between gap-3`}>
        {/* 로고 */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="text-base sm:text-lg font-bold text-gray-800 dark:text-gray-100">🏆 스포츠클럽 축제</span>
          <span className="hidden sm:inline text-xs text-gray-400 dark:text-gray-500 font-normal">대진표 플랫폼</span>
        </Link>

        {/* 우측 */}
        <div className="flex items-center gap-2">
          <ThemeToggle />

          {isLoading ? (
            <div className="h-8 w-20 bg-stone-200/60 dark:bg-stone-700/40 rounded-lg animate-pulse" />
          ) : session ? (
            <>
              {role && (
                <span className="hidden sm:inline text-xs text-gray-600 dark:text-gray-400 glass-btn px-2.5 py-1 rounded-full">
                  {ROLE_LABEL[role]}
                </span>
              )}
              {dashboardHref && (
                <Link
                  href={dashboardHref}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium rounded-lg transition-colors"
                >
                  내 대시보드 →
                </Link>
              )}
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="px-3 py-1.5 glass-btn text-gray-600 dark:text-gray-300 text-xs font-medium rounded-lg"
              >
                로그아웃
              </button>
            </>
          ) : (
            <button
              onClick={() => router.push("/login")}
              className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
            >
              🔐 로그인
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
