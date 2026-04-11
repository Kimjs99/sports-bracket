"use client";

import { memo } from "react";
import type { TournamentData, TournamentMatch, TournamentRound } from "@/types";

interface BracketViewerProps {
  data: TournamentData;
}

const MATCH_W = 140;
const MATCH_H = 52;
const MATCH_GAP = 16;
const ROUND_GAP = 80;
const PADDING = 24;

function getRoundLayout(rounds: TournamentRound[]) {
  return rounds.map((round, ri) => {
    const step = Math.pow(2, ri) * (MATCH_H + MATCH_GAP);
    const offset = (step - MATCH_H) / 2;
    return { round, ri, step, offset };
  });
}

const MatchBox = memo(function MatchBox({ match, x, y }: { match: TournamentMatch; x: number; y: number }) {
  const isDone = match.status === "completed";
  return (
    <g>
      <rect
        x={x} y={y} width={MATCH_W} height={MATCH_H} rx={6}
        fill="var(--bracket-bg)"
        stroke={isDone ? "var(--bracket-border-done)" : "var(--bracket-border)"}
        strokeWidth={isDone ? 1.5 : 1}
      />
      <line
        x1={x} y1={y + MATCH_H / 2} x2={x + MATCH_W} y2={y + MATCH_H / 2}
        stroke="var(--bracket-border)" strokeWidth={1}
      />
      <text x={x + 8} y={y + MATCH_H / 4 + 5} fontSize={11}
        fill={match.teamA ? "var(--bracket-text)" : "var(--bracket-text-muted)"}
        fontFamily="system-ui, sans-serif">
        {match.teamA ?? "TBD"}
      </text>
      <text x={x + 8} y={y + (3 * MATCH_H) / 4 + 5} fontSize={11}
        fill={match.teamB ? "var(--bracket-text)" : "var(--bracket-text-muted)"}
        fontFamily="system-ui, sans-serif">
        {match.teamB ?? "TBD"}
      </text>
    </g>
  );
});

const MainBracketSVG = memo(function MainBracketSVG({ mainRounds }: { mainRounds: TournamentRound[] }) {
  const layout = getRoundLayout(mainRounds);
  const totalRounds = mainRounds.length;
  const maxMatches = mainRounds[0]?.matches.length ?? 1;

  const svgWidth = PADDING * 2 + totalRounds * (MATCH_W + ROUND_GAP) - ROUND_GAP;
  const svgHeight = PADDING * 2 + maxMatches * (MATCH_H + MATCH_GAP) - MATCH_GAP;

  return (
    <div className="overflow-x-auto bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <svg width={svgWidth} height={svgHeight} xmlns="http://www.w3.org/2000/svg">
        {layout.map(({ round, ri, step, offset }) => {
          const x = PADDING + ri * (MATCH_W + ROUND_GAP);
          const isFinal = ri === totalRounds - 1;
          return (
            <g key={ri}>
              <text x={x + MATCH_W / 2} y={14} textAnchor="middle" fontSize={11} fontWeight={600}
                fill="var(--bracket-header-text)" fontFamily="system-ui, sans-serif">
                {isFinal ? "결승" : `${round.round}라운드`}
              </text>
              {round.matches.map((match, mi) => {
                const y = PADDING + offset + mi * step;
                const nextX = x + MATCH_W;
                const nextY = y + MATCH_H / 2;
                return (
                  <g key={match.matchId}>
                    <MatchBox match={match} x={x} y={y} />
                    {!isFinal && (
                      <>
                        <line x1={nextX} y1={nextY} x2={nextX + ROUND_GAP / 2} y2={nextY}
                          stroke="var(--bracket-line)" strokeWidth={1} />
                        <line
                          x1={nextX + ROUND_GAP / 2} y1={nextY}
                          x2={nextX + ROUND_GAP / 2}
                          y2={PADDING + Math.floor(mi / 2) * step * 2 + (step - MATCH_H) / 2 + MATCH_H / 2}
                          stroke="var(--bracket-line)" strokeWidth={1}
                        />
                      </>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
});

export const BracketViewer = memo(function BracketViewer({ data }: BracketViewerProps) {
  const hasPrelim = data.rounds[0]?.round === 0;
  const prelimRound = hasPrelim ? data.rounds[0] : null;
  const mainRounds = hasPrelim ? data.rounds.slice(1) : data.rounds;

  return (
    <div id="bracket-container" className="space-y-4">
      {/* 예선 라운드 */}
      {prelimRound && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded-full">
              예선 라운드
            </span>
            <span className="text-xs text-amber-600 dark:text-amber-500">승자는 본선 1라운드에 진출합니다</span>
          </div>
          <div className="space-y-2">
            {prelimRound.matches.map((m, idx) => (
              <div key={m.matchId}
                className="flex items-center gap-3 bg-white dark:bg-gray-800 border border-amber-100 dark:border-amber-900/50 rounded-lg px-4 py-2.5 text-sm">
                <span className="text-xs text-amber-500 dark:text-amber-400 font-medium w-12 shrink-0">예선 {idx + 1}</span>
                <span className={m.status === "completed" ? "font-semibold text-blue-700 dark:text-blue-400" : "text-gray-800 dark:text-gray-200"}>
                  {m.teamA}
                </span>
                <span className="text-gray-300 dark:text-gray-600 text-xs">vs</span>
                <span className={m.status === "completed" ? "font-semibold text-blue-700 dark:text-blue-400" : "text-gray-800 dark:text-gray-200"}>
                  {m.teamB}
                </span>
                <span className={`ml-auto text-xs font-medium px-2 py-0.5 rounded-full ${
                  m.status === "completed"
                    ? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                }`}>
                  {m.status === "completed" ? "완료" : "대기"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 본선 대진표 */}
      {mainRounds.length > 0 && (
        <div>
          {hasPrelim && <p className="text-xs text-gray-400 dark:text-gray-500 mb-2 ml-1">본선</p>}
          <MainBracketSVG mainRounds={mainRounds} />
        </div>
      )}
    </div>
  );
});
