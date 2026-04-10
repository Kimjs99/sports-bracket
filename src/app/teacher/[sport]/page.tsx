"use client";

import useSWR from "swr";
import type { Bracket, ApiResponse, TournamentData, LeagueData, LinkData, SchoolLevel } from "@/types";
import { BracketViewer } from "@/components/bracket/BracketViewer";
import { LeagueTable } from "@/components/bracket/LeagueTable";
import { LinkBracket } from "@/components/bracket/LinkBracket";
import { NoticeBoard } from "@/components/notices/NoticeBoard";
import type { Notice } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface Props { params: { sport: string } }

export default function TeacherSportPage({ params }: Props) {
  const sport = decodeURIComponent(params.sport);
  const { data: bData } = useSWR<ApiResponse<Bracket[]>>(
    `/api/brackets?sport=${encodeURIComponent(sport)}`, fetcher, { refreshInterval: 60_000 }
  );
  const { data: nData } = useSWR<ApiResponse<Notice[]>>(
    `/api/notices?sport=${encodeURIComponent(sport)}`, fetcher
  );

  const brackets = bData?.ok ? bData.data : [];
  const notices = nData?.ok ? nData.data : [];

  async function handleDownload(bracketId: string) {
    const res = await fetch(`/api/brackets/${bracketId}/export`, { method: "POST" });
    const json = await res.json();
    if (json.ok) window.open(json.data.imageUrl, "_blank");
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <h2 className="text-xl font-bold text-gray-900">{sport} 대진표</h2>

      {/* 학교급별 대진표 */}
      {(["초등학교", "중학교", "고등학교"] as SchoolLevel[]).map((level) => {
        const levelBrackets = brackets.filter((b) => b.schoolLevel === level);
        if (levelBrackets.length === 0) return null;
        return (
          <section key={level}>
            <h3 className="text-base font-semibold text-gray-700 mb-3">{level}</h3>
            {levelBrackets.map((b) => (
              <div key={b.bracketId} className="space-y-3 mb-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    {b.bracketType === "tournament" ? "토너먼트" : b.bracketType === "league" ? "리그전" : "링크전"}
                    · {new Date(b.createdAt).toLocaleDateString("ko-KR")}
                  </p>
                  <button onClick={() => handleDownload(b.bracketId)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors">
                    이미지 다운로드
                  </button>
                </div>
                {b.bracketType === "tournament" && <BracketViewer data={b.bracketData as TournamentData} />}
                {b.bracketType === "league" && <LeagueTable standings={(b.bracketData as LeagueData).standings} />}
                {b.bracketType === "link" && <LinkBracket data={b.bracketData as LinkData} />}
              </div>
            ))}
          </section>
        );
      })}

      {brackets.length === 0 && (
        <p className="text-sm text-gray-400">아직 생성된 대진표가 없습니다.</p>
      )}

      {/* 공지사항 */}
      <section>
        <h3 className="text-base font-semibold text-gray-700 mb-3">공지사항</h3>
        <NoticeBoard notices={notices} />
      </section>
    </div>
  );
}
