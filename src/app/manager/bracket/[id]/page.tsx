"use client";

import { useState, useEffect, useCallback } from "react";
import useSWR, { mutate } from "swr";
import type {
  Bracket,
  ApiResponse,
  TournamentData,
  LeagueData,
  LinkData,
  RoundSchedule,
  MatchTime,
} from "@/types";
import { BracketViewer } from "@/components/bracket/BracketViewer";
import { LeagueTable } from "@/components/bracket/LeagueTable";
import { LinkBracket } from "@/components/bracket/LinkBracket";
import { MatchResultInput } from "@/components/bracket/MatchResultInput";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface Props { params: { id: string } }

// ===================================================
// 라운드 정보 정규화 헬퍼
// ===================================================
interface NormalizedRound {
  roundKey: number;
  label: string;
  matches: Array<{ matchId: string; teamA: string | null; teamB: string | null }>;
}

function getRoundLabel(round: number, totalMainRounds: number): string {
  if (round === 0) return "예선전";
  const fromFinal = totalMainRounds - round;
  const labels: Record<number, string> = { 0: "결승", 1: "4강", 2: "8강", 3: "16강", 4: "32강" };
  return labels[fromFinal] ?? `${round}라운드`;
}

function getNormalizedRounds(bracket: Bracket): NormalizedRound[] {
  if (bracket.bracketType === "tournament") {
    const td = bracket.bracketData as TournamentData;
    const mainRounds = td.rounds.filter((r) => r.round > 0);
    return td.rounds.map((r) => ({
      roundKey: r.round,
      label: getRoundLabel(r.round, mainRounds.length),
      matches: r.matches
        .filter((m) => m.status !== "bye")
        .map((m) => ({ matchId: m.matchId, teamA: m.teamA, teamB: m.teamB })),
    }));
  }
  if (bracket.bracketType === "league") {
    const ld = bracket.bracketData as LeagueData;
    return ld.schedule.map((roundMatches, idx) => ({
      roundKey: idx + 1,
      label: `${idx + 1}라운드`,
      matches: roundMatches.map((m) => ({ matchId: m.matchId, teamA: m.teamA, teamB: m.teamB })),
    }));
  }
  return [];
}

type RoundState = { date: string; venue: string; matchTimes: Record<string, string> };

function initRoundState(bracket: Bracket, rounds: NormalizedRound[]): RoundState[] {
  const existing = (bracket.bracketData as TournamentData | LeagueData).roundSchedules ?? [];
  return rounds.map((r) => {
    const ex = existing.find((rs) => rs.round === r.roundKey);
    const matchTimes: Record<string, string> = {};
    for (const mt of ex?.matchTimes ?? []) {
      if (mt.time) matchTimes[mt.matchId] = mt.time;
    }
    return { date: ex?.date ?? "", venue: ex?.venue ?? "", matchTimes };
  });
}

function stateToRoundSchedules(rounds: NormalizedRound[], state: RoundState[]): RoundSchedule[] {
  return rounds
    .map((r, idx) => {
      const s = state[idx];
      const matchTimes: MatchTime[] = Object.entries(s.matchTimes)
        .filter(([, t]) => t)
        .map(([matchId, time]) => ({ matchId, time }));
      return {
        round: r.roundKey,
        date: s.date || undefined,
        venue: s.venue || undefined,
        matchTimes: matchTimes.length > 0 ? matchTimes : undefined,
      } as RoundSchedule;
    })
    .filter((rs) => rs.date || rs.venue || (rs.matchTimes && rs.matchTimes.length > 0));
}

