"use client";

import { useState } from "react";
import useSWR from "swr";
import type { Bracket, ApiResponse, TournamentData, LeagueData, LinkData, SchoolLevel } from "@/types";
import { BracketViewer } from "@/components/bracket/BracketViewer";
import { LeagueTable } from "@/components/bracket/LeagueTable";
import { LinkBracket } from "@/components/bracket/LinkBracket";
import type { SportStat } from "@/app/api/public/stats/route";

const LEVELS: SchoolLevel[] = ["초등학교", "중학교", "고등학교"];
const fetcher = (url: string) => fetch(url).then((r) => r.json());

const SPORT_ICONS: Record<string, string> = {
  축구: "⚽", 배구: "🏐", 농구: "🏀", 배드민턴: "🏸", 탁구: "🏓",
};

interface Props {
  sports: string[];
  statsBySport: Record<string, SportStat>;
}

export function PublicBracketPanel({ sports, statsBySport }: Props) {
  const [search, setSearch] = useState("");
  const [openSport, setOpenSport] = useState<string | null>(null);

  const filtered = sports.filter((s) =>
    s.toLowerCase().includes(search.toLowerCase())
  );

  const currentIndex = openSport ? filtered.indexOf(openSport) : -1;
  const prevSport = currentIndex > 0 ? filtered[currentIndex - 1] : null;
  const nextSport = currentIndex >= 0 && currentIndex < filtered.length - 1 ? filtered[currentIndex + 1] : null;

  function navigate(sport: string) {
    setOpenSport(sport);
    setTimeout(() => {
      document.getElementById(`sport-${sport}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  return (
    <div className="space-y-4">
      {/* 검색란 */}
      <div className="relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 text-base pointer-events-none">🔍</span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="종목명 검색..."
          className="glass-input w-full rounded-xl pl-9 pr-9 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300/50 dark:focus:ring-amber-600/30"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 text-lg leading-none"
          >
            ×
          </button>
        )}
      </div>

      {/* 이전 / 다음 내비게이션 (상단) */}
      {openSport && (
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => prevSport && navigate(prevSport)}
            disabled={!prevSport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-btn text-xs font-medium text-gray-600 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            ← {prevSport ? `${SPORT_ICONS[prevSport] ?? "🏅"} ${prevSport}` : "이전 없음"}
          </button>
          <span className="text-gray-400 dark:text-gray-500 text-xs">
            {currentIndex + 1} / {filtered.length}
          </span>
          <button
            onClick={() => nextSport && navigate(nextSport)}
            disabled={!nextSport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-btn text-xs font-medium text-gray-600 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {nextSport ? `${SPORT_ICONS[nextSport] ?? "🏅"} ${nextSport}` : "다음 없음"} →
          </button>
        </div>
      )}

      {/* 종목별 아코디언 */}
      <div className="space-y-2">
        {filtered.map((sport) => (
          <SportSection
            key={sport}
            sport={sport}
            stat={statsBySport[sport]}
            isOpen={openSport === sport}
            onToggle={() => setOpenSport(openSport === sport ? null : sport)}
          />
        ))}
        {filtered.length === 0 && (
          <div className="py-12 text-center text-gray-400 dark:text-gray-500 text-sm">
            검색된 종목이 없습니다.
          </div>
        )}
      </div>

      {/* 이전 / 다음 (하단) */}
      {openSport && (
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-200/60 dark:border-gray-700/40">
          <button
            onClick={() => prevSport && navigate(prevSport)}
            disabled={!prevSport}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl glass-btn text-xs font-medium text-gray-600 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            ◀ 이전: {prevSport ? `${SPORT_ICONS[prevSport] ?? ""} ${prevSport}` : "없음"}
          </button>
          <button
            onClick={() => nextSport && navigate(nextSport)}
            disabled={!nextSport}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl glass-btn text-xs font-medium text-gray-600 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            다음: {nextSport ? `${SPORT_ICONS[nextSport] ?? ""} ${nextSport}` : "없음"} ▶
          </button>
        </div>
      )}
    </div>
  );
}

function SportSection({
  sport,
  stat,
  isOpen,
  onToggle,
}: {
  sport: string;
  stat?: SportStat;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      id={`sport-${sport}`}
      className={`rounded-xl overflow-hidden transition-all duration-200 ${
        isOpen
          ? "glass-card ring-1 ring-amber-300/50 dark:ring-amber-700/30"
          : "glass-btn"
      }`}
    >
      {/* 헤더 */}
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 px-4 sm:px-5 py-4 text-left"
      >
        <span className="text-2xl shrink-0">{SPORT_ICONS[sport] ?? "🏅"}</span>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-base text-gray-800 dark:text-gray-100">{sport}</h3>
            {stat ? (
              <span className="text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-100/70 dark:bg-amber-900/30 px-2 py-0.5 rounded-full border border-amber-200/60 dark:border-amber-800/40">
                🏫 {stat.total}개교
              </span>
            ) : (
              <span className="text-xs text-gray-400 dark:text-gray-500 bg-gray-100/60 dark:bg-gray-800/40 px-2 py-0.5 rounded-full">
                신청 없음
              </span>
            )}
          </div>

          {stat && (
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
              {LEVELS.map((lv) =>
                stat.byLevel[lv] > 0 ? (
                  <span key={lv} className="text-xs text-gray-500 dark:text-gray-400">
                    {lv.replace("학교", "")} {stat.byLevel[lv]}교
                  </span>
                ) : null
              )}
              {stat.confirmed > 0 && (
                <span className="text-xs text-emerald-700 dark:text-emerald-400">
                  · ✅ 서류확인 {stat.confirmed}/{stat.total}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-gray-400 dark:text-gray-500 hidden sm:inline">
            {isOpen ? "닫기" : "대진표 보기"}
          </span>
          <span className={`text-gray-400 dark:text-gray-500 text-xs transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}>
            ▼
          </span>
        </div>
      </button>

      {/* 대진표 콘텐츠 */}
      {isOpen && <BracketContent sport={sport} />}
    </div>
  );
}

function BracketContent({ sport }: { sport: string }) {
  const [selectedLevel, setSelectedLevel] = useState<SchoolLevel | "전체">("전체");

  const { data, isLoading, mutate } = useSWR<ApiResponse<Bracket[]>>(
    `/api/brackets?sport=${encodeURIComponent(sport)}`,
    fetcher,
    { refreshInterval: 60_000 }
  );

  const allBrackets = data?.ok ? data.data : [];
  const brackets =
    selectedLevel === "전체"
      ? allBrackets
      : allBrackets.filter((b) => b.schoolLevel === selectedLevel);

  return (
    <div className="border-t border-gray-200/50 dark:border-gray-700/40 p-4 sm:p-5 space-y-4">
      {/* 학교급 필터 */}
      <div className="flex flex-wrap gap-2 items-center">
        {(["전체", ...LEVELS] as const).map((level) => (
          <button
            key={level}
            onClick={() => setSelectedLevel(level)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              selectedLevel === level
                ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                : "glass-btn text-gray-600 dark:text-gray-300"
            }`}
          >
            {level === "전체" ? "🗂️ 전체" : level === "초등학교" ? "🏫 초등" : level === "중학교" ? "🏫 중등" : "🏫 고등"}
          </button>
        ))}
        <button
          onClick={() => mutate()}
          className="ml-auto glass-btn text-xs px-3 py-1.5 rounded-lg text-gray-500 dark:text-gray-400"
        >
          🔄 새로고침
        </button>
      </div>

      {/* 대진표 내용 */}
      {isLoading ? (
        <div className="py-10 text-center text-gray-400 dark:text-gray-500 text-sm">불러오는 중...</div>
      ) : brackets.length === 0 ? (
        <div className="py-10 text-center text-gray-400 dark:text-gray-500 text-sm">
          대진표가 아직 생성되지 않았습니다.
        </div>
      ) : (
        <div className="space-y-8">
          {LEVELS.filter((l) => selectedLevel === "전체" || l === selectedLevel).map((level) => {
            const levelBrackets = brackets.filter((b) => b.schoolLevel === level);
            if (levelBrackets.length === 0) return null;
            return (
              <div key={level}>
                <h4 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 inline-block" />
                  {level}
                </h4>
                <div className="space-y-4">
                  {levelBrackets.map((b) => (
                    <div key={b.bracketId} className="space-y-2">
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        {b.bracketType === "tournament" ? "🏆 토너먼트" : b.bracketType === "league" ? "📋 리그전" : "🔗 링크전"}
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
