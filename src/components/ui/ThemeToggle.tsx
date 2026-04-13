"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

type ThemeOption = "light" | "dark" | "system";

const OPTIONS: { value: ThemeOption; label: string; icon: string }[] = [
  { value: "light",  label: "라이트", icon: "☀️" },
  { value: "dark",   label: "다크",   icon: "🌙" },
  { value: "system", label: "자동",   icon: "💻" },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // 하이드레이션 불일치 방지 — 마운트 후에만 렌더
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="w-[108px] h-8 rounded-lg bg-gray-100 dark:bg-gray-800 animate-pulse" />;

  return (
    <div className="flex items-center rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
      {OPTIONS.map(({ value, label, icon }) => (
        <button
          key={value}
          onClick={() => setTheme(value)}
          title={label}
          className={`flex items-center gap-1 px-2.5 py-1.5 transition-colors ${
            theme === value
              ? "bg-blue-600 text-white"
              : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
          }`}
        >
          <span>{icon}</span>
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
