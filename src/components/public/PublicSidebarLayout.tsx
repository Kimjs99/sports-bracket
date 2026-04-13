"use client";

import { useState, useMemo } from "react";
import useSWR from "swr";
import type { Bracket, ApiResponse, TournamentData, LeagueData, LinkData, SchoolLevel } from "@/types";
import { BracketViewer } from "@/components/bracket/BracketViewer";
import { LeagueTable } from "@/components/bracket/LeagueTable";
import { LinkBracket } from "@/components/bracket/LinkBracket";
import type { SportStat, SchoolEntry } from "@/app/api/public/stats/route";
import type { ScheduleItem } from "@/app/api/public/schedules/route";

const LEVELS: SchoolLevel[] = ["초등학교", "중학교", "고등학교"];
const fetcher = (url: string) => fetch(url).then((r) => r.json());

const SPORT_ICONS: Record<string, string> = {
  축구: "⚽", 배구: "🏐", 농구: "🏀", 배드민턴: "🏸", 탁구: "🏓",
};

function sportIcon(sport: string) {
  return SPORT_ICONS[sport] ?? "🏅";
}

interface Props {
  sports: string[];
  statsBySport: Record<string, SportStat>;
  totalSchools: number;
}

export function PublicSidebarLayout({ sports, statsBySport, totalSchools }: Props) {
  const [activeSport, setActiveSport] = useState<string | null>(null);
  const { data: schedData } = useSWR<{ ok: boolean; data: ScheduleItem[] }>(
    "/api/public/schedules",
    fetcher,
    { refreshInterval: 120_000 }
  );
  const schedules = schedData?.data ?? [];

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* ── Desktop 사이드바 ── */}
      <aside className="hidden md:flex flex-col w-56 shrink-0 glass-sidebar border-r border-[var(--border-color)] overflow-y-auto">
        <div className="px-4 pt-5 pb-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">종목 선택</p>
        </div>

        {/* 전체 보기 */}
        <button
          onClick={() => setActiveSport(null)}
          className={`mx-2 mb-1 flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
            activeSport === null
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 font-semibold"
              : "text-[var(--text-secondary)] hover:bg-white/50 dark:hover:bg-white/5"
          }`}
        >
          <span className="text-base w-6 text-center">🗂️</span>
          <span>전체 현황</span>
          {activeSport === null && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400" />}
        </button>

        <div className="mx-4 border-t border-[var(--border-color)] my-1" />

        {/* 종목별 */}
        {sports.map((sport) => {
          const stat = statsBySport[sport];
          const isActive = activeSport === sport;
          return (
            <button
              key={sport}
              onClick={() => setActiveSport(sport)}
              className={`mx-2 mb-0.5 flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                isActive
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 font-semibold"
                  : "text-[var(--text-secondary)] hover:bg-white/50 dark:hover:bg-white/5"
              }`}
            >
              <span className="text-base w-6 text-center shrink-0">{sportIcon(sport)}</span>
              <span className="flex-1 text-left truncate">{sport}</span>
              {stat?.total ? (
                <span className={`shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                  isActive
                    ? "bg-amber-500/20 text-amber-700 dark:text-amber-400"
                    : "bg-gray-200/80 dark:bg-gray-700/60 text-[var(--text-muted)]"
                }`}>
                  {stat.total}
                </span>
              ) : null}
            </button>
          );
        })}

        {/* 캘린더 — 일정 없어도 항상 표시 */}
        <div className="mx-4 border-t border-[var(--border-color)] my-2" />
        <div className="px-4 pt-1 pb-2">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)] mb-2">대진 일정</p>
          <SidebarCalendar
            schedules={schedules}
            activeSport={activeSport}
            onSelectSport={setActiveSport}
          />
        </div>

        {/* 하단 여백 */}
        <div className="flex-1" />
        <div className="px-4 py-4 text-[10px] text-[var(--text-muted)]">
          120초마다 자동 갱신
        </div>
      </aside>

      {/* ── 메인 콘텐츠 ── */}
      <main className="flex-1 overflow-y-auto">
        {/* 모바일 탭 바 */}
        <div className="md:hidden sticky top-0 z-10 bg-[var(--background)] border-b border-[var(--border-color)] overflow-x-auto">
          <div className="flex items-center gap-1 px-3 py-2 min-w-max">
            <button
              onClick={() => setActiveSport(null)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                activeSport === null
                  ? "bg-amber-500 text-white"
                  : "text-[var(--text-secondary)] hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              🗂️ 전체
            </button>
            {sports.map((sport) => (
              <button
                key={sport}
                onClick={() => setActiveSport(sport)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  activeSport === sport
                    ? "bg-amber-500 text-white"
                    : "text-[var(--text-secondary)] hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                {sportIcon(sport)} {sport}
              </button>
            ))}
          </div>
        </div>

        {/* 콘텐츠 */}
        <div className="p-4 sm:p-6 max-w-5xl mx-auto">
          {activeSport === null ? (
            <OverviewPanel
              sports={sports}
              statsBySport={statsBySport}
              totalSchools={totalSchools}
              onSelectSport={setActiveSport}
            />
          ) : (
            <SportDetailPanel
              sport={activeSport}
              stat={statsBySport[activeSport]}
              sports={sports}
              onSelectSport={setActiveSport}
            />
          )}
        </div>
      </main>
    </div>
  );
}

