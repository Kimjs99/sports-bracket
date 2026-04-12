"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { BracketType, SchoolLevel } from "@/types";
import type { TeamEntry } from "@/app/api/manager/teams/route";

const SPORTS = ["축구", "배구", "농구", "배드민턴", "탁구"];

export default function BracketCreatePage() {
  const router = useRouter();

  // 기본 선택
  const [sport, setSport] = useState("");
  const [level, setLevel] = useState<SchoolLevel | "">("");
  const [bracketType, setBracketType] = useState<BracketType>("tournament");
  const [groupCount, setGroupCount] = useState(2);

  // 팀 선택 (참가신청 기반)
  const [appliedTeams, setAppliedTeams] = useState<TeamEntry[]>([]);
  const [selectedNames, setSelectedNames] = useState<Set<string>>(new Set());
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [teamsError, setTeamsError] = useState<string | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [teamsRaw, setTeamsRaw] = useState("");

  // 전체 일정 (캘린더용)
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [venue, setVenue] = useState("");

  // 생성
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 종목 + 학교급 선택 시 참가신청 목록 자동 로드
  useEffect(() => {
    if (!sport || !level) {
      setAppliedTeams([]);
      setSelectedNames(new Set());
      return;
    }
    setTeamsLoading(true);
    setTeamsError(null);
    fetch(`/api/manager/teams?sport=${encodeURIComponent(sport)}&level=${encodeURIComponent(level)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) {
          const data: TeamEntry[] = json.data;
          setAppliedTeams(data);
          // 기본값: 전체 팀 선택
          setSelectedNames(new Set(data.flatMap((s) => s.teamNames)));
        } else {
          setTeamsError(json.message ?? "참가신청 목록을 불러오지 못했습니다.");
        }
      })
      .catch(() => setTeamsError("네트워크 오류: 참가신청 목록을 불러올 수 없습니다."))
      .finally(() => setTeamsLoading(false));
  }, [sport, level]);

  const toggleTeamName = (name: string) => {
    setSelectedNames((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const toggleSchool = (school: TeamEntry) => {
    const allSelected = school.teamNames.every((n) => selectedNames.has(n));
    setSelectedNames((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        school.teamNames.forEach((n) => next.delete(n));
      } else {
        school.teamNames.forEach((n) => next.add(n));
      }
      return next;
    });
  };

  // 최종 팀 목록: 참가신청 순서 유지
  const teams = manualMode
    ? teamsRaw.split("\n").map((t) => t.trim()).filter(Boolean)
    : appliedTeams.flatMap((s) => s.teamNames).filter((n) => selectedNames.has(n));

  async function handleCreate() {
    if (!sport || !level || teams.length < 2) {
      setError("종목, 학교급, 팀 목록(최소 2팀)을 입력하세요.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/brackets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sport,
          schoolLevel: level,
          bracketType,
          teams,
          groupCount,
          eventDate: eventDate || undefined,
          eventTime: eventTime || undefined,
          venue: venue || undefined,
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.message);
      router.push(`/manager/bracket/${json.data.bracketId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "생성 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg space-y-6">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">대진표 생성</h2>

      {/* 종목 */}
      <div>
        <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">종목</label>
        <div className="flex flex-wrap gap-2">
          {SPORTS.map((s) => (
            <button key={s} onClick={() => setSport(s)}
              className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                sport === s
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              }`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* 학교급 */}
      <div>
        <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">학교급</label>
        <div className="flex gap-2">
          {(["초등학교", "중학교", "고등학교"] as SchoolLevel[]).map((l) => (
            <button key={l} onClick={() => setLevel(l)}
              className={`flex-1 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                level === l
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              }`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* 대진 방식 */}
      <div>
        <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">대진 방식</label>
        <div className="grid grid-cols-3 gap-2">
          {([["tournament", "토너먼트"], ["league", "리그전"], ["link", "링크전"]] as [BracketType, string][]).map(([v, label]) => (
            <button key={v} onClick={() => setBracketType(v)}
              className={`py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                bracketType === v
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              }`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 조 수 (링크전만) */}
      {bracketType === "link" && (
        <div>
          <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">조 수</label>
          <input type="number" min={2} max={8} value={groupCount}
            onChange={(e) => setGroupCount(Number(e.target.value))}
            className="w-24 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      )}

      {/* 참가 팀 선택 */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
            🏫 참가 팀 선택
            {!manualMode && teams.length > 0 && (
              <span className="ml-2 text-blue-600 dark:text-blue-400 font-semibold">{teams.length}팀 선택됨</span>
            )}
          </p>
          <button
            type="button"
            onClick={() => setManualMode((v) => !v)}
            className="text-xs text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 underline"
          >
            {manualMode ? "참가신청 목록으로" : "직접 입력"}
          </button>
        </div>

        {manualMode ? (
          <div>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-1.5">한 줄에 팀명 하나씩 입력 (현재 {teamsRaw.split("\n").map(t => t.trim()).filter(Boolean).length}팀)</p>
            <textarea
              rows={8}
              value={teamsRaw}
              onChange={(e) => setTeamsRaw(e.target.value)}
              placeholder={"○○중학교A\n△△중학교\n□□중학교B"}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
        ) : !sport || !level ? (
          <p className="text-sm text-gray-400 dark:text-gray-500">종목과 학교급을 선택하면 참가신청 학교가 표시됩니다.</p>
        ) : teamsLoading ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 animate-pulse">참가신청 목록 불러오는 중...</p>
        ) : teamsError ? (
          <p className="text-sm text-red-500 dark:text-red-400">⚠️ {teamsError}</p>
        ) : appliedTeams.length === 0 ? (
          <div className="space-y-2">
            <p className="text-sm text-amber-600 dark:text-amber-400">
              ⚠️ {sport} {level} 참가신청 학교가 없습니다.
            </p>
            <button
              type="button"
              onClick={() => setManualMode(true)}
              className="text-xs text-blue-600 dark:text-blue-400 underline"
            >
              직접 입력으로 전환
            </button>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {appliedTeams.map((school) => {
              const allSelected = school.teamNames.every((n) => selectedNames.has(n));
              const someSelected = school.teamNames.some((n) => selectedNames.has(n));
              return (
                <div key={school.schoolName} className="border border-gray-100 dark:border-gray-700 rounded-lg p-3">
                  {/* 학교 헤더 */}
                  <div className="flex items-center gap-2 mb-1.5">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(el) => { if (el) el.indeterminate = !allSelected && someSelected; }}
                      onChange={() => toggleSchool(school)}
                      className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                    />
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{school.schoolName}</span>
                    {school.docConfirmed && (
                      <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-1.5 py-0.5 rounded-full">서류완료</span>
                    )}
                    <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">{school.teamCount}팀</span>
                  </div>

                  {/* 개별 팀 체크박스 (2팀 이상인 경우) */}
                  {school.teamNames.length > 1 && (
                    <div className="ml-6 flex flex-wrap gap-x-4 gap-y-1">
                      {school.teamNames.map((name) => (
                        <label key={name} className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedNames.has(name)}
                            onChange={() => toggleTeamName(name)}
                            className="w-3.5 h-3.5 rounded text-blue-600"
                          />
                          <span className="text-xs text-gray-600 dark:text-gray-400">{name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 전체 선택/해제 */}
        {!manualMode && appliedTeams.length > 0 && (
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => setSelectedNames(new Set(appliedTeams.flatMap((s) => s.teamNames)))}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              전체 선택
            </button>
            <button
              type="button"
              onClick={() => setSelectedNames(new Set())}
              className="text-xs text-gray-500 dark:text-gray-400 hover:underline"
            >
              전체 해제
            </button>
          </div>
        )}
      </div>

      {/* 대진 일정 (전체 — 캘린더 표시용) */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 space-y-3">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
          📅 대회 전체 일정 <span className="text-xs font-normal text-gray-400">(선택 · 공개 캘린더 표시용)</span>
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500">라운드별 세부 일정은 대진표 생성 후 상세 페이지에서 입력합니다.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">대회 시작일</label>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">시작 시간</label>
            <input
              type="time"
              value={eventTime}
              onChange={(e) => setEventTime(e.target.value)}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">장소</label>
          <input
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="예) ○○중학교 체육관"
            className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button
        onClick={handleCreate}
        disabled={loading || teams.length < 2}
        className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-medium text-sm sm:text-base transition-colors"
      >
        {loading ? "생성 중..." : `대진표 생성 (${teams.length}팀)`}
      </button>
    </div>
  );
}
