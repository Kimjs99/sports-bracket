"use client";

import { useState, useEffect } from "react";
import type { UserRole } from "@/types";

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "전체 관리자",
  MANAGER: "종목 관리자",
  TEACHER: "담당교사",
};

function generateCode(length = 8): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 문자 제외
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function maskCode(code: string): string {
  if (code.length <= 3) return "***";
  return code.slice(0, 3) + "*".repeat(code.length - 3);
}

interface CodeEntry {
  role: UserRole;
  code: string;
  updatedAt: string;
}

export default function AdminCodesPage() {
  const [codes, setCodes] = useState<CodeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<UserRole | null>(null);
  const [editMode, setEditMode] = useState<UserRole | null>(null);
  const [editValue, setEditValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<UserRole | null>(null);

  useEffect(() => {
    fetch("/api/admin/role-codes")
      .then(r => r.json())
      .then(json => {
        if (json.ok) setCodes(json.data);
      })
      .finally(() => setLoading(false));
  }, []);

  async function saveCode(role: UserRole, code: string) {
    setSaving(role);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/admin/role-codes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, code }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.message);
      setCodes(prev => prev.map(c => c.role === role ? { ...c, code, updatedAt: new Date().toISOString() } : c));
      setEditMode(null);
      setRevealed(role);
      setSuccess(`${ROLE_LABELS[role]} 코드가 변경되었습니다.`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "오류가 발생했습니다.");
    } finally {
      setSaving(null);
    }
  }

  const roles: UserRole[] = ["ADMIN", "MANAGER", "TEACHER"];

  return (
    <div className="max-w-xl space-y-6">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">접근 코드 관리</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        역할별 접근 코드를 관리합니다. 코드를 변경하면 기존 코드로는 로그인할 수 없습니다.
      </p>

      {error && (
        <p className="text-sm text-red-500 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
      {success && (
        <p className="text-sm text-green-600 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2">
          {success}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-gray-400 animate-pulse">불러오는 중...</p>
      ) : (
        <div className="space-y-4">
          {roles.map(role => {
            const entry = codes.find(c => c.role === role);
            const currentCode = entry?.code ?? "";
            const isEditing = editMode === role;
            const isRevealed = revealed === role;

            return (
              <div key={role} className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-800 dark:text-gray-200">{ROLE_LABELS[role]}</p>
                    {entry?.updatedAt && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                        마지막 변경: {new Date(entry.updatedAt).toLocaleString("ko-KR")}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="text-sm font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                      {currentCode ? (isRevealed ? currentCode : maskCode(currentCode)) : "미설정"}
                    </code>
                    {currentCode && (
                      <button
                        onClick={() => setRevealed(isRevealed ? null : role)}
                        className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      >
                        {isRevealed ? "숨기기" : "보기"}
                      </button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editValue}
                      onChange={e => setEditValue(e.target.value.toUpperCase())}
                      maxLength={20}
                      placeholder="새 코드 입력 (6자 이상)"
                      className="flex-1 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                    <button
                      onClick={() => saveCode(role, editValue)}
                      disabled={saving === role || editValue.length < 6}
                      className="px-3 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white rounded-lg text-sm font-medium"
                    >
                      저장
                    </button>
                    <button
                      onClick={() => { setEditMode(null); setEditValue(""); }}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 rounded-lg text-sm"
                    >
                      취소
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const newCode = generateCode();
                        saveCode(role, newCode);
                      }}
                      disabled={saving !== null}
                      className="flex-1 py-2 border border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
                    >
                      {saving === role ? "변경 중..." : "무작위 코드 생성"}
                    </button>
                    <button
                      onClick={() => { setEditMode(role); setEditValue(currentCode); }}
                      className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg text-sm transition-colors"
                    >
                      직접 입력
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4">
        <p className="text-sm text-amber-700 dark:text-amber-400 font-medium">주의사항</p>
        <ul className="mt-1.5 text-xs text-amber-600 dark:text-amber-500 space-y-1 list-disc list-inside">
          <li>코드를 변경하면 기존 코드로 로그인한 사용자는 다음 로그인 시 새 코드를 입력해야 합니다.</li>
          <li>코드는 역할별로 공유되므로, 해당 역할의 모든 사용자가 같은 코드를 사용합니다.</li>
          <li>코드 유출 시 즉시 변경하세요.</li>
        </ul>
      </div>
    </div>
  );
}
