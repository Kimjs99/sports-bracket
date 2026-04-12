"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import type { SchoolLevel } from "@/types";

const SPORTS: { name: string; emoji: string }[] = [
  { name: "축구",    emoji: "⚽" },
  { name: "배구",    emoji: "🏐" },
  { name: "농구",    emoji: "🏀" },
  { name: "배드민턴", emoji: "🏸" },
  { name: "탁구",    emoji: "🏓" },
];

const LEVELS: { name: SchoolLevel; emoji: string }[] = [
  { name: "초등학교", emoji: "🏫" },
  { name: "중학교",  emoji: "🏫" },
  { name: "고등학교", emoji: "🏫" },
];

type SportEntry = { sport: string; teamCount: number };
type SubmitState = "idle" | "loading" | "done" | "error";

export default function TeacherApplyPage() {
  const { data: session } = useSession();

  const [schoolLevel, setSchoolLevel] = useState<SchoolLevel | "">("");
  const [schoolName, setSchoolName] = useState("");
  const [selectedSports, setSelectedSports] = useState<SportEntry[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<SubmitState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [submissionIds, setSubmissionIds] = useState<string[]>([]);

  const teacherName = session?.user?.name ?? "";
  const teacherEmail = session?.user?.email ?? "";

  function toggleSport(sportName: string) {
    setSelectedSports((prev) => {
      const exists = prev.find((s) => s.sport === sportName);
      if (exists) return prev.filter((s) => s.sport !== sportName);
      return [...prev, { sport: sportName, teamCount: 1 }];
    });
  }

  function updateTeamCount(sportName: string, count: number) {
    setSelectedSports((prev) =>
      prev.map((s) => s.sport === sportName ? { ...s, teamCount: Math.max(1, Math.min(64, count)) } : s)
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!schoolLevel || !schoolName.trim() || selectedSports.length === 0) {
      setError("학교급, 학교명, 참가 종목을 모두 입력해주세요.");
      return;
    }

    setState("loading");
    setError(null);

    // 종목별로 순차 제출 (파일은 각 요청에 포함)
    const ids: string[] = [];
    try {
      for (const entry of selectedSports) {
        const formData = new FormData();
        formData.append("schoolLevel", schoolLevel);
        formData.append("schoolName", schoolName.trim());
        formData.append("sport", entry.sport);
        formData.append("teamCount", String(entry.teamCount));
        formData.append("teacherName", teacherName);
        formData.append("teacherEmail", teacherEmail);
        if (file) formData.append("file", file);

        const res = await fetch("/api/applications", { method: "POST", body: formData });
        const json = await res.json();
        if (!json.ok) throw new Error(`[${entry.sport}] ${json.message}`);
        ids.push(json.data.submissionId);
      }
      setSubmissionIds(ids);
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "제출 중 오류가 발생했습니다.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className="max-w-md">
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 bg-green-100 dark:bg-green-900/40 rounded-full flex items-center justify-center mx-auto text-2xl">
            ✅
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100">참가신청이 완료되었습니다</h3>
            <div className="mt-2 space-y-0.5">
              {submissionIds.map((id, i) => (
                <p key={id} className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedSports[i]?.sport} 접수번호: {id}
                </p>
              ))}
            </div>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 dark:text-gray-500">
            서류 확인 후 최종 접수 처리됩니다. 문의는 대회 운영 담당자에게 연락해주세요.
          </p>
          <button
            onClick={() => {
              setState("idle");
              setSchoolLevel("");
              setSchoolName("");
              setSelectedSports([]);
              setFile(null);
              setSubmissionIds([]);
            }}
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            ➕ 추가 신청하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">📋 참가신청</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          신청서를 제출하면 관리자 서류 확인 후 최종 접수됩니다.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* 담당교사 정보 */}
        <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 space-y-2">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">👤 담당교사 정보 (로그인 계정)</p>
          <div className="flex gap-4 text-sm">
            <span className="text-gray-700 dark:text-gray-300 font-medium">{teacherName || "—"}</span>
            <span className="text-gray-400 dark:text-gray-500">{teacherEmail || "—"}</span>
          </div>
        </div>

        {/* 학교급 */}
        <div>
          <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">🏫 학교급</label>
          <div className="flex gap-2">
            {LEVELS.map(({ name, emoji }) => (
              <button
                key={name}
                type="button"
                onClick={() => setSchoolLevel(name)}
                className={`flex-1 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                  schoolLevel === name
                    ? "bg-blue-600 border-blue-600 text-white"
                    : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                }`}
              >
                {emoji} {name}
              </button>
            ))}
          </div>
        </div>

        {/* 학교명 */}
        <div>
          <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1.5">🏢 학교명</label>
          <input
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="○○중학교"
            className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* 종목 + 팀 수 (다중 선택, 인라인 입력) */}
        <div>
          <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
            🏅 참가 종목 및 팀 수 <span className="text-xs font-normal text-gray-400">(복수 선택 가능)</span>
          </label>
          <div className="space-y-2">
            {SPORTS.map(({ name, emoji }) => {
              const entry = selectedSports.find((s) => s.sport === name);
              const selected = !!entry;
              return (
                <div key={name} className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                  selected
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                    : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                }`}>
                  <button
                    type="button"
                    onClick={() => toggleSport(name)}
                    className="flex items-center gap-2 flex-1 text-left"
                  >
                    <span className={`w-5 h-5 rounded flex items-center justify-center border text-xs transition-colors ${
                      selected
                        ? "bg-blue-600 border-blue-600 text-white"
                        : "border-gray-300 dark:border-gray-600"
                    }`}>
                      {selected ? "✓" : ""}
                    </span>
                    <span className={`text-sm font-medium ${selected ? "text-blue-700 dark:text-blue-300" : "text-gray-700 dark:text-gray-300"}`}>
                      {emoji} {name}
                    </span>
                  </button>
                  {selected && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs text-gray-500 dark:text-gray-400">참가팀</span>
                      <button
                        type="button"
                        onClick={() => updateTeamCount(name, (entry?.teamCount ?? 1) - 1)}
                        className="w-6 h-6 rounded border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center text-sm font-bold"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={64}
                        value={entry?.teamCount ?? 1}
                        onChange={(e) => updateTeamCount(name, Number(e.target.value))}
                        className="w-12 text-center border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded px-1 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => updateTeamCount(name, (entry?.teamCount ?? 1) + 1)}
                        className="w-6 h-6 rounded border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center text-sm font-bold"
                      >
                        +
                      </button>
                      <span className="text-xs text-gray-400">팀</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {selectedSports.length > 0 && (
            <p className="mt-2 text-xs text-blue-600 dark:text-blue-400">
              선택됨: {selectedSports.map((s) => `${s.sport} ${s.teamCount}팀`).join(", ")}
            </p>
          )}
        </div>

        {/* 신청서 파일 */}
        <div>
          <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1.5">
            📎 신청서 파일 <span className="text-xs font-normal text-blue-500 dark:text-blue-400">(선택)</span>
            <span className="text-gray-400 dark:text-gray-500 font-normal text-xs"> · PDF · JPG · PNG, 최대 10MB</span>
          </label>
          <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 transition-colors">
            {file ? (
              <div className="text-center px-4">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">📄 {file.name}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); setFile(null); }}
                  className="mt-1 text-xs text-red-400 hover:text-red-600"
                >
                  × 파일 제거
                </button>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">📁 클릭하여 파일 선택</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">나중에 제출해도 됩니다</p>
              </div>
            )}
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        {(error || state === "error") && (
          <p className="text-sm text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
            ⚠️ {error}
          </p>
        )}

        <button
          type="submit"
          disabled={state === "loading"}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-medium text-sm sm:text-base transition-colors"
        >
          {state === "loading" ? "🔄 제출 중..." : "📤 참가신청 제출"}
        </button>
      </form>
    </div>
  );
}
