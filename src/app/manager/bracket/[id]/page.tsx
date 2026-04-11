"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import type { Bracket, ApiResponse, TournamentData, LeagueData, LinkData } from "@/types";
import { BracketViewer } from "@/components/bracket/BracketViewer";
import { LeagueTable } from "@/components/bracket/LeagueTable";
import { LinkBracket } from "@/components/bracket/LinkBracket";
import { MatchResultInput } from "@/components/bracket/MatchResultInput";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface Props { params: { id: string } }

export default function BracketDetailPage({ params }: Props) {
  const api = `/api/brackets/${params.id}`;
  const { data, isLoading, isValidating } = useSWR<ApiResponse<Bracket>>(api, fetcher);
  const [resultModal, setResultModal] = useState<{ matchId: string; teamA: string; teamB: string } | null>(null);
  const [exporting, setExporting] = useState(false);

  const bracket = data?.ok ? data.data : null;

  async function handleExport() {
    setExporting(true);
    const res = await fetch(`/api/brackets/${params.id}/export`, { method: "POST" });
    const json = await res.json();
    setExporting(false);
    if (json.ok) {
      window.open(json.data.imageUrl, "_blank");
      mutate(api);
    }
  }

  if (isLoading) return <div className="text-gray-400 dark:text-gray-500 text-sm">불러오는 중...</div>;
  if (!bracket) return <div className="text-red-500 dark:text-red-400 text-sm">대진표를 찾을 수 없습니다.</div>;

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">
            {bracket.sport} {bracket.schoolLevel} 대진표
          </h2>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            {bracket.bracketType === "tournament" ? "토너먼트" : bracket.bracketType === "league" ? "리그전" : "링크전"}
            · 생성일 {new Date(bracket.createdAt).toLocaleDateString("ko-KR")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => mutate(api)}
            disabled={isValidating}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors"
          >
            {isValidating ? "⟳" : "↻"} 새로고침
          </button>
          {bracket.imageUrl && (
            <a href={bracket.imageUrl} target="_blank" rel="noopener noreferrer"
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              이미지 보기
            </a>
          )}
          <button onClick={handleExport} disabled={exporting}
            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-sm font-medium transition-colors">
            {exporting ? "생성 중..." : "이미지 저장"}
          </button>
        </div>
      </div>

      {/* 대진표 렌더링 */}
      {bracket.bracketType === "tournament" && (
        <BracketViewer data={bracket.bracketData as TournamentData} />
      )}
      {bracket.bracketType === "league" && (
        <LeagueTable standings={(bracket.bracketData as LeagueData).standings} />
      )}
      {bracket.bracketType === "link" && (
        <LinkBracket data={bracket.bracketData as LinkData} />
      )}

      {/* 경기 결과 입력 (토너먼트) */}
      {bracket.bracketType === "tournament" && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5">
          <h3 className="font-semibold text-base text-gray-800 dark:text-gray-200 mb-3">경기 결과 입력</h3>
          <div className="space-y-2">
            {(bracket.bracketData as TournamentData).rounds.flatMap((r) =>
              r.matches
                .filter((m) => m.status === "pending" && m.teamA && m.teamB)
                .map((m) => (
                  <div key={m.matchId} className="flex items-center justify-between text-sm border border-gray-100 dark:border-gray-700 rounded-lg px-4 py-2.5">
                    <span className="text-gray-700 dark:text-gray-300">{m.teamA} <span className="text-gray-300 dark:text-gray-600 mx-2">vs</span> {m.teamB}</span>
                    <button onClick={() => setResultModal({ matchId: m.matchId, teamA: m.teamA!, teamB: m.teamB! })}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded-full transition-colors">
                      결과 입력
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {resultModal && (
        <MatchResultInput
          bracketId={params.id}
          matchId={resultModal.matchId}
          teamA={resultModal.teamA}
          teamB={resultModal.teamB}
          onClose={() => setResultModal(null)}
          onSaved={() => { mutate(api); setResultModal(null); }}
        />
      )}
    </div>
  );
}
