// 가중치 기반 다음 카드 선택 (PRD 4.3절). 브라우저에서 실행된다.
import { INITIAL_WEIGHT } from "./config";
import type { Word } from "./types";

export function pickNextWord(
  words: Word[],
  weights: Record<string, number>,
  previousId: string | null,
): Word {
  // 직전 카드는 제외한다. 단, 전체 단어가 1개면 예외.
  const candidates = words.length > 1 ? words.filter((w) => w.id !== previousId) : words;

  const weightOf = (word: Word) => weights[word.id] ?? INITIAL_WEIGHT;
  const total = candidates.reduce((sum, word) => sum + weightOf(word), 0);

  // 0 ~ total 사이의 값을 뽑고, 가중치만큼 빼 나가다 0보다 작아지는 단어를 고른다.
  let r = Math.random() * total;
  for (const word of candidates) {
    r -= weightOf(word);
    if (r < 0) return word;
  }
  return candidates[candidates.length - 1];
}
