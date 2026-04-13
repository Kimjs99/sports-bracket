"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import type { UserRole } from "@/types";

const NAV_ITEMS: Record<UserRole, { href: string; label: string; emoji: string }[]> = {
  ADMIN: [
    { href: "/admin/dashboard",    label: "참가 현황",  emoji: "📊" },
    { href: "/admin/applications", label: "신청서 확인", emoji: "📋" },
    { href: "/admin/codes",        label: "코드 관리",  emoji: "🔑" },
  ],
  MANAGER: [
    { href: "/manager/bracket/create", label: "대진표 생성", emoji: "🏆" },
    { href: "/manager/notices",        label: "공지 관리",  emoji: "📢" },
  ],
  TEACHER: [
    { href: "/teacher/dashboard", label: "대진표 조회", emoji: "🔍" },
    { href: "/teacher/upload",    label: "참가신청",   emoji: "📤" },
  ],
};

function useNavItems() {
  const { data: session } = useSession();
  const role = (session?.user?.role ?? "TEACHER") as UserRole;
  return { items: NAV_ITEMS[role] ?? [], role };
}

export function Sidebar() {
  const pathname = usePathname();
  const { items, role } = useNavItems();

  return (
    <aside className="hidden md:flex w-56 glass-sidebar flex-col">
      <div className="px-6 py-5 border-b border-black/10 dark:border-white/10">
        <Link href="/" className="font-bold text-amber-700 dark:text-amber-400 text-sm hover:opacity-80">
          🏆 스포츠클럽 축제
        </Link>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{role}</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {items.map(({ href, label, emoji }) => {
          const active = pathname === href || (href !== "/manager/bracket/create" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-amber-600 text-white shadow-sm"
                  : "text-gray-700 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              <span>{emoji}</span>
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="px-6 py-4 border-t border-black/10 dark:border-white/10">
        <Link href="/" className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">
          ← 공개 대시보드
        </Link>
      </div>
    </aside>
  );
}

/** 모바일 전용 하단 탭 바 */
export function MobileNav() {
  const pathname = usePathname();
  const { items } = useNavItems();

  return (
    <nav className="md:hidden flex items-center gap-1 glass-header px-3 py-2 overflow-x-auto">
      {items.map(({ href, label, emoji }) => {
        const active = pathname === href || (href !== "/manager/bracket/create" && pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              active
                ? "bg-amber-600 text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/5"
            }`}
          >
            <span>{emoji}</span>
            {label}
          </Link>
        );
      })}
      <Link
        href="/"
        className="shrink-0 ml-auto px-4 py-2 rounded-lg text-sm text-gray-400 dark:text-gray-500 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
      >
        🏠 홈
      </Link>
    </nav>
  );
}
