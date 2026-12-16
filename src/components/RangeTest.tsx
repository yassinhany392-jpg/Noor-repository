"use client";
import { useMemo, useState } from "react";
import { useApp } from "./AppProvider";
import QuizPlayer, { type QuizResult } from "./QuizPlayer";
import { makeQuiz, type QType } from "@/lib/quiz";
import { rangeLabel, type Quran } from "@/lib/quran";
import { shuffle, toAr, words } from "@/lib/arabic";
import { AyahMark } from "./ui";

function SelfContinue({ q, range, n, onFinish }: { q: Quran; range: [number, number]; n: number; onFinish: (score: number, total: number) => void }) {
  const starts = useMemo(() => {
    const cands: number[] = [];
    for (let g = range[0]; g < range[1]; g++) if (q.flat[g].s === q.flat[g + 1].s) cands.push(g);
    if (!cands.length) cands.push(range[0]);
    return shuffle(cands).slice(0, n);
  }, [q, range, n]);
  const [i, setI] = useState(0);
  const [show, setShow] = useState(false);
  const [score, setScore] = useState(0);
  const g = starts[i];
  const f = q.flat[g];
  const t = q.surahs[f.s - 1].a;
  const next1 = t[f.a];
  const next2 = t[f.a + 1];

  function grade(v: number) {
    const s = score + v;
    setScore(s);
    setShow(false);
    if (i + 1 >= starts.length) onFinish(s, starts.length);
    else setI(i + 1);
  }

  return (
    <div className="space-y-4">
      <div className="chip">
        {toAr(i + 1)} / {toAr(starts.length)}
      </div>
      <div className="card p-6 space-y-3 text-center">
        <div className="text-sm font-bold text-amber-700 dark:text-amber-300">
          أكمل التلاوة من حفظك بعد هذه الآية — ({q.surahs[f.s - 1].n} : {toAr(f.a)})
        </div>
        <div className="quran" style={{ fontSize: 30 }}>
          {words(t[f.a - 1]).length > 16 ? "… " + words(t[f.a - 1]).slice(-16).join(" ") : t[f.a - 1]} <AyahMark n={f.a} />
        </div>
        {show && (
          <div className="quran text-emerald-700 dark:text-emerald-300 pop border-t border-[var(--border)] pt-3" style={{ fontSize: 30 }}>
            {next1 ?? "— نهاية السورة —"} {next1 && <AyahMark n={f.a + 1} />} {next2 && <>{next2} <AyahMark n={f.a + 2} /></>}
          </div>
        )}
      </div>
      {!show ? (
        <button className="btn btn-gold" onClick={() => setShow(true)}>
          👁️ اكشف الآيات التالية
        </button>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={() => grade(1)}>
            ✅ أكملتُ صحيحاً
          </button>
          <button className="btn btn-danger" onClick={() => grade(0)}>
            ❌ تعثّرتُ
          </button>
        </div>
      )}
    </div>
  );
}

export default function RangeTest({
  q,
  range,
  onFinish,
}: {
  q: Quran;
  range: [number, number];
  onFinish?: (score: number, total: number) => void;
}) {
  const { award } = useApp();
  const [mode, setMode] = useState<"mcq" | "self" | null>(null);
  const [result, setResult] = useState<{ score: number; total: number } | null>(null);
  const [round, setRound] = useState(0);

  const questions = useMemo(() => {
    const types: QType[] = ["next", "complete", "missing", "prev", "surah", "juz"];
    return makeQuiz(q, range, types, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, range, round]);

  function done(score: number, total: number) {
    setResult({ score, total });
    award(Math.max(5, score * 3), `نتيجة المراجعة ${toAr(score)}/${toAr(total)}`);
    onFinish?.(score, total);
  }

  if (result) {
    const pct = Math.round((result.score / result.total) * 100);
    return (
      <div className="card p-8 text-center space-y-3 pop">
        <div className="text-5xl">{pct >= 90 ? "🏆" : pct >= 60 ? "👍" : "💪"}</div>
        <div className="text-2xl font-black">
          {toAr(result.score)} من {toAr(result.total)} ({toAr(pct)}٪)
        </div>
        <div className="muted">
          {pct >= 90 ? "مراجعة قوية، ثبّتك الله!" : pct >= 60 ? "جيد — أعد مراجعة المواضع التي أخطأت فيها" : "حفظك يحتاج تثبيتاً — أعد قراءة المقطع واختبر نفسك مجدداً"}
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setResult(null);
            setMode(null);
            setRound(round + 1);
          }}
        >
          🔁 اختبار جديد
        </button>
      </div>
    );
  }

  if (!mode) {
    return (
      <div className="card p-5 space-y-3">
        <div className="font-extrabold">🧪 اختبار: {rangeLabel(q, range[0], range[1])}</div>
        <div className="grid sm:grid-cols-2 gap-3">
          <button className="soft p-4 text-right hover:shadow-md transition" onClick={() => setMode("self")}>
            <div className="font-extrabold">🗣️ تسميع ذاتي («تابع من هنا»)</div>
            <div className="text-sm muted">نعرض لك آية عشوائية، وتُكمل التلاوة من حفظك ثم تتأكد.</div>
          </button>
          <button className="soft p-4 text-right hover:shadow-md transition" onClick={() => setMode("mcq")}>
            <div className="font-extrabold">🎯 أسئلة اختيار من متعدد</div>
            <div className="text-sm muted">الآية التالية، إكمال الآية، الكلمة الناقصة، موضع الآية...</div>
          </button>
        </div>
      </div>
    );
  }

  return mode === "mcq" ? (
    <QuizPlayer key={round} questions={questions} onFinish={(r: QuizResult) => done(r.score, r.total)} />
  ) : (
    <SelfContinue key={round} q={q} range={range} n={8} onFinish={done} />
  );
}
