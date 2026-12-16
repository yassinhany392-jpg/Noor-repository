"use client";
import { useEffect, useRef, useState } from "react";
import { toAr } from "@/lib/arabic";
import type { Question } from "@/lib/quiz";
import { ProgressBar } from "./trainers/common";

export type QuizResult = { score: number; total: number; timeMs: number };

export default function QuizPlayer({
  questions,
  secondsPerQ = 0,
  onFinish,
}: {
  questions: Question[];
  secondsPerQ?: number;
  onFinish: (r: QuizResult) => void;
}) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [left, setLeft] = useState(secondsPerQ);
  const start = useRef(Date.now());
  const q = questions[i];

  useEffect(() => {
    start.current = Date.now();
  }, [questions]);

  useEffect(() => {
    if (!secondsPerQ || picked !== null) return;
    setLeft(secondsPerQ);
    const t = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          clearInterval(t);
          setPicked(-1);
          setStreak(0);
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [i, secondsPerQ, picked]);

  if (!q) return null;

  function choose(idx: number) {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === q.answer) {
      setScore((s) => s + 1);
      setStreak((s) => s + 1);
    } else setStreak(0);
  }
  function next() {
    if (i + 1 >= questions.length) {
      onFinish({ score, total: questions.length, timeMs: Date.now() - start.current });
      return;
    }
    setI(i + 1);
    setPicked(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
        <span className="chip">
          {toAr(i + 1)} / {toAr(questions.length)}
        </span>
        <span className="chip">✅ {toAr(score)}</span>
        <span className="chip">🔥 {toAr(streak)}</span>
        {secondsPerQ > 0 && <span className={`chip ${left <= 5 ? "!bg-red-600 !text-white" : ""}`}>⏱️ {toAr(left)}</span>}
      </div>
      <ProgressBar value={i} max={questions.length} />
      <div className="card p-6 text-center space-y-3 pop" key={i}>
        <div className="text-sm font-bold text-amber-700 dark:text-amber-300">{q.title}</div>
        <div className={q.quranPrompt ? "quran leading-[2.3]" : "font-black"} style={{ fontSize: q.quranPrompt ? 30 : 26 }}>
          {q.prompt}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {q.options.map((o, idx) => {
          const state =
            picked === null
              ? ""
              : idx === q.answer
                ? "!bg-emerald-600 !text-white !border-emerald-600"
                : idx === picked
                  ? "!bg-red-600 !text-white !border-red-600"
                  : "opacity-50";
          return (
            <button key={idx} onClick={() => choose(idx)} className={`btn btn-ghost !py-3 ${q.quranOpts ? "quran !text-2xl !leading-loose" : "!text-lg"} ${state}`}>
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="flex items-center justify-between gap-2 pop">
          <div className={`font-bold ${picked === q.answer ? "text-emerald-600" : "text-red-600"}`}>
            {picked === q.answer ? "✅ أحسنت!" : picked === -1 ? "⏰ انتهى الوقت" : "❌ إجابة خاطئة"}
            <span className="muted font-normal text-sm mr-2">({q.explain || q.ref})</span>
          </div>
          <button className="btn btn-primary" onClick={next}>
            {i + 1 >= questions.length ? "عرض النتيجة 🏁" : "التالي ←"}
          </button>
        </div>
      )}
    </div>
  );
}
