"use client";

import type { Standing } from "@/types";

interface LeagueTableProps {
  standings: Standing[];
  title?: string;
}

export function LeagueTable({ standings, title }: LeagueTableProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      {title && (
        <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100">{title}</h3>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400 text-xs uppercase">
              <th className="px-4 py-2 text-left w-6">#</th>
              <th className="px-4 py-2 text-left">팀</th>
              <th className="px-3 py-2 text-center">경기</th>
              <th className="px-3 py-2 text-center">승</th>
              <th className="px-3 py-2 text-center">무</th>
              <th className="px-3 py-2 text-center">패</th>
              <th className="px-3 py-2 text-center">득점</th>
              <th className="px-3 py-2 text-center">실점</th>
              <th className="px-3 py-2 text-center">득실</th>
              <th className="px-3 py-2 text-center font-bold">승점</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {standings.map((s, idx) => (
              <tr key={s.team}
                className={idx === 0
                  ? "bg-blue-50 dark:bg-blue-950/30"
                  : "hover:bg-gray-50 dark:hover:bg-gray-700/40"}>
                <td className="px-4 py-2.5 text-gray-400 dark:text-gray-500 text-xs">{idx + 1}</td>
                <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-gray-100">{s.team}</td>
                <td className="px-3 py-2.5 text-center text-gray-600 dark:text-gray-400">{s.played}</td>
                <td className="px-3 py-2.5 text-center text-green-600 dark:text-green-400 font-medium">{s.won}</td>
                <td className="px-3 py-2.5 text-center text-gray-400 dark:text-gray-500">{s.drawn}</td>
                <td className="px-3 py-2.5 text-center text-red-500 dark:text-red-400">{s.lost}</td>
                <td className="px-3 py-2.5 text-center text-gray-600 dark:text-gray-400">{s.goalsFor}</td>
                <td className="px-3 py-2.5 text-center text-gray-600 dark:text-gray-400">{s.goalsAgainst}</td>
                <td className="px-3 py-2.5 text-center text-gray-600 dark:text-gray-400">
                  {s.goalsFor - s.goalsAgainst > 0 ? `+${s.goalsFor - s.goalsAgainst}` : s.goalsFor - s.goalsAgainst}
                </td>
                <td className="px-3 py-2.5 text-center font-bold text-blue-700 dark:text-blue-400">{s.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
