/**
 * 공개 대시보드 — 인증 불필요, 누구나 참가현황·대진표 확인 가능
 */
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicSidebarLayout } from "@/components/public/PublicSidebarLayout";
import type { PublicStats } from "@/app/api/public/stats/route";

const DEFAULT_SPORTS = ["축구", "배구", "농구", "배드민턴", "탁구"];

async function fetchStats(): Promise<PublicStats> {
  try {
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/public/stats`, { next: { revalidate: 60 } });
    const json = await res.json();
    return json.data as PublicStats;
  } catch {
    return { totalSchools: 0, sports: [], updatedAt: new Date().toISOString() };
  }
}

function getSports(): string[] {
  return process.env.SPORTS_LIST
    ? process.env.SPORTS_LIST.split(",").map((s) => s.trim()).filter(Boolean)
    : DEFAULT_SPORTS;
}

export default async function PublicDashboardPage() {
  const [stats, sports] = await Promise.all([fetchStats(), Promise.resolve(getSports())]);
  const statsBySport = Object.fromEntries(stats.sports.map((s) => [s.sport, s]));

  return (
    <div className="h-screen flex flex-col page-gradient overflow-hidden">
      <PublicHeader fullWidth />

      <PublicSidebarLayout
        sports={sports}
        statsBySport={statsBySport}
        totalSchools={stats.totalSchools}
      />
    </div>
  );
}
