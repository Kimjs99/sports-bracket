"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import type { Application, ApiResponse } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());
const API = "/api/applications";

export default function AdminApplicationsPage() {
  const { data, isLoading } = useSWR<ApiResponse<Application[]>>(API, fetcher, {
    refreshInterval: 60_000,
  });
  const [filter, setFilter] = useState<"all" | "pending" | "confirmed">("all");
  const applications = data?.ok ? data.data : [];

  const filtered = applications.filter((a) => {
    if (filter === "confirmed") return a.docConfirmed;
    if (filter === "pending") return !a.docConfirmed;
    return true;
  });

  async function handleConfirm(id: string) {
    await fetch(`/api/applications/${id}/confirm`, { method: "PATCH" });
    mutate(API);
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">참가신청 목록 · 서류 확인</h2>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {(["all", "pending", "confirmed"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${filter === f ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}
            >
              {f === "all" ? "전체" : f === "pending" ? "미확인" : "확인완료"}
            </button>
          ))}
        </div>
      </div>

      {isLoading && <p className="text-sm text-gray-400">불러오는 중...</p>}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase border-b border-gray-100">
              <th className="px-4 py-3 text-left">학교명</th>
              <th className="px-4 py-3 text-left">학교급</th>
              <th className="px-4 py-3 text-left">종목</th>
              <th className="px-4 py-3 text-left">담당교사</th>
              <th className="px-4 py-3 text-left">제출일시</th>
              <th className="px-4 py-3 text-center">신청서</th>
              <th className="px-4 py-3 text-center">서류확인</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((app) => (
              <tr key={app.submissionId} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{app.schoolName}</td>
                <td className="px-4 py-3 text-gray-600">{app.schoolLevel}</td>
                <td className="px-4 py-3 text-gray-600">{app.sport}</td>
                <td className="px-4 py-3 text-gray-600">{app.teacherName}</td>
                <td className="px-4 py-3 text-gray-400 text-xs">
                  {new Date(app.submittedAt).toLocaleDateString("ko-KR")}
                </td>
                <td className="px-4 py-3 text-center">
                  {app.applicationDocUrl ? (
                    <a
                      href={app.applicationDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-xs"
                    >
                      보기
                    </a>
                  ) : (
                    <span className="text-gray-300 text-xs">미첨부</span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  {app.docConfirmed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                      확인완료
                    </span>
                  ) : (
                    <button
                      onClick={() => handleConfirm(app.submissionId)}
                      className="text-xs font-medium text-blue-600 hover:text-blue-800 border border-blue-200 hover:border-blue-400 px-2 py-0.5 rounded-full transition-colors"
                    >
                      확인
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && !isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400 text-sm">
                  해당하는 신청 내역이 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
