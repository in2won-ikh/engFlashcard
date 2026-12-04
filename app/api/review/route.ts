// POST /api/review: { id, result: "known" | "again" }를 받아 가중치를 갱신하고, 갱신된 기록을 반환
import { getDb, type ProgressDoc } from "@/lib/mongodb";
import {
  AGAIN_FACTOR,
  INITIAL_WEIGHT,
  KNOWN_FACTOR,
  MAX_WEIGHT,
  MIN_WEIGHT,
} from "@/lib/config";
import type { Word, WordProgress } from "@/lib/types";
import wordsData from "@/data/words.json";

const wordIds = new Set((wordsData as Word[]).map((word) => word.id));

export async function POST(request: Request) {
  // 1. 요청 검증: id는 words.json에 있어야 하고, result는 두 값 중 하나여야 한다.
  let body: { id?: unknown; result?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }
  const { id, result } = body ?? {};
  if (typeof id !== "string" || !wordIds.has(id)) {
    return Response.json({ error: "없는 단어입니다." }, { status: 400 });
  }
  if (result !== "known" && result !== "again") {
    return Response.json({ error: "result는 known 또는 again이어야 합니다." }, { status: 400 });
  }

  // 2. 가중치 계산식 (PRD 4.2절). 문서가 없으면 초깃값에서 시작한다.
  const currentWeight = { $ifNull: ["$weight", INITIAL_WEIGHT] };
  const newWeight =
    result === "known"
      ? { $max: [{ $multiply: [currentWeight, KNOWN_FACTOR] }, MIN_WEIGHT] }
      : { $min: [{ $multiply: [currentWeight, AGAIN_FACTOR] }, MAX_WEIGHT] };

  try {
    const db = await getDb();
    // 읽기-계산-쓰기를 DB 안에서 한 번에 처리해 동시 요청에도 값이 꼬이지 않게 한다.
    const doc = await db.collection<ProgressDoc>("progress").findOneAndUpdate(
      { _id: id },
      [
        {
          $set: {
            weight: newWeight,
            knownCount: { $add: [{ $ifNull: ["$knownCount", 0] }, result === "known" ? 1 : 0] },
            againCount: { $add: [{ $ifNull: ["$againCount", 0] }, result === "again" ? 1 : 0] },
            lastReviewedAt: "$$NOW",
          },
        },
      ],
      { upsert: true, returnDocument: "after" },
    );
    if (!doc) throw new Error("갱신된 문서를 찾지 못했습니다.");

    const progress: WordProgress = {
      weight: doc.weight,
      knownCount: doc.knownCount,
      againCount: doc.againCount,
      lastReviewedAt: doc.lastReviewedAt.toISOString(),
    };
    return Response.json(progress);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "기록을 저장하지 못했습니다." }, { status: 500 });
  }
}
