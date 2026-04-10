"use client";

import { useRouter } from "next/navigation";
import { SchoolSportSelector } from "@/components/bracket/SchoolSportSelector";
import type { School, Sport } from "@/types";

export default function ManagerSetupPage() {
  const router = useRouter();

  function handleSelect(school: School, sport: Sport) {
    router.push(
      `/manager/bracket/create?school=${encodeURIComponent(school.name)}&level=${encodeURIComponent(school.level)}&sport=${encodeURIComponent(sport.name)}`
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">학교 · 종목 선택</h2>
        <p className="text-sm text-gray-500 mt-1">대진표를 생성할 학교급, 학교명, 종목을 선택하세요.</p>
      </div>
      <SchoolSportSelector onSelect={handleSelect} />
    </div>
  );
}
