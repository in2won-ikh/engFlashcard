// words.json의 단어 하나
export type Word = {
  id: string;
  en: string;
  ko: string;
  exampleEn: string;
  exampleKo: string;
};

// 단어 하나의 학습 기록 (/api/progress, /api/review 응답)
export type WordProgress = {
  weight: number;
  knownCount: number;
  againCount: number;
  lastReviewedAt: string;
};

export type ReviewResult = "known" | "again";
