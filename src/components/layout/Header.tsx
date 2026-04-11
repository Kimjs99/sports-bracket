"use client";

import { signOut, useSession } from "next-auth/react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  const { data: session } = useSession();

  return (
    <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
      <h1 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">{title}</h1>
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <ThemeToggle />
        {session?.user?.email && (
          <span className="hidden lg:inline text-xs text-gray-500 dark:text-gray-400 truncate max-w-[180px]">
            {session.user.email}
          </span>
        )}
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="text-xs text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors whitespace-nowrap"
        >
          로그아웃
        </button>
      </div>
    </header>
  );
}
