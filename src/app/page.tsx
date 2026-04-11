/**
 * 공개 대시보드 — 인증 불필요, 누구나 참가현황·대진표 확인 가능
 * 로그인한 사용자는 헤더에서 자신의 대시보드로 이동 가능
 */
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicBracketPanel } from "@/components/public/PublicBracketPanel";
import type { PublicStats } from "@/app/api/public/stats/route";

const DEFAULT_SPORTS = ["축구", "배구", "농구", "배드민턴", "탁구"];

const SPORT_ICONS: Record<string, string> = {
  축구: "⚽", 배구: "🏐", 농구: "🏀", 배드민턴: "🏸", 탁구: "🏓",
};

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

  const statsBySport = new Map(stats.sports.map((s) => [s.sport, s]));

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <PublicHeader />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8 sm:space-y-10">
        {/* 히어로 */}
        <section className="text-center py-4 sm:py-6">
          <h1 className="text-2xl sm:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            스포츠클럽 축제
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm sm:text-base">대진표 및 참가현황을 실시간으로 확인하세요</p>
          {stats.totalSchools > 0 && (
            <p className="mt-3 text-blue-600 dark:text-blue-400 font-semibold text-sm sm:text-base">
              현재 총 {stats.totalSchools}개교 참가 신청 완료
            </p>
          )}
        </section>

        {/* 종목별 참가현황 */}
        <section>
          <h2 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">종목별 참가현황</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {sports.map((sport) => {
              const stat = statsBySport.get(sport);
              return (
                <div
                  key={sport}
                  className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-center hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
                >
                  <div className="text-2xl sm:text-3xl mb-1">{SPORT_ICONS[sport] ?? "🏅"}</div>
                  <p className="text-sm sm:text-base font-semibold text-gray-800 dark:text-gray-200 mb-2">{sport}</p>
                  {stat ? (
                    <div className="space-y-0.5">
                      <p className="text-lg sm:text-xl font-bold text-blue-600 dark:text-blue-400">{stat.total}개교</p>
                      <div className="text-xs text-gray-400 dark:text-gray-500 space-y-0.5">
                        {(["초등학교", "중학교", "고등학교"] as const).map((lv) =>
                          stat.byLevel[lv] > 0 ? (
                            <div key={lv}>
                              {lv.replace("학교", "")} {stat.byLevel[lv]}개교
                            </div>
                          ) : null
                        )}
                      </div>
                      {stat.confirmed > 0 && (
                        <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                          서류확인 {stat.confirmed}/{stat.total}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-300 dark:text-gray-600">신청 없음</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 대진표 */}
        <section>
          <h2 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">대진표</h2>
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 sm:p-6">
            <PublicBracketPanel sports={sports} />
          </div>
        </section>

        {/* 하단 안내 */}
        <footer className="text-center pb-8">
          <p className="text-xs text-gray-400 dark:text-gray-500">
            대진표는 60초마다 자동 갱신됩니다 · 참가신청 및 관리는{" "}
            <a href="/login" className="text-blue-500 hover:underline">
              로그인
            </a>{" "}
            후 이용하세요
          </p>
        </footer>
      </main>
    </div>
  );
}
