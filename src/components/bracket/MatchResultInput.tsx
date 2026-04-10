"use client";

import { useState } from "react";

interface MatchResultInputProps {
  bracketId: string;
  matchId: string;
  teamA: string;
  teamB: string;
  onClose: () => void;
  onSaved: () => void;
}

export function MatchResultInput({
  bracketId,
  matchId,
  teamA,
  teamB,
  onClose,
  onSaved,
}: MatchResultInputProps) {
  const [scoreA, setScoreA] = useState("");
  const [scoreB, setScoreB] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const a = Number(scoreA);
    const b = Number(scoreB);
    if (isNaN(a) || isNaN(b) || a < 0 || b < 0) {
      setError("0 이상의 숫자를 입력하세요.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/brackets/${bracketId}/result`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId, scoreA: a, scoreB: b }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.message);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">경기 결과 입력</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-3">
            {/* Team A */}
            <div className="flex-1 text-center">
              <p className="text-xs text-gray-500 mb-1 truncate">{teamA}</p>
              <input
                type="number"
                min={0}
                value={scoreA}
                onChange={(e) => setScoreA(e.target.value)}
                className="w-full text-center text-2xl font-bold border border-gray-300 rounded-lg py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0"
                required
              />
            </div>
            <span className="text-gray-400 font-bold text-xl">:</span>
            {/* Team B */}
            <div className="flex-1 text-center">
              <p className="text-xs text-gray-500 mb-1 truncate">{teamB}</p>
              <input
                type="number"
                min={0}
                value={scoreB}
                onChange={(e) => setScoreB(e.target.value)}
                className="w-full text-center text-2xl font-bold border border-gray-300 rounded-lg py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0"
                required
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-500 text-center">{error}</p>}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
            >
              {loading ? "저장 중..." : "저장"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
