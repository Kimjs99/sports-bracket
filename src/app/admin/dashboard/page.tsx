"use client";

import useSWR from "swr";
import type { Application, ApiResponse } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface SportStat { sport: string; total: number; confirmed: number; }

export default function AdminDashboardPage() {
  const { data, isLoading } = useSWR<ApiResponse<Application[]>>("/api/applications", fetcher, {
    refreshInterval: 60_000,
  });

  const applications = data?.ok ? data.data : [];

  const statMap = new Map<string, SportStat>();
  for (const app of applications) {
    const s = statMap.get(app.sport) ?? { sport: app.sport, total: 0, confirmed: 0 };
    s.total++;
    if (app.docConfirmed) s.confirmed++;
    statMap.set(app.sport, s);
  }
  const stats = Array.from(statMap.values());

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">참가 현황 대시보드</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">총 {applications.length}개교 신청</p>
      </div>

      {isLoading && <p className="text-sm text-gray-400 dark:text-gray-500">불러오는 중...</p>}

      {/* 종목별 카드 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.sport} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5">
            <p className="font-semibold text-base text-gray-900 dark:text-gray-100">{s.sport}</p>
            <p className="text-3xl font-bold text-blue-700 dark:text-blue-400 mt-2">
              {s.total}<span className="text-base font-normal text-gray-400 dark:text-gray-500">개교</span>
            </p>
            <div className="mt-3 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
              <div
                className="bg-green-500 h-1.5 rounded-full transition-all"
                style={{ width: s.total > 0 ? `${(s.confirmed / s.total) * 100}%` : "0%" }}
              />
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">서류 확인 {s.confirmed}/{s.total}</p>
          </div>
        ))}
        {stats.length === 0 && !isLoading && (
          <p className="text-sm text-gray-400 dark:text-gray-500 col-span-3">참가 신청 내역이 없습니다.</p>
        )}
      </div>

      {/* 학교급별 요약 */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5">
        <h3 className="font-semibold text-base text-gray-800 dark:text-gray-200 mb-3">학교급별 현황</h3>
        <div className="flex flex-wrap gap-6 sm:gap-10">
          {(["초등학교", "중학교", "고등학교"] as const).map((level) => {
            const cnt = applications.filter((a) => a.schoolLevel === level).length;
            return (
              <div key={level}>
                <p className="text-xs text-gray-500 dark:text-gray-400">{level}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-0.5">
                  {cnt}<span className="text-sm font-normal text-gray-400 dark:text-gray-500">개교</span>
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