// ===================================================
// 페이지 컴포넌트
// ===================================================
export default function BracketDetailPage({ params }: Props) {
  const api = `/api/brackets/${params.id}`;
  const { data, isLoading, isValidating } = useSWR<ApiResponse<Bracket>>(api, fetcher);

  // 전체 일정 (캘린더용)
  const [resultModal, setResultModal] = useState<{ matchId: string; teamA: string; teamB: string } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [scheduleEdit, setScheduleEdit] = useState(false);
  const [schedDate, setSchedDate] = useState("");
  const [schedTime, setSchedTime] = useState("");
  const [schedVenue, setSchedVenue] = useState("");
  const [schedSaving, setSchedSaving] = useState(false);
  const [schedError, setSchedError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // 라운드 경기 일정
  const [roundScheduleEdit, setRoundScheduleEdit] = useState(false);
  const [roundState, setRoundState] = useState<RoundState[]>([]);
  const [roundSaving, setRoundSaving] = useState(false);
  const [roundError, setRoundError] = useState<string | null>(null);

  const bracket = data?.ok ? data.data : null;

  // 전체 일정 초기화
  useEffect(() => {
    if (bracket) {
      setSchedDate(bracket.eventDate ?? "");
      setSchedTime(bracket.eventTime ?? "");
      setSchedVenue(bracket.venue ?? "");
    }
  }, [bracket]);

  // 라운드 일정 초기화
  const getrounds = useCallback(
    () => (bracket ? getNormalizedRounds(bracket) : []),
    [bracket]
  );

  useEffect(() => {
    if (bracket) {
      const rounds = getNormalizedRounds(bracket);
      setRoundState(initRoundState(bracket, rounds));
    }
  }, [bracket]);

  // ===================================================
  // 핸들러
  // ===================================================
  async function handleSaveSchedule() {
    setSchedSaving(true);
    setSchedError(null);
    try {
      const res = await fetch(`/api/brackets/${params.id}/schedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventDate: schedDate, eventTime: schedTime, venue: schedVenue }),
      });
      const json = await res.json();
      if (json.ok) {
        mutate(api);
        setScheduleEdit(false);
      } else {
        setSchedError(json.message ?? "저장에 실패했습니다.");
      }
    } catch {
      setSchedError("네트워크 오류가 발생했습니다.");
    } finally {
      setSchedSaving(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    setExportError(null);
    try {
      const res = await fetch(`/api/brackets/${params.id}/export`, { method: "POST" });
      const json = await res.json();
      if (json.ok) {
        window.open(json.data.imageUrl, "_blank");
        mutate(api);
      } else {
        setExportError(json.message ?? "이미지 생성에 실패했습니다.");
      }
    } catch {
      setExportError("네트워크 오류가 발생했습니다.");
    } finally {
      setExporting(false);
    }
  }

  async function handleSaveRoundSchedule() {
    if (!bracket) return;
    setRoundSaving(true);
    setRoundError(null);
    try {
      const rounds = getNormalizedRounds(bracket);
      const roundSchedules = stateToRoundSchedules(rounds, roundState);
      const res = await fetch(`/api/brackets/${params.id}/round-schedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roundSchedules }),
      });
      const json = await res.json();
      if (json.ok) {
        mutate(api);
        setRoundScheduleEdit(false);
      } else {
        setRoundError(json.message ?? "저장에 실패했습니다.");
      }
    } catch {
      setRoundError("네트워크 오류가 발생했습니다.");
    } finally {
      setRoundSaving(false);
    }
  }

  function updateRoundField(idx: number, field: "date" | "venue", value: string) {
    setRoundState((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  }

  function updateMatchTime(roundIdx: number, matchId: string, time: string) {
    setRoundState((prev) => {
      const next = [...prev];
      next[roundIdx] = {
        ...next[roundIdx],
        matchTimes: { ...next[roundIdx].matchTimes, [matchId]: time },
      };
      return next;
    });
  }

  // ===================================================
  // 렌더링
  // ===================================================
  if (isLoading) return <div className="text-gray-400 dark:text-gray-500 text-sm">불러오는 중...</div>;
  if (!bracket) return <div className="text-red-500 dark:text-red-400 text-sm">대진표를 찾을 수 없습니다.</div>;

  const normalizedRounds = getrounds();

  return (
    <div className="space-y-5 max-w-5xl">
      {/* 헤더 */}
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

      {exportError && (
        <p className="text-xs text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
          ⚠️ {exportError}
        </p>
      )}

      {/* 전체 일정 (캘린더 표시용) */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm text-gray-800 dark:text-gray-200">📅 대회 전체 일정</h3>
          {!scheduleEdit ? (
            <button onClick={() => setScheduleEdit(true)}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline">수정</button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setScheduleEdit(false);
                  setSchedError(null);
                  setSchedDate(bracket.eventDate ?? "");
                  setSchedTime(bracket.eventTime ?? "");
                  setSchedVenue(bracket.venue ?? "");
                }}
                className="text-xs text-gray-500 dark:text-gray-400 hover:underline">취소</button>
              <button onClick={handleSaveSchedule} disabled={schedSaving}
                className="text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline disabled:opacity-50">
                {schedSaving ? "저장 중..." : "저장"}
              </button>
            </div>
          )}
        </div>

        {scheduleEdit ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">날짜</label>
                <input type="date" value={schedDate} onChange={(e) => setSchedDate(e.target.value)}
                  className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">시간</label>
                <input type="time" value={schedTime} onChange={(e) => setSchedTime(e.target.value)}
                  className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">장소</label>
                <input type="text" value={schedVenue} onChange={(e) => setSchedVenue(e.target.value)}
                  placeholder="예) ○○중학교 체육관"
                  className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            {schedError && (
              <p className="text-xs text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
                ⚠️ {schedError}
              </p>
            )}
          </div>
        ) : bracket.eventDate ? (
          <div className="flex flex-wrap gap-4 text-sm text-gray-700 dark:text-gray-300">
            <span>🗓️ {bracket.eventDate}</span>
            {bracket.eventTime && <span>🕐 {bracket.eventTime}</span>}
            {bracket.venue && <span>📍 {bracket.venue}</span>}
          </div>
        ) : (
          <p className="text-sm text-gray-400 dark:text-gray-500">전체 일정이 설정되지 않았습니다.</p>
        )}
      </div>

      {/* 라운드별 경기 일정 (토너먼트·리그전) */}
      {bracket.bracketType !== "link" && normalizedRounds.length > 0 && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm text-gray-800 dark:text-gray-200">📋 라운드 경기 일정</h3>
            {!roundScheduleEdit ? (
              <button onClick={() => setRoundScheduleEdit(true)}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline">수정</button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setRoundScheduleEdit(false);
                    setRoundError(null);
                    setRoundState(initRoundState(bracket, normalizedRounds));
                  }}
                  className="text-xs text-gray-500 dark:text-gray-400 hover:underline">취소</button>
                <button onClick={handleSaveRoundSchedule} disabled={roundSaving}
                  className="text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline disabled:opacity-50">
                  {roundSaving ? "저장 중..." : "저장"}
                </button>
              </div>
            )}
          </div>

          <div className="space-y-5">
            {normalizedRounds.map((round, rIdx) => {
              const rs = roundState[rIdx];
              if (!rs) return null;
              return (
                <div key={round.roundKey}>
                  {/* 라운드 헤더 */}
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full">
                      {round.label}
                    </span>
                    {roundScheduleEdit ? (
                      <div className="flex flex-1 gap-2">
                        <input
                          type="date"
                          value={rs.date}
                          onChange={(e) => updateRoundField(rIdx, "date", e.target.value)}
                          className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        <input
                          type="text"
                          value={rs.venue}
                          onChange={(e) => updateRoundField(rIdx, "venue", e.target.value)}
                          placeholder="장소"
                          className="flex-1 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {rs.date && `🗓️ ${rs.date}`}{rs.date && rs.venue && " · "}{rs.venue && `📍 ${rs.venue}`}
                        {!rs.date && !rs.venue && <span className="text-gray-300 dark:text-gray-600">일정 미설정</span>}
                      </span>
                    )}
                  </div>

                  {/* 경기 목록 */}
                  {round.matches.length > 0 ? (
                    <div className="space-y-1.5 ml-2">
                      {round.matches.map((match) => (
                        <div key={match.matchId}
                          className="flex items-center gap-2 text-sm border border-gray-100 dark:border-gray-700 rounded-lg px-3 py-2">
                          <span className="text-gray-700 dark:text-gray-300 flex-1">
                            {match.teamA ?? <span className="text-gray-300 dark:text-gray-600">TBD</span>}
                            <span className="text-gray-300 dark:text-gray-600 mx-2">vs</span>
                            {match.teamB ?? <span className="text-gray-300 dark:text-gray-600">TBD</span>}
                          </span>
                          {roundScheduleEdit ? (
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-xs text-gray-400 dark:text-gray-500">시작</span>
                              <input
                                type="time"
                                value={rs.matchTimes[match.matchId] ?? ""}
                                onChange={(e) => updateMatchTime(rIdx, match.matchId, e.target.value)}
                                className="border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-2 py-1 text-xs w-28 focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                          ) : rs.matchTimes[match.matchId] ? (
                            <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">
                              🕐 {rs.matchTimes[match.matchId]}
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-300 dark:text-gray-600 ml-2">배정된 경기 없음</p>
                  )}
                </div>
              );
            })}
          </div>

          {roundError && (
            <p className="mt-3 text-xs text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
              ⚠️ {roundError}
            </p>
          )}
        </div>
      )}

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
                    <span className="text-gray-700 dark:text-gray-300">
                      {m.teamA} <span className="text-gray-300 dark:text-gray-600 mx-2">vs</span> {m.teamB}
                    </span>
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
