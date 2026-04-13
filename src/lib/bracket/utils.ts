let _seq = 0;

export function generateMatchId(prefix = "M"): string {
  _seq += 1;
  return `${prefix}_${Date.now()}_${String(_seq).padStart(4, "0")}`;
}

/** n 이상의 최소 2의 거듭제곱 */
export function nextPow2(n: number): number {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

/**
 * 동점 처리 정책
 * - 토너먼트: 관리자가 winner를 직접 지정 (빈 문자열이면 연장/승부차기 처리 필요)
 * - 리그전: 무승부(점수 동일)는 양팀에 승점 1점씩 부여
 * - 순위 동률: 승점 → 득실차 → 득점 → 상대전적 순
 */
export const TIE_POLICY = {
  TOURNAMENT: "관리자 직접 지정 (연장전/승부차기 결과 입력)",
  LEAGUE: "무승부 처리 (각 1점)",
  RANK_TIEBREAK: "승점 → 득실차 → 득점 → 상대전적",
} as const;
