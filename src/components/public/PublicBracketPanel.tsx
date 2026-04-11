"use client";

import { useState } from "react";
import useSWR from "swr";
import type { Bracket, ApiResponse, TournamentData, LeagueData, LinkData, SchoolLevel } from "@/types";
import { BracketViewer } from "@/components/bracket/BracketViewer";
import { LeagueTable } from "@/components/bracket/LeagueTable";
import { LinkBracket } from "@/components/bracket/LinkBracket";

const LEVELS: SchoolLevel[] = ["초등학교", "중학교", "고등학교"];
const fetcher = (url: string) => fetch(url).then((r) => r.json());

const SPORT_ICONS: Record<string, string> = {
  축구: "⚽", 배구: "🏐", 농구: "🏀", 배드민턴: "🏸", 탁구: "🏓",
};

interface Props {
  sports: string[];
}

export function PublicBracketPanel({ sports }: Props) {
  const [selectedSport, setSelectedSport] = useState(sports[0] ?? "");
  const [selectedLevel, setSelectedLevel] = useState<SchoolLevel | "전체">("전체");

  const { data, isLoading, mutate } = useSWR<ApiResponse<Bracket[]>>(
    selectedSport
      ? `/api/brackets?sport=${encodeURIComponent(selectedSport)}`
      : null,
    fetcher,
    { refreshInterval: 60_000 }
  );

  const allBrackets = data?.ok ? data.data : [];
  const brackets =
    selectedLevel === "전체"
      ? allBrackets
      : allBrackets.filter((b) => b.schoolLevel === selectedLevel);

  return (
    <div className="space-y-4">
      {/* 종목 탭 */}
      <div className="flex flex-wrap gap-2">
        {sports.map((sport) => (
          <button
            key={sport}
            onClick={() => { setSelectedSport(sport); setSelectedLevel("전체"); }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
              selectedSport === sport
                ? "bg-blue-600 border-blue-600 text-white"
                : "border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            }`}
          >
            <span>{SPORT_ICONS[sport] ?? "🏅"}</span>
            {sport}
          </button>
        ))}
      </div>

      {/* 학교급 필터 */}
      <div className="flex flex-wrap gap-2">
        {(["전체", ...LEVELS] as const).map((level) => (
          <button
            key={level}
            onClick={() => setSelectedLevel(level)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
              selectedLevel === level
                ? "bg-gray-800 dark:bg-gray-200 border-gray-800 dark:border-gray-200 text-white dark:text-gray-900"
                : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700"
            }`}
          >
            {level}
          </button>
        ))}
        <button
          onClick={() => mutate()}
          className="ml-auto px-3 py-1.5 rounded-lg text-sm border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          ↻ 새로고침
        </button>
      </div>

      {/* 대진표 목록 */}
      {isLoading ? (
        <div className="py-16 text-center text-gray-400 dark:text-gray-500 text-sm">불러오는 중...</div>
      ) : brackets.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-gray-400 dark:text-gray-500 text-sm">
            {selectedSport
              ? `${selectedSport} 대진표가 아직 생성되지 않았습니다.`
              : "종목을 선택해주세요."}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {LEVELS.filter((l) => selectedLevel === "전체" || l === selectedLevel).map((level) => {
            const levelBrackets = brackets.filter((b) => b.schoolLevel === level);
            if (levelBrackets.length === 0) return null;
            return (
              <div key={level}>
                <h4 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block" />
                  {level}
                </h4>
                <div className="space-y-4">
                  {levelBrackets.map((b) => (
                    <div key={b.bracketId} className="space-y-2">
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        {b.bracketType === "tournament" ? "토너먼트" : b.bracketType === "league" ? "리그전" : "링크전"}
                        · {new Date(b.createdAt).toLocaleDateString("ko-KR")}
                      </p>
                      {b.bracketType === "tournament" && <BracketViewer data={b.bracketData as TournamentData} />}
                      {b.bracketType === "league" && <LeagueTable standings={(b.bracketData as LeagueData).standings} />}
                      {b.bracketType === "link" && <LinkBracket data={b.bracketData as LinkData} />}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
