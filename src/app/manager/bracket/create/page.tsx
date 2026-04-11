"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { BracketType, SchoolLevel } from "@/types";

const SPORTS = ["축구", "배구", "농구", "배드민턴", "탁구"];

export default function BracketCreatePage() {
  const router = useRouter();
  const [sport, setSport] = useState("");
  const [level, setLevel] = useState<SchoolLevel | "">("");
  const [bracketType, setBracketType] = useState<BracketType>("tournament");
  const [teamsRaw, setTeamsRaw] = useState("");
  const [groupCount, setGroupCount] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const teams = teamsRaw.split("\n").map((t) => t.trim()).filter(Boolean);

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
        body: JSON.stringify({ sport, schoolLevel: level, bracketType, teams, groupCount }),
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
          {([["tournament","토너먼트"],["league","리그전"],["link","링크전"]] as [BracketType,string][]).map(([v,label]) => (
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

      {/* 팀 목록 */}
      <div>
        <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
          팀 목록 <span className="text-gray-400 dark:text-gray-500 font-normal">(한 줄에 한 팀, 현재 {teams.length}팀)</span>
        </label>
        <textarea rows={8} value={teamsRaw} onChange={(e) => setTeamsRaw(e.target.value)}
          placeholder={"○○중학교A\n△△중학교\n□□중학교B"}
          className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
      </div>

      {error && (
        <p className="text-sm text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button onClick={handleCreate} disabled={loading}
        className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-medium text-sm sm:text-base transition-colors">
        {loading ? "생성 중..." : "대진표 생성"}
      </button>
    </div>
  );
}