/* ─────────────────────────────────────────
   전체 현황 패널
───────────────────────────────────────── */
function OverviewPanel({
  sports,
  statsBySport,
  totalSchools,
  onSelectSport,
}: {
  sports: string[];
  statsBySport: Record<string, SportStat>;
  totalSchools: number;
  onSelectSport: (sport: string) => void;
}) {
  const confirmedTotal = Object.values(statsBySport).reduce((s, st) => s + st.confirmed, 0);

  // 학교급별 집계
  const byLevel = LEVELS.map((lv) => ({
    level: lv,
    count: Object.values(statsBySport).reduce((s, st) => s + (st.byLevel[lv] ?? 0), 0),
  }));

  return (
    <div className="space-y-6">
      {/* 페이지 타이틀 */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">📊 전체 현황</h1>
        <p className="text-sm text-[var(--text-muted)] mt-0.5">종목을 선택하면 대진표를 확인할 수 있습니다</p>
      </div>

      {/* 스탯 바 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="총 참가학교" value={totalSchools} unit="개교" accent />
        <StatCard label="진행 종목" value={sports.length} unit="개" />
        <StatCard label="서류 확인 완료" value={confirmedTotal} unit="건" />
        {byLevel
          .filter((b) => b.count > 0)
          .slice(0, 1)
          .map((b) => (
            <StatCard key={b.level} label={b.level} value={b.count} unit="개교" />
          ))}
      </div>

      {/* 학교급별 상세 */}
      {byLevel.some((b) => b.count > 0) && (
        <div className="glass-card rounded-xl p-4">
          <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide mb-3">학교급별 현황</p>
          <div className="flex gap-6">
            {byLevel.map(({ level, count }) => (
              <div key={level} className="text-center">
                <p className="text-lg font-bold text-[var(--text-primary)]">{count}</p>
                <p className="text-xs text-[var(--text-muted)]">{level.replace("학교", "")}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 종목 카드 그리드 */}
      <div>
        <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide mb-3">종목별 현황</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sports.map((sport) => {
            const stat = statsBySport[sport];
            return (
              <button
                key={sport}
                onClick={() => onSelectSport(sport)}
                className="glass-card rounded-xl p-4 text-left hover:ring-1 hover:ring-amber-400/50 hover:shadow-md transition-all group"
              >
                <div className="flex items-start gap-3">
                  <span className="text-3xl">{sportIcon(sport)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-[var(--text-primary)] group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
                        {sport}
                      </h3>
                      {stat?.total ? (
                        <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 font-medium border border-amber-200/60 dark:border-amber-800/30">
                          {stat.total}개교
                        </span>
                      ) : (
                        <span className="text-xs px-1.5 py-0.5 rounded-full bg-gray-100/80 dark:bg-gray-800/50 text-[var(--text-muted)]">
                          신청 없음
                        </span>
                      )}
                    </div>
                    {stat ? (
                      <div className="space-y-1">
                        <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                          {LEVELS.map((lv) =>
                            (stat.byLevel[lv] ?? 0) > 0 ? (
                              <span key={lv} className="text-xs text-[var(--text-muted)]">
                                {lv.replace("학교", "")} {stat.byLevel[lv]}교
                              </span>
                            ) : null
                          )}
                          {stat.confirmed > 0 && (
                            <span className="text-xs text-emerald-600 dark:text-emerald-400">· ✅ {stat.confirmed}/{stat.total} 확인</span>
                          )}
                        </div>
                        {stat.schools.length > 0 && (
                          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed line-clamp-2">
                            {stat.schools
                              .slice()
                              .sort((a, b) => a.schoolName.localeCompare(b.schoolName, "ko"))
                              .map((s) => s.schoolName)
                              .join(" · ")}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--text-muted)]">아직 참가 신청이 없습니다</p>
                    )}
                  </div>
                  <span className="text-[var(--text-muted)] group-hover:text-amber-600 dark:group-hover:text-amber-400 text-xs transition-colors">→</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  unit,
  accent = false,
}: {
  label: string;
  value: number;
  unit: string;
  accent?: boolean;
}) {
  return (
    <div className="glass-card rounded-xl px-4 py-3">
      <p className="text-[11px] text-[var(--text-muted)] font-medium mb-1">{label}</p>
      <div className="flex items-baseline gap-1">
        <span className={`text-2xl font-bold ${accent ? "text-amber-600 dark:text-amber-400" : "text-[var(--text-primary)]"}`}>
          {value}
        </span>
        <span className="text-xs text-[var(--text-muted)]">{unit}</span>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   참가교 목록
───────────────────────────────────────── */
function SchoolList({
  schools,
  activeLevel,
  isOpen,
  onToggle,
}: {
  schools: SchoolEntry[];
  activeLevel: SchoolLevel | "전체";
  isOpen: boolean;
  onToggle: () => void;
}) {
  const visible =
    activeLevel === "전체"
      ? schools
      : schools.filter((s) => s.schoolLevel === activeLevel);

  const byLevel = LEVELS.map((lv) => ({
    level: lv,
    items: visible.filter((s) => s.schoolLevel === lv),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-[var(--text-primary)] hover:bg-white/20 dark:hover:bg-white/5 transition-colors"
      >
        <span className="flex items-center gap-2">
          🏫 참가교 목록
          <span className="text-xs font-normal text-[var(--text-muted)] bg-gray-100/80 dark:bg-gray-700/60 px-2 py-0.5 rounded-full">
            {visible.length}개교
          </span>
        </span>
        <span className={`text-[var(--text-muted)] text-xs transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}>
          ▼
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-[var(--border-color)] px-4 pb-4 pt-3 space-y-4">
          {byLevel.map(({ level, items }) => (
            <div key={level}>
              <p className="text-xs font-semibold text-[var(--text-muted)] mb-2 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                {level} <span className="font-normal">({items.length}교)</span>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {items
                  .slice()
                  .sort((a, b) => a.schoolName.localeCompare(b.schoolName, "ko"))
                  .map((school) => (
                    <div
                      key={`${school.schoolName}-${school.schoolLevel}`}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-50/80 dark:bg-gray-800/50 border border-[var(--border-color)]"
                    >
                      {school.confirmed ? (
                        <span className="text-emerald-500 dark:text-emerald-400 text-xs shrink-0" title="서류확인 완료">✅</span>
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full border border-gray-300 dark:border-gray-600 shrink-0" />
                      )}
                      <span className="text-xs text-[var(--text-primary)] truncate">{school.schoolName}</span>
                      {school.teamCount > 1 && (
                        <span className="shrink-0 text-[10px] text-[var(--text-muted)]">{school.teamCount}팀</span>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────
   종목 상세 패널
───────────────────────────────────────── */
function SportDetailPanel({
  sport,
  stat,
  sports,
  onSelectSport,
}: {
  sport: string;
  stat?: SportStat;
  sports: string[];
  onSelectSport: (sport: string | null) => void;
}) {
  const [selectedLevel, setSelectedLevel] = useState<SchoolLevel | "전체">("전체");
  const currentIndex = sports.indexOf(sport);
  const prevSport = currentIndex > 0 ? sports[currentIndex - 1] : null;
  const nextSport = currentIndex >= 0 && currentIndex < sports.length - 1 ? sports[currentIndex + 1] : null;

  const [schoolsOpen, setSchoolsOpen] = useState(false);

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
    <div className="space-y-5">
      {/* 헤더 */}
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <button
            onClick={() => onSelectSport(null)}
            className="text-xs text-[var(--text-muted)] hover:text-amber-600 dark:hover:text-amber-400 transition-colors mb-2 flex items-center gap-1"
          >
            ← 전체 현황으로
          </button>
          <div className="flex items-center gap-3">
            <span className="text-4xl">{sportIcon(sport)}</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">{sport}</h1>
              {stat ? (
                <p className="text-sm text-[var(--text-muted)]">
                  총 {stat.total}개교 참가
                  {stat.confirmed > 0 && ` · 서류확인 ${stat.confirmed}/${stat.total}`}
                </p>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">참가 신청 없음</p>
              )}
            </div>
          </div>
        </div>

        {/* 새로고침 */}
        <button
          onClick={() => mutate()}
          className="glass-btn px-3 py-1.5 rounded-lg text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          🔄 새로고침
        </button>
      </div>

      {/* 학교급 필터 */}
      <div className="flex flex-wrap gap-2">
        {(["전체", ...LEVELS] as const).map((level) => (
          <button
            key={level}
            onClick={() => setSelectedLevel(level)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              selectedLevel === level
                ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                : "glass-btn text-[var(--text-secondary)] border-[var(--border-color)]"
            }`}
          >
            {level === "전체" ? "🗂️ 전체" : level === "초등학교" ? "🏫 초등" : level === "중학교" ? "🏫 중등" : "🏫 고등"}
            {level !== "전체" && stat?.byLevel[level] ? (
              <span className="ml-1 opacity-70">{stat.byLevel[level]}</span>
            ) : null}
          </button>
        ))}
      </div>

      {/* 참가교 목록 */}
      {stat && stat.schools.length > 0 && (
        <SchoolList
          schools={stat.schools}
          activeLevel={selectedLevel}
          isOpen={schoolsOpen}
          onToggle={() => setSchoolsOpen((v) => !v)}
        />
      )}

      {/* 대진표 */}
      {isLoading ? (
        <div className="glass-card rounded-xl py-16 text-center text-[var(--text-muted)] text-sm">불러오는 중...</div>
      ) : brackets.length === 0 ? (
        <div className="glass-card rounded-xl py-16 text-center">
          <p className="text-[var(--text-muted)] text-sm">대진표가 아직 생성되지 않았습니다</p>
          <p className="text-[var(--text-muted)] text-xs mt-1">관리자가 대진표를 생성하면 여기에 표시됩니다</p>
        </div>
      ) : (
        <div className="space-y-8">
          {LEVELS.filter((l) => selectedLevel === "전체" || l === selectedLevel).map((level) => {
            const levelBrackets = brackets.filter((b) => b.schoolLevel === level);
            if (levelBrackets.length === 0) return null;
            return (
              <div key={level}>
                <h4 className="text-sm font-semibold text-[var(--text-secondary)] mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 inline-block" />
                  {level}
                </h4>
                <div className="space-y-4">
                  {levelBrackets.map((b) => (
                    <div key={b.bracketId} className="glass-card rounded-xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-xs text-[var(--text-muted)]">
                          {b.bracketType === "tournament" ? "🏆 토너먼트" : b.bracketType === "league" ? "📋 리그전" : "🔗 링크전"}
                          &nbsp;·&nbsp;{new Date(b.createdAt).toLocaleDateString("ko-KR")}
                        </span>
                        {b.eventDate && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200/70 dark:border-amber-800/40 rounded-full px-2 py-0.5">
                            🗓️ {b.eventDate}{b.eventTime ? ` ${b.eventTime}` : ""}
                            {b.venue && <span className="text-[var(--text-muted)]">· 📍 {b.venue}</span>}
                          </span>
                        )}
                      </div>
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

      {/* 이전/다음 종목 내비게이션 */}
      {(prevSport || nextSport) && (
        <div className="flex gap-3 pt-4 border-t border-[var(--border-color)]">
          <button
            onClick={() => prevSport && onSelectSport(prevSport)}
            disabled={!prevSport}
            className="flex items-center gap-2 px-4 py-2 glass-btn rounded-xl text-xs font-medium text-[var(--text-secondary)] disabled:opacity-30 disabled:cursor-not-allowed"
          >
            ← {prevSport ? `${sportIcon(prevSport)} ${prevSport}` : "이전 없음"}
          </button>
          <div className="flex-1" />
          <button
            onClick={() => nextSport && onSelectSport(nextSport)}
            disabled={!nextSport}
            className="flex items-center gap-2 px-4 py-2 glass-btn rounded-xl text-xs font-medium text-[var(--text-secondary)] disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {nextSport ? `${sportIcon(nextSport)} ${nextSport}` : "다음 없음"} →
          </button>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────
   사이드바 미니 캘린더
───────────────────────────────────────── */
const SPORT_COLORS: Record<string, string> = {
  축구: "bg-green-500",
  배구: "bg-blue-500",
  농구: "bg-orange-500",
  배드민턴: "bg-purple-500",
  탁구: "bg-red-500",
};
function sportColor(sport: string) {
  return SPORT_COLORS[sport] ?? "bg-gray-400";
}

function SidebarCalendar({
  schedules,
  activeSport,
  onSelectSport,
}: {
  schedules: ScheduleItem[];
  activeSport: string | null;
  onSelectSport: (sport: string | null) => void;
}) {
  const today = new Date();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const { year, month } = cursor;
  const firstDay = new Date(year, month, 1).getDay(); // 0=일
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  // 날짜 → 해당 월 일정 매핑
  const byDate = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const s of schedules) {
      if (!s.eventDate) continue;
      const [y, m] = s.eventDate.split("-").map(Number);
      if (y === year && m === month + 1) {
        const list = map.get(s.eventDate) ?? [];
        list.push(s);
        map.set(s.eventDate, list);
      }
    }
    return map;
  }, [schedules, year, month]);

  // 앞 달 / 다음 달
  function prev() {
    setCursor(({ year, month }) =>
      month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 }
    );
  }
  function next() {
    setCursor(({ year, month }) =>
      month === 11 ? { year: year + 1, month: 0 } : { year, month: month + 1 }
    );
  }

  const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
  const monthLabel = `${year}.${String(month + 1).padStart(2, "0")}`;

  // 달력 셀 배열 생성
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  // 6줄 맞추기
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="space-y-2">
      {/* 월 내비게이션 */}
      <div className="flex items-center justify-between">
        <button onClick={prev} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs px-1">◀</button>
        <span className="text-xs font-semibold text-[var(--text-secondary)]">{monthLabel}</span>
        <button onClick={next} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs px-1">▶</button>
      </div>

      {/* 요일 헤더 */}
      <div className="grid grid-cols-7 text-center">
        {DAYS.map((d, i) => (
          <span key={d} className={`text-[9px] font-medium ${i === 0 ? "text-red-400" : i === 6 ? "text-blue-400" : "text-[var(--text-muted)]"}`}>
            {d}
          </span>
        ))}
      </div>

      {/* 날짜 그리드 */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((day, idx) => {
          if (!day) return <div key={idx} />;
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const daySchedules = byDate.get(dateStr) ?? [];
          const isToday = dateStr === todayStr;
          const hasSched = daySchedules.length > 0;
          const dow = (firstDay + day - 1) % 7;

          return (
            <button
              key={day}
              onClick={() => {
                if (hasSched) {
                  // 해당 날짜에 단일 종목이면 바로 이동, 복수면 null
                  const sports = Array.from(new Set(daySchedules.map((s) => s.sport)));
                  onSelectSport(sports.length === 1 ? sports[0] : null);
                }
              }}
              disabled={!hasSched}
              className={`relative flex flex-col items-center py-0.5 rounded-md text-[10px] transition-colors
                ${isToday ? "font-bold" : ""}
                ${dow === 0 ? "text-red-400" : dow === 6 ? "text-blue-400" : "text-[var(--text-secondary)]"}
                ${hasSched ? "hover:bg-amber-50 dark:hover:bg-amber-900/20 cursor-pointer" : "cursor-default"}
              `}
            >
              <span className={`w-5 h-5 flex items-center justify-center rounded-full
                ${isToday ? "bg-amber-500 text-white" : ""}
              `}>
                {day}
              </span>
              {hasSched && (
                <div className="flex gap-0.5 mt-0.5 flex-wrap justify-center">
                  {daySchedules.slice(0, 3).map((s, i) => (
                    <span
                      key={i}
                      title={`${s.sport} ${s.schoolLevel}`}
                      className={`w-1 h-1 rounded-full ${sportColor(s.sport)}`}
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* 이번 달 예정 일정 목록 */}
      {byDate.size > 0 && (
        <div className="mt-2 space-y-1">
          {Array.from(byDate.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, items]: [string, ScheduleItem[]]) => (
              <div key={date} className="text-[10px] text-[var(--text-muted)]">
                <span className="font-medium text-[var(--text-secondary)]">
                  {date.slice(5).replace("-", "/")}
                </span>
                {" "}
                {items.map((s: ScheduleItem, i: number) => (
                  <button
                    key={i}
                    onClick={() => onSelectSport(s.sport)}
                    className={`inline-flex items-center gap-0.5 mr-1 hover:text-amber-600 dark:hover:text-amber-400 ${activeSport === s.sport ? "text-amber-600 dark:text-amber-400 font-medium" : ""}`}
                  >
                    {sportIcon(s.sport)}{s.sport}
                    {s.eventTime && <span className="opacity-60">{s.eventTime}</span>}
                  </button>
                ))}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
