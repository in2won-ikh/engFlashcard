// MongoDB 클라이언트. 서버 코드(app/api/**)에서만 import한다.
import { MongoClient, type Db } from "mongodb";

// 서버리스 환경에서 요청마다 새 연결을 만들지 않도록 연결을 전역에 캐싱한다.
// 개발 모드에서는 코드가 바뀔 때마다 모듈이 다시 로드되므로 globalThis에 둔다.
const globalCache = globalThis as unknown as {
  mongoClientPromise?: Promise<MongoClient>;
};

function getClient(): Promise<MongoClient> {
  if (!globalCache.mongoClientPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI 환경변수가 설정되지 않았습니다.");

    const promise = new MongoClient(uri).connect();
    // 연결에 실패하면 캐시를 비워서 다음 요청 때 다시 시도하게 한다.
    promise.catch(() => {
      globalCache.mongoClientPromise = undefined;
    });
    globalCache.mongoClientPromise = promise;
  }
  return globalCache.mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClient();
  return client.db(process.env.MONGODB_DB || "flashcards");
}

// progress 컬렉션 문서 형태 (_id = words.json의 id)
export type ProgressDoc = {
  _id: string;
  weight: number;
  knownCount: number;
  againCount: number;
  lastReviewedAt: Date;
};
