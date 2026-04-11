"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import type { SchoolLevel } from "@/types";

const SPORTS = ["축구", "배구", "농구", "배드민턴", "탁구"];
const LEVELS: SchoolLevel[] = ["초등학교", "중학교", "고등학교"];

type SubmitState = "idle" | "loading" | "done" | "error";

export default function TeacherApplyPage() {
  const { data: session } = useSession();

  const [schoolLevel, setSchoolLevel] = useState<SchoolLevel | "">("");
  const [schoolName, setSchoolName] = useState("");
  const [sport, setSport] = useState("");
  const [teamCount, setTeamCount] = useState<number | "">(1);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<SubmitState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);

  const teacherName = session?.user?.name ?? "";
  const teacherEmail = session?.user?.email ?? "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!schoolLevel || !schoolName.trim() || !sport || !teamCount || !file) {
      setError("모든 항목을 입력하고 신청서 파일을 첨부해주세요.");
      return;
    }

    setState("loading");
    setError(null);

    const formData = new FormData();
    formData.append("schoolLevel", schoolLevel);
    formData.append("schoolName", schoolName.trim());
    formData.append("sport", sport);
    formData.append("teamCount", String(teamCount));
    formData.append("teacherName", teacherName);
    formData.append("teacherEmail", teacherEmail);
    formData.append("file", file);

    try {
      const res = await fetch("/api/applications", { method: "POST", body: formData });
      const json = await res.json();
      if (!json.ok) throw new Error(json.message);
      setSubmissionId(json.data.submissionId);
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
          <div className="w-12 h-12 bg-green-100 dark:bg-green-900/40 rounded-full flex items-center justify-center mx-auto">
            <span className="text-green-600 dark:text-green-400 text-2xl">✓</span>
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100">참가신청이 완료되었습니다</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">접수 번호: {submissionId}</p>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 dark:text-gray-500">
            서류 확인 후 최종 접수 처리됩니다. 문의는 대회 운영 담당자에게 연락해주세요.
          </p>
          <button
            onClick={() => {
              setState("idle");
              setSchoolLevel("");
              setSchoolName("");
              setSport("");
              setTeamCount(1);
              setFile(null);
              setSubmissionId(null);
            }}
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            추가 신청하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">참가신청</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          신청서를 제출하면 관리자 서류 확인 후 최종 접수됩니다.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* 담당교사 정보 */}
        <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 space-y-2">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">담당교사 정보 (로그인 계정)</p>
          <div className="flex gap-4 text-sm">
            <span className="text-gray-700 dark:text-gray-300 font-medium">{teacherName || "—"}</span>
            <span className="text-gray-400 dark:text-gray-500">{teacherEmail || "—"}</span>
          </div>
        </div>

        {/* 학교급 */}
        <div>
          <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">학교급</label>
          <div className="flex gap-2">
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setSchoolLevel(l)}
                className={`flex-1 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                  schoolLevel === l
                    ? "bg-blue-600 border-blue-600 text-white"
                    : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* 학교명 */}
        <div>
          <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1.5">학교명</label>
          <input
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="○○중학교"
            className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* 종목 */}
        <div>
          <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">종목</label>
          <div className="flex flex-wrap gap-2">
            {SPORTS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSport(s)}
                className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  sport === s
                    ? "bg-blue-600 border-blue-600 text-white"
                    : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* 참가 팀 수 */}
        <div>
          <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1.5">참가 팀 수</label>
          <input
            type="number"
            min={1}
            max={64}
            value={teamCount}
            onChange={(e) => setTeamCount(e.target.value === "" ? "" : Number(e.target.value))}
            className="w-28 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* 신청서 파일 */}
        <div>
          <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1.5">
            신청서 파일 <span className="text-gray-400 dark:text-gray-500 font-normal">(PDF · JPG · PNG, 최대 10MB)</span>
          </label>
          <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 transition-colors">
            {file ? (
              <div className="text-center px-4">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{file.name}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">클릭하여 파일 선택</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">직인 날인된 신청서</p>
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

        {error && (
          <p className="text-sm text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={state === "loading"}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-medium text-sm sm:text-base transition-colors"
        >
          {state === "loading" ? "제출 중..." : "참가신청 제출"}
        </button>
      </form>
    </div>
  );
}
