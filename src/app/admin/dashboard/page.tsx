"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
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

  const [resetStep, setResetStep] = useState<"idle" | "confirm" | "loading" | "done">("idle");
  const [resetError, setResetError] = useState<string | null>(null);

  async function handleReset() {
    setResetStep("loading");
    setResetError(null);
    try {
      const res = await fetch("/api/admin/reset", { method: "DELETE" });
      const json = await res.json();
      if (!json.ok) throw new Error(json.message);
      setResetStep("done");
      mutate("/api/applications");
    } catch (err) {
      setResetError(err instanceof Error ? err.message : "오류가 발생했습니다.");
      setResetStep("confirm");
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">📊 참가 현황 대시보드</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">총 {applications.length}개교 신청</p>
      </div>

      {isLoading && <p className="text-sm text-gray-400 dark:text-gray-500">불러오는 중...</p>}

      {/* 종목별 카드 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.sport} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5">
            <p className="font-semibold text-base text-gray-900 dark:text-gray-100">🏅 {s.sport}</p>
            <p className="text-3xl font-bold text-blue-700 dark:text-blue-400 mt-2">
              {s.total}<span className="text-base font-normal text-gray-400 dark:text-gray-500">개교</span>
            </p>
            <div className="mt-3 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
              <div
                className="bg-green-500 h-1.5 rounded-full transition-all"
                style={{ width: s.total > 0 ? `${(s.confirmed / s.total) * 100}%` : "0%" }}
              />
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">✅ 서류 확인 {s.confirmed}/{s.total}</p>
          </div>
        ))}
        {stats.length === 0 && !isLoading && (
          <p className="text-sm text-gray-400 dark:text-gray-500 col-span-3">참가 신청 내역이 없습니다.</p>
        )}
      </div>

      {/* 학교급별 요약 */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5">
        <h3 className="font-semibold text-base text-gray-800 dark:text-gray-200 mb-3">🏫 학교급별 현황</h3>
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

      {/* 전체 데이터 초기화 */}
      <div className="border border-red-200 dark:border-red-900/50 rounded-xl p-5 bg-red-50 dark:bg-red-900/10">
        <h3 className="font-semibold text-base text-red-700 dark:text-red-400 mb-1">⚠️ 위험 영역</h3>
        <p className="text-sm text-red-600 dark:text-red-400 mb-4">
          참가신청·대진표·경기결과·공지 시트의 모든 데이터를 삭제합니다.
          역할(ADMIN/MANAGER) 시트는 유지됩니다. 이 작업은 되돌릴 수 없습니다.
        </p>

        {resetStep === "idle" && (
          <button
            onClick={() => setResetStep("confirm")}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            🗑️ 전체 데이터 삭제
          </button>
        )}

        {resetStep === "confirm" && (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-red-700 dark:text-red-400">
              정말 모든 데이터를 삭제하시겠습니까?
            </p>
            {resetError && (
              <p className="text-xs text-red-500 bg-red-100 dark:bg-red-900/30 rounded px-3 py-2">{resetError}</p>
            )}
            <div className="flex gap-2">
              <button
                onClick={handleReset}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
              >
                🗑️ 삭제 확인
              </button>
              <button
                onClick={() => { setResetStep("idle"); setResetError(null); }}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg transition-colors"
              >
                ✕ 취소
              </button>
            </div>
          </div>
        )}

        {resetStep === "loading" && (
          <p className="text-sm text-red-600 dark:text-red-400">🔄 초기화 중...</p>
        )}

        {resetStep === "done" && (
          <div className="flex items-center gap-3">
            <p className="text-sm text-green-600 dark:text-green-400 font-medium">✅ 모든 데이터가 초기화되었습니다.</p>
            <button
              onClick={() => setResetStep("idle")}
              className="text-xs text-gray-500 dark:text-gray-400 hover:underline"
            >
              닫기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
