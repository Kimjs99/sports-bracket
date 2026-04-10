/**
 * Google Apps Script — Forms 응답 동기화 트리거
 *
 * 설정 방법:
 * 1. Google Forms 편집 화면 → 스크립트 편집기 열기
 * 2. 이 코드를 붙여넣기
 * 3. SYNC_URL과 SYNC_SECRET을 환경에 맞게 수정
 * 4. 트리거 추가: 이벤트 소스 "양식에서", 이벤트 유형 "양식 제출 시"
 */

const SYNC_URL = "https://your-domain.vercel.app/api/sync/forms"; // 실제 URL로 교체
const SYNC_SECRET = "your-forms-sync-secret";                       // .env FORMS_SYNC_SECRET과 동일

/**
 * 양식 필드명 → API 필드명 매핑
 * Google Forms의 실제 질문 제목과 일치시켜야 합니다.
 */
const FIELD_MAP = {
  "학교급":       "schoolLevel",   // 예: "중학교" / "고등학교"
  "학교명":       "schoolName",
  "종목":         "sport",
  "담당교사명":   "teacherName",
  "담당교사 이메일": "teacherEmail",
  "신청 팀 수":   "teamCount",
};

function onFormSubmit(e) {
  const responses = e.response.getItemResponses();
  const payload = {
    submittedAt: new Date().toISOString(),
  };

  for (const resp of responses) {
    const question = resp.getItem().getTitle();
    const apiKey = FIELD_MAP[question];
    if (apiKey) {
      payload[apiKey] = resp.getResponse();
    }
  }

  const options = {
    method: "post",
    contentType: "application/json",
    headers: { "X-Sync-Secret": SYNC_SECRET },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  };

  try {
    const response = UrlFetchApp.fetch(SYNC_URL, options);
    const status = response.getResponseCode();
    if (status !== 200 && status !== 201) {
      console.error("동기화 실패:", status, response.getContentText());
    }
  } catch (err) {
    console.error("동기화 오류:", err.message);
  }
}
