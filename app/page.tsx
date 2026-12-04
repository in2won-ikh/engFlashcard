"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import wordsData from "@/data/words.json";
import { pickNextWord } from "@/lib/pick";
import type { ReviewResult, Word, WordProgress } from "@/lib/types";

const words = wordsData as Word[];
const SAVE_ERROR_MESSAGE = "기록 저장 실패 – 네트워크를 확인하세요";
const TODAY_KEY = "todayCount";

// ---- 오늘 본 카드 수 (이 기기 기준, localStorage) ----
function todayString(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${mm}-${dd}`;
}

function readTodayCount(): number {
  try {
    const saved = JSON.parse(localStorage.getItem(TODAY_KEY) ?? "null");
    return saved?.date === todayString() ? Number(saved.count) || 0 : 0;
  } catch {
    return 0;
  }
}

function increaseTodayCount(): number {
  const count = readTodayCount() + 1; // 날짜가 바뀌었으면 0부터 다시 센다.
  try {
    localStorage.setItem(TODAY_KEY, JSON.stringify({ date: todayString(), count }));
  } catch {
    // 저장 공간을 못 쓰는 환경이면 화면 표시만 한다.
  }
  return count;
}

// ---- 서버 요청 ----
async function postReview(id: string, result: ReviewResult): Promise<WordProgress> {
  const res = await fetch("/api/review", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, result }),
  });
  if (!res.ok) throw new Error(`저장 실패 (${res.status})`);
  return res.json();
}

export default function Home() {
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [current, setCurrent] = useState<Word | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [todayCount, setTodayCount] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 화면 상단에 안내를 몇 초간 띄운다.
  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  // 앱을 열 때 학습 기록을 불러오고 첫 카드를 뽑는다.
  useEffect(() => {
    if (words.length === 0) return;

    async function loadProgress() {
      let loaded: Record<string, number> = {};
      try {
        const res = await fetch("/api/progress");
        if (!res.ok) throw new Error(`불러오기 실패 (${res.status})`);
        const progress: Record<string, WordProgress> = await res.json();
        for (const [id, p] of Object.entries(progress)) loaded[id] = p.weight;
      } catch {
        // 실패하면 모든 단어를 가중치 1로 두고 시작한다.
        loaded = {};
        showToast(SAVE_ERROR_MESSAGE);
      }
      setWeights(loaded);
      setTodayCount(readTodayCount());
      setCurrent(pickNextWord(words, loaded, null));
    }
    loadProgress();
  }, [showToast]);

  // 결과를 서버에 보낸다. 실패하면 한 번 재시도하고, 그래도 실패하면 안내만 띄운다.
  const saveReview = useCallback(
    async (id: string, result: ReviewResult) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const progress = await postReview(id, result);
          // 서버가 계산한 새 가중치를 로컬 상태에 반영한다.
          setWeights((prev) => ({ ...prev, [id]: progress.weight }));
          return;
        } catch {
          // 다음 시도로 넘어간다.
        }
      }
      showToast(SAVE_ERROR_MESSAGE);
    },
    [showToast],
  );

  // ✓/? 버튼: 화면은 바로 다음 카드로 넘기고, 저장은 백그라운드에서 한다.
  const answer = useCallback(
    (result: ReviewResult) => {
      if (!current || !flipped) return;
      saveReview(current.id, result);
      setTodayCount(increaseTodayCount());
      setCurrent(pickNextWord(words, weights, current.id));
      setFlipped(false);
    },
    [current, flipped, weights, saveReview],
  );

  // 단축키: 스페이스바 = 뒤집기, 1 = 알고 있음, 2 = 다시 연습
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === " ") {
        e.preventDefault(); // 페이지 스크롤 방지
        if (current) setFlipped((f) => !f);
      } else if (e.key === "1") {
        answer("known");
      } else if (e.key === "2") {
        answer("again");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [answer, current]);

  return (
    <main className="mx-auto flex h-dvh w-full max-w-md flex-col gap-4 px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {/* 저장 실패 안내 */}
      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 top-3 z-10 mx-auto w-fit max-w-[90%] rounded-full bg-zinc-800 px-4 py-2 text-sm text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* 카드: 남는 공간의 3분의 2 높이로, 세로 가운데에 둔다. */}
      <div className="flex min-h-0 flex-1 flex-col justify-center">
        <div
          onClick={() => current && setFlipped((f) => !f)}
          className="flex h-2/3 cursor-pointer select-none flex-col items-center justify-center overflow-y-auto rounded-3xl bg-white p-6 text-center shadow-md ring-1 ring-zinc-200"
        >
          {words.length === 0 ? (
            <p className="text-zinc-500">단어가 없습니다. npm run vocab을 실행해 주세요.</p>
          ) : !current ? (
            <p className="text-zinc-400">불러오는 중…</p>
          ) : !flipped ? (
            <p className="break-words text-4xl font-bold leading-tight">{current.en}</p>
          ) : (
            <div className="flex w-full flex-col items-center gap-4">
              <p className="break-words text-2xl font-bold">{current.en}</p>
              <p className="text-xl text-zinc-700">{current.ko}</p>
              {current.exampleEn && (
                <div className="w-full rounded-2xl bg-zinc-50 p-4 text-left">
                  <p className="leading-relaxed">{current.exampleEn}</p>
                  {current.exampleKo && (
                    <p className="mt-2 text-sm leading-relaxed text-zinc-500">{current.exampleKo}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 현황 */}
      <p className="text-center text-sm text-zinc-500">
        전체 {words.length}단어 · 오늘 {todayCount}장
      </p>

      {/* 버튼: 뒷면에서만 표시. 앞면에서는 같은 높이의 안내 문구로 자리를 지킨다. */}
      <div className="h-16">
        {flipped && current ? (
          <div className="grid h-full grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => answer("known")}
              className="rounded-2xl bg-emerald-600 text-lg font-semibold text-white active:bg-emerald-700"
            >
              ✓ 알고 있음
            </button>
            <button
              type="button"
              onClick={() => answer("again")}
              className="rounded-2xl bg-amber-100 text-lg font-semibold text-amber-800 active:bg-amber-200"
            >
              ? 다시 연습
            </button>
          </div>
        ) : (
          <p className="flex h-full items-center justify-center text-sm text-zinc-400">
            {current ? "카드를 탭하면 뜻이 보여요" : ""}
          </p>
        )}
      </div>
    </main>
  );
}
