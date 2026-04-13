"use client";

import { useState, useEffect } from "react";
import type { SchoolLevel, School, Sport } from "@/types";

interface SchoolSportSelectorProps {
  onSelect: (school: School, sport: Sport) => void;
}

export function SchoolSportSelector({ onSelect }: SchoolSportSelectorProps) {
  const [level, setLevel] = useState<SchoolLevel | "">("");
  const [schools, setSchools] = useState<School[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [sports, setSports] = useState<Sport[]>([]);
  const [selectedSport, setSelectedSport] = useState<Sport | null>(null);

  useEffect(() => {
    if (!level) { setSchools([]); setSelectedSchool(null); return; }
    fetch(`/api/schools?level=${encodeURIComponent(level)}`)
      .then((r) => r.json())
      .then((j) => setSchools(j.ok ? j.data : []));
  }, [level]);

  useEffect(() => {
    fetch("/api/sports")
      .then((r) => r.json())
      .then((j) => setSports(j.ok ? j.data : []));
  }, []);

  function handleConfirm() {
    if (selectedSchool && selectedSport) onSelect(selectedSchool, selectedSport);
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-5 max-w-sm">
      <h2 className="font-semibold text-base text-gray-900 dark:text-gray-100">학교 · 종목 선택</h2>

      {/* 학교급 */}
      <div>
        <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1.5">학교급</label>
        <div className="flex gap-2">
          {(["초등학교", "중학교", "고등학교"] as SchoolLevel[]).map((l) => (
            <button
              key={l}
              onClick={() => { setLevel(l); setSelectedSchool(null); }}
              className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                level === l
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
      {schools.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1.5">학교명</label>
          <select
            className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={selectedSchool?.name ?? ""}
            onChange={(e) => {
              const s = schools.find((x) => x.name === e.target.value) ?? null;
              setSelectedSchool(s);
            }}
          >
            <option value="">학교 선택</option>
            {schools.map((s) => (
              <option key={s.name} value={s.name}>{s.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* 종목 */}
      {sports.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1.5">종목</label>
          <div className="flex flex-wrap gap-2">
            {sports.map((sp) => (
              <button
                key={sp.id}
                onClick={() => setSelectedSport(sp)}
                className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  selectedSport?.id === sp.id
                    ? "bg-blue-600 border-blue-600 text-white"
                    : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                }`}
              >
                {sp.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={handleConfirm}
        disabled={!selectedSchool || !selectedSport}
        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
      >
        확인
      </button>
    </div>
  );
}
