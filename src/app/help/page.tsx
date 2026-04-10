export default function HelpPage() {
  return (
    <div className="max-w-2xl mx-auto py-10 px-4 space-y-10">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">사용 안내</h1>
        <p className="text-sm text-gray-500 mt-1">역할별 주요 기능 안내입니다.</p>
      </div>

      {/* 전체 관리자 */}
      <section>
        <h2 className="text-lg font-semibold text-blue-700 mb-3">전체 관리자 (ADMIN)</h2>
        <div className="space-y-2 text-sm text-gray-700">
          <Step n={1} text="Google 계정으로 로그인합니다." />
          <Step n={2} text="대시보드에서 종목별·학교급별 참가 현황을 확인합니다." />
          <Step n={3} text="참가신청 목록에서 서류(직인 날인본)를 확인하고 '확인' 버튼을 클릭합니다." />
          <Step n={4} text="신청서 Drive 링크를 통해 원본 파일을 열람할 수 있습니다." />
        </div>
        <div className="mt-3 bg-blue-50 rounded-lg p-3 text-xs text-blue-700">
          초기 설정: Google Sheets [역할] 시트 A열에 이메일, B열에 역할(ADMIN/MANAGER)을 입력하세요.
        </div>
      </section>

      {/* 종목별 관리자 */}
      <section>
        <h2 className="text-lg font-semibold text-green-700 mb-3">종목별 관리자 (MANAGER)</h2>
        <div className="space-y-2 text-sm text-gray-700">
          <Step n={1} text="로그인 후 '대진표 생성' 메뉴에서 종목·학교급·대진 방식을 선택합니다." />
          <Step n={2} text="팀 목록을 한 줄에 하나씩 입력하고 '대진표 생성'을 클릭합니다." />
          <Step n={3} text="생성된 대진표에서 경기가 완료되면 '결과 입력' 버튼으로 점수를 입력합니다." />
          <Step n={4} text="토너먼트는 결과 입력 즉시 다음 라운드 대진이 자동 생성됩니다." />
          <Step n={5} text="'이미지 저장' 버튼으로 대진표를 PNG로 내보내 Drive에 보관합니다." />
          <Step n={6} text="공지 관리 메뉴에서 종목별 공지를 작성·삭제할 수 있습니다." />
        </div>
        <div className="mt-3 bg-green-50 rounded-lg p-3 text-xs text-green-700">
          대진 방식 안내: 토너먼트(단판 승부), 리그전(풀 라운드 로빈), 링크전(조별 리그 + 녹아웃)
        </div>
      </section>

      {/* 담당교사 */}
      <section>
        <h2 className="text-lg font-semibold text-purple-700 mb-3">참가교 담당교사 (TEACHER)</h2>
        <div className="space-y-2 text-sm text-gray-700">
          <Step n={1} text="로그인 후 대시보드에서 종목별 대진표를 확인합니다." />
          <Step n={2} text="종목명을 클릭하면 상세 대진표와 공지사항을 볼 수 있습니다." />
          <Step n={3} text="'이미지 다운로드' 버튼으로 대진표 PNG를 저장합니다." />
          <Step n={4} text="참가신청서 업로드 메뉴에서 직인 날인본 PDF/이미지를 첨부합니다." />
        </div>
      </section>

      {/* Sheets 구조 */}
      <section>
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Google Sheets 초기 설정</h2>
        <div className="overflow-x-auto">
          <table className="text-xs text-gray-600 border border-gray-200 rounded-lg">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-3 py-2 text-left border-b border-gray-200">시트명</th>
                <th className="px-3 py-2 text-left border-b border-gray-200">용도</th>
                <th className="px-3 py-2 text-left border-b border-gray-200">헤더(1행)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {[
                ["참가신청", "참가신청 데이터", "submission_id, submitted_at, school_level, school_name, sport, teacher_name, teacher_email, team_count, application_doc_url, doc_confirmed"],
                ["대진표", "대진표 구조 스냅샷", "bracket_id, sport, school_level, bracket_type, bracket_data, created_at, image_url"],
                ["경기결과", "경기 점수 원본", "match_id, bracket_id, round, team_a, team_b, score_a, score_b, winner, status, recorded_at"],
                ["공지", "종목별 공지", "notice_id, sport, title, content, author, created_at"],
                ["역할", "사용자 역할", "email, role (ADMIN/MANAGER)"],
              ].map(([name, desc, headers]) => (
                <tr key={name}>
                  <td className="px-3 py-2 font-medium">{name}</td>
                  <td className="px-3 py-2 text-gray-500">{desc}</td>
                  <td className="px-3 py-2 text-gray-400 font-mono text-[10px]">{headers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <div className="flex gap-3">
      <span className="flex-shrink-0 w-5 h-5 bg-gray-100 rounded-full text-xs font-bold text-gray-500 flex items-center justify-center">{n}</span>
      <p>{text}</p>
    </div>
  );
}
