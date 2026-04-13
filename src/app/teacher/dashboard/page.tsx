"use client";

import useSWR from "swr";
import Link from "next/link";
import type { Bracket, ApiResponse } from "@/types";

const SPORTS = ["축구", "배구", "농구", "배드민턴", "탁구"];
const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function TeacherDashboardPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">대진표 조회</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SPORTS.map((sport) => (
          <SportCard key={sport} sport={sport} />
        ))}
      </div>
    </div>
  );
}

function SportCard({ sport }: { sport: string }) {
  const { data } = useSWR<ApiResponse<Bracket[]>>(
    `/api/brackets?sport=${encodeURIComponent(sport)}`,
    fetcher,
    { refreshInterval: 60_000 }
  );
  const brackets = data?.ok ? data.data : [];

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-base text-gray-900 dark:text-gray-100">{sport}</h3>
        <span className="text-xs text-gray-400 dark:text-gray-500">{brackets.length}개 대진표</span>
      </div>
      {brackets.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500">대진표가 없습니다.</p>
      ) : (
        <div className="space-y-2">
          {brackets.map((b) => (
            <Link key={b.bracketId} href={`/teacher/${encodeURIComponent(sport)}?bracketId=${b.bracketId}`}
              className="block text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline">
              {b.schoolLevel} 대진표
            </Link>
          ))}
        </div>
      )}
      <Link href={`/teacher/${encodeURIComponent(sport)}`}
        className="mt-3 block text-center text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg py-2 transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/20">
        상세 보기
      </Link>
    </div>
  );
}
