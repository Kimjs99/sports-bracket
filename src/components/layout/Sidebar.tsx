"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import type { UserRole } from "@/types";

const NAV_ITEMS: Record<UserRole, { href: string; label: string }[]> = {
  ADMIN: [
    { href: "/admin/dashboard", label: "참가 현황" },
    { href: "/admin/applications", label: "신청서 확인" },
  ],
  MANAGER: [
    { href: "/manager/setup", label: "종목 선택" },
    { href: "/manager/notices", label: "공지 관리" },
  ],
  TEACHER: [
    { href: "/teacher/dashboard", label: "대진표 조회" },
    { href: "/teacher/upload", label: "신청서 업로드" },
  ],
};

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = session?.user?.role ?? "TEACHER";
  const items = NAV_ITEMS[role] ?? [];

  return (
    <aside className="w-56 bg-white border-r border-gray-200 flex flex-col">
      <div className="px-6 py-5 border-b border-gray-100">
        <span className="font-bold text-blue-700 text-sm">스포츠클럽 축제</span>
        <p className="text-xs text-gray-400 mt-0.5">{role}</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {items.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              pathname.startsWith(href)
                ? "bg-blue-50 text-blue-700"
                : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="px-6 py-4 border-t border-gray-100">
        <Link href="/help" className="text-xs text-gray-400 hover:text-gray-600">
          도움말
        </Link>
      </div>
    </aside>
  );
}
