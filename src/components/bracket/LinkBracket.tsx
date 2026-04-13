"use client";

import type { LinkData } from "@/types";
import { LeagueTable } from "./LeagueTable";
import { BracketViewer } from "./BracketViewer";

interface LinkBracketProps {
  data: LinkData;
}

export function LinkBracket({ data }: LinkBracketProps) {
  return (
    <div id="bracket-container" className="space-y-6">
      {/* 조별 리그 */}
      <section>
        <h2 className="text-base font-semibold text-gray-800 dark:text-gray-200 mb-3">조별 리그</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.groups.map((group) => (
            <div key={group.groupName}>
              <LeagueTable standings={group.standings} title={group.groupName} />
              <div className="mt-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700 text-sm">
                {group.schedule.flat().map((match) => (
                  <div key={match.matchId} className="px-4 py-2 flex items-center justify-between">
                    <span className="text-gray-700 dark:text-gray-300 truncate max-w-[100px]">{match.teamA}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium mx-2 ${
                      match.status === "completed"
                        ? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400"
                        : "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500"
                    }`}>
                      {match.status === "completed" ? "완료" : "예정"}
                    </span>
                    <span className="text-gray-700 dark:text-gray-300 truncate max-w-[100px] text-right">{match.teamB}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 녹아웃 토너먼트 */}
      {data.knockout && (
        <section>
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-200 mb-3">녹아웃 토너먼트</h2>
          <BracketViewer data={data.knockout} />
        </section>
      )}

      {!data.knockout && (
        <div className="text-sm text-gray-400 dark:text-gray-500 text-center py-4 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
          조별 리그 완료 후 토너먼트 대진이 생성됩니다.
        </div>
      )}
    </div>
  );
}
