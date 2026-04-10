"use client";

import { memo } from "react";
import type { TournamentData, TournamentMatch } from "@/types";

interface BracketViewerProps {
  data: TournamentData;
}

const MATCH_W = 140;
const MATCH_H = 52;
const MATCH_GAP = 16;
const ROUND_GAP = 80;
const PADDING = 24;

function getRoundLayout(rounds: TournamentData["rounds"]) {
  return rounds.map((round, ri) => {
    const count = round.matches.length;
    const step = Math.pow(2, ri) * (MATCH_H + MATCH_GAP);
    const offset = (step - MATCH_H) / 2;
    return { round, ri, count, step, offset };
  });
}

const MatchBox = memo(function MatchBox({
  match,
  x,
  y,
}: {
  match: TournamentMatch;
  x: number;
  y: number;
}) {
  const isBye = match.status === "bye";
  const isDone = match.status === "completed";

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={MATCH_W}
        height={MATCH_H}
        rx={6}
        fill={isBye ? "#f3f4f6" : "white"}
        stroke={isDone ? "#3b82f6" : "#d1d5db"}
        strokeWidth={isDone ? 1.5 : 1}
      />
      {/* Team A */}
      <rect x={x} y={y} width={MATCH_W} height={MATCH_H / 2} rx={6} fill="transparent" />
      <line x1={x} y1={y + MATCH_H / 2} x2={x + MATCH_W} y2={y + MATCH_H / 2} stroke="#e5e7eb" strokeWidth={1} />
      <text
        x={x + 8}
        y={y + MATCH_H / 4 + 5}
        fontSize={11}
        fill={match.teamA ? "#111827" : "#9ca3af"}
        fontFamily="system-ui, sans-serif"
      >
        {isBye ? "부전승" : (match.teamA ?? "TBD")}
      </text>
      {/* Team B */}
      <text
        x={x + 8}
        y={y + (3 * MATCH_H) / 4 + 5}
        fontSize={11}
        fill={match.teamB ? "#111827" : "#9ca3af"}
        fontFamily="system-ui, sans-serif"
      >
        {isBye ? "" : (match.teamB ?? "TBD")}
      </text>
    </g>
  );
});

export const BracketViewer = memo(function BracketViewer({ data }: BracketViewerProps) {
  const layout = getRoundLayout(data.rounds);
  const totalRounds = data.rounds.length;

  const svgWidth = PADDING * 2 + totalRounds * (MATCH_W + ROUND_GAP) - ROUND_GAP;
  const maxMatches = data.rounds[0].matches.length;
  const svgHeight = PADDING * 2 + maxMatches * (MATCH_H + MATCH_GAP) - MATCH_GAP;

  return (
    <div id="bracket-container" className="overflow-x-auto bg-white rounded-xl border border-gray-200 p-4">
      <svg width={svgWidth} height={svgHeight} xmlns="http://www.w3.org/2000/svg">
        {layout.map(({ round, ri, step, offset }) => {
          const x = PADDING + ri * (MATCH_W + ROUND_GAP);
          return (
            <g key={ri}>
              {/* 라운드 헤더 */}
              <text
                x={x + MATCH_W / 2}
                y={14}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill="#6b7280"
                fontFamily="system-ui, sans-serif"
              >
                {round.round === data.rounds.length ? "결승" : `${round.round}라운드`}
              </text>

              {round.matches.map((match, mi) => {
                const y = PADDING + offset + mi * step;
                const nextX = x + MATCH_W;
                const nextY = y + MATCH_H / 2;

                return (
                  <g key={match.matchId}>
                    <MatchBox match={match} x={x} y={y} />
                    {/* 연결선 */}
                    {ri < totalRounds - 1 && (
                      <>
                        <line
                          x1={nextX}
                          y1={nextY}
                          x2={nextX + ROUND_GAP / 2}
                          y2={nextY}
                          stroke="#d1d5db"
                          strokeWidth={1}
                        />
                        <line
                          x1={nextX + ROUND_GAP / 2}
                          y1={nextY}
                          x2={nextX + ROUND_GAP / 2}
                          y2={
                            PADDING +
                            Math.floor(mi / 2) * step * 2 +
                            (step - MATCH_H) / 2 +
                            MATCH_H / 2
                          }
                          stroke="#d1d5db"
                          strokeWidth={1}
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
