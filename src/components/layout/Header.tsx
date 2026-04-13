"use client";

import { signOut, useSession } from "next-auth/react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  const { data: session } = useSession();

  return (
    <header className="glass-header px-4 sm:px-6 py-3 flex items-center justify-between gap-3 sticky top-0 z-30">
      <h1 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">{title}</h1>
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <ThemeToggle />
        {session?.user?.email && (
          <span className="hidden lg:inline text-xs text-gray-500 dark:text-gray-400 bg-black/5 dark:bg-white/5 px-2 py-1 rounded-full truncate max-w-[180px]">
            {session.user.email}
          </span>
        )}
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="text-xs font-medium text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap border border-red-100 dark:border-red-900/40"
        >
          🚪 로그아웃
        </button>
      </div>
    </header>
  );
}
