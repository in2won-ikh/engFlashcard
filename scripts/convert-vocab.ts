// data/vocabulary.xlsx → data/words.json 변환 스크립트 (npm run vocab)
// 규칙은 PRD 3.1절을 따른다.
import { writeFileSync } from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import type { Word } from "../lib/types";

const dataDir = path.join(process.cwd(), "data");
const inputPath = path.join(dataDir, "vocabulary.xlsx");
const outputPath = path.join(dataDir, "words.json");

// 학습 기록의 키가 되므로 이 규칙은 바꾸지 않는다.
function toId(en: string): string {
  return en.trim().toLowerCase().replace(/\s+/g, " ");
}

async function main() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(inputPath);

  // 첫 번째 시트, 머리글 행 없음
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("vocabulary.xlsx에 시트가 없습니다.");

  const words: Word[] = [];
  const seenIds = new Set<string>();

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    const en = row.getCell(1).text.trim();
    const ko = row.getCell(2).text.trim();
    const example = row.getCell(3).text.trim();

    // A열이 빈 행은 건너뛴다.
    if (!en) return;

    const id = toId(en);
    if (seenIds.has(id)) {
      console.warn(`⚠ ${rowNumber}행: 중복된 단어 "${en}" – 첫 번째 행만 사용합니다.`);
      return;
    }
    seenIds.add(id);

    // C열은 첫 줄바꿈 기준으로 영어 / 한글 번역으로 나눈다.
    const match = example.match(/\r?\n/);
    const exampleEn = match ? example.slice(0, match.index).trim() : example;
    const exampleKo = match ? example.slice(match.index! + match[0].length).trim() : "";

    words.push({ id, en, ko, exampleEn, exampleKo });
  });

  writeFileSync(outputPath, JSON.stringify(words, null, 2) + "\n", "utf8");
  console.log(`✔ ${words.length}개 단어를 data/words.json에 저장했습니다.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
