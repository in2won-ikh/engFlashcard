// 가중치 규칙 상수 (PRD 4.2절). 이 값들은 이 파일에서만 정의한다.
export const INITIAL_WEIGHT = 1; // 기록이 없는 단어의 가중치
export const KNOWN_FACTOR = 0.5; // ✓ 알고 있음: weight × 0.5
export const AGAIN_FACTOR = 2; // ? 다시 연습: weight × 2
export const MIN_WEIGHT = 0.1; // 하한
export const MAX_WEIGHT = 4; // 상한
