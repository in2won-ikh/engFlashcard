// GET /api/progress: 전체 학습 기록을 { [id]: { weight, knownCount, againCount, lastReviewedAt } } 형태로 반환
import { connection } from "next/server";
import { getDb, type ProgressDoc } from "@/lib/mongodb";
import type { WordProgress } from "@/lib/types";

export async function GET() {
  // 빌드 시 미리 렌더링하지 않고, 항상 요청 시점의 DB 값을 읽게 한다.
  await connection();

  try {
    const db = await getDb();
    const docs = await db.collection<ProgressDoc>("progress").find().toArray();

    const progress: Record<string, WordProgress> = {};
    for (const doc of docs) {
      progress[doc._id] = {
        weight: doc.weight,
        knownCount: doc.knownCount,
        againCount: doc.againCount,
        lastReviewedAt: doc.lastReviewedAt.toISOString(),
      };
    }
    return Response.json(progress);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "학습 기록을 불러오지 못했습니다." }, { status: 500 });
  }
}
