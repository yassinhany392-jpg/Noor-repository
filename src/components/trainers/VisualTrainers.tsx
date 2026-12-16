"use client";
import { useEffect, useMemo, useState } from "react";
import { normalize, shuffle, toAr, words } from "@/lib/arabic";
import { AyahMark } from "../ui";
import { ProgressBar, seededHide, useAyahs, type TrainerProps } from "./common";

const FIRST = /^[\u0600-\u06FF][\u064B-\u065F\u0670\u06D6-\u06ED]*/;

export function FadeTrainer({ q, range, onDone }: TrainerProps) {
  const ayahs = useAyahs(q, range);
  const [pct, setPct] = useState(0.25);
  const [mode, setMode] = useState<"hide" | "first">("hide");
  const [seed, setSeed] = useState(1);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const hides = useMemo(() => ayahs.map((a) => seededHide(words(a.text).length, pct, seed + a.g)), [ayahs, pct, seed]);
  useEffect(() => setRevealed(new Set()), [pct, seed, mode, range]);

  const total = hides.reduce((n, h) => n + h.filter(Boolean).length, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm font-bold">مستوى الإخفاء:</span>
        {[0, 0.25, 0.5, 0.75, 1].map((p) => (
          <button key={p} className={`chip cursor-pointer ${pct === p ? "chip-active" : ""}`} onClick={() => setPct(p)}>
            {toAr(Math.round(p * 100))}٪
          </button>
        ))}
        <span className="mx-2 opacity-30">|</span>
        <button className={`chip cursor-pointer ${mode === "hide" ? "chip-active" : ""}`} onClick={() => setMode("hide")}>
          إخفاء كامل للكلمة
        </button>
        <button className={`chip cursor-pointer ${mode === "first" ? "chip-active" : ""}`} onClick={() => setMode("first")}>
          تلميح بالحرف الأول
        </button>
      </div>
      <div className="card p-6 leading-[2.6]">
        {ayahs.map((a, ai) => (
          <span key={a.g} className="quran" style={{ fontSize: 30 }}>
            {words(a.text).map((w, wi) => {
              const key = `${a.g}-${wi}`;
              const isHidden = hides[ai][wi] && !revealed.has(key);
              if (!isHidden) return <span key={wi}>{w} </span>;
              const hint = mode === "first" ? (w.match(FIRST)?.[0] ?? w[0]) : "";
              return (
                <span
                  key={wi}
                  onClick={() => setRevealed(new Set(revealed).add(key))}
                  className="word-hidden"
                  style={mode === "first" ? { color: "#b45309", minWidth: "2.2em", textAlign: "center" } : { width: `${Math.max(2.2, w.length * 0.45)}em` }}
                  title="اضغط لإظهار الكلمة"
                >
                  {hint ? `${hint}…` : w}
                </span>
              );
            })}
            <AyahMark n={a.a} />{" "}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <button className="btn btn-ghost" onClick={() => setSeed(seed + 1)}>
          🎲 كلمات مخفية جديدة
        </button>
        <button className="btn btn-ghost" onClick={() => setRevealed(new Set(ayahs.flatMap((a, ai) => hides[ai].map((h, wi) => (h ? `${a.g}-${wi}` : "")).filter(Boolean))))}>
          👁️ كشف الكل
        </button>
        <span className="chip">مخفي: {toAr(total - revealed.size)} كلمة</span>
        <div className="flex-1" />
        {pct < 1 ? (
          <button className="btn btn-primary" onClick={() => setPct(Math.min(1, pct + 0.25))}>
            ارفع المستوى ⬆
          </button>
        ) : (
          <button className="btn btn-primary" onClick={onDone}>
            ✅ أتقنتُ الإخفاء الكامل
          </button>
        )}
      </div>
      <p className="text-xs muted">💡 اقرأ الآيات كاملة بصوتك، وتذكّر الكلمة قبل أن تضغط عليها. غيّر الكلمات المخفية كل مرة حتى لا تحفظ مواضع الفراغات.</p>
    </div>
  );
}

type FillQ = { text: string[]; blanks: number[]; answer: string[]; opts: string[][]; ref: string };

function buildFill(q: TrainerProps["q"], range: [number, number], blanksN: number, count: number): FillQ[] {
  const pool: string[] = [];
  for (let g = range[0]; g <= range[1]; g++) pool.push(...words(q.surahs[q.flat[g].s - 1].a[q.flat[g].a - 1]));
  const all = pool.filter((w) => normalize(w).length >= 3);
  const gs = shuffle(Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[0] + i)).slice(0, count);
  return gs.map((g) => {
    const f = q.flat[g];
    const ws = words(q.surahs[f.s - 1].a[f.a - 1]);
    const cand = ws.map((w, i) => i).filter((i) => normalize(ws[i]).length >= 3);
    const blanks = shuffle(cand)
      .slice(0, Math.min(blanksN, Math.max(1, cand.length)))
      .sort((a, b) => a - b);
    const opts = blanks.map((bi) => {
      const correct = ws[bi];
      const used = new Set([normalize(correct)]);
      const wrong: string[] = [];
      const src = shuffle(all);
      for (const w of src) {
        if (wrong.length >= 3) break;
        const n = normalize(w);
        if (!used.has(n)) {
          used.add(n);
          wrong.push(w);
        }
      }
      let guard = 0;
      while (wrong.length < 3 && guard++ < 200) {
        const rg = Math.floor(Math.random() * q.total);
        const rw = words(q.surahs[q.flat[rg].s - 1].a[q.flat[rg].a - 1]);
        const w = rw[Math.floor(Math.random() * rw.length)];
        const n = normalize(w);
        if (!used.has(n) && n.length >= 3) {
          used.add(n);
          wrong.push(w);
        }
      }
      return shuffle([correct, ...wrong]);
    });
    return { text: ws, blanks, answer: blanks.map((b) => ws[b]), opts, ref: `${q.surahs[f.s - 1].n} : ${f.a}` };
  });
}

export function FillTrainer({ q, range, onDone }: TrainerProps) {
  const [blanksN, setBlanksN] = useState(1);
  const [round, setRound] = useState(0);
  const questions = useMemo(() => buildFill(q, range, blanksN, 10), [q, range, blanksN, round]);
  const [qi, setQi] = useState(0);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<(string | null)[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<null | boolean>(null);

  useEffect(() => {
    setQi(0);
    setStep(0);
    setPicked([]);
    setScore(0);
    setStreak(0);
    setFeedback(null);
  }, [questions]);

  const cur = questions[qi];
  const finished = qi >= questions.length;
  if (!cur && !finished) return null;

  function choose(opt: string) {
    if (feedback !== null) return;
    const ok = normalize(opt) === normalize(cur.answer[step]);
    setPicked((p) => [...p, opt]);
    setFeedback(ok);
    if (ok) {
      setScore((s) => s + 1);
      setStreak((s) => s + 1);
    } else setStreak(0);
  }
  function next() {
    setFeedback(null);
    if (step + 1 < cur.blanks.length) setStep(step + 1);
    else {
      setStep(0);
      setPicked([]);
      if (qi + 1 >= questions.length) setQi(questions.length);
      else setQi(qi + 1);
    }
  }

  if (finished) {
    const total = questions.reduce((n, x) => n + x.blanks.length, 0);
    return (
      <div className="card p-8 text-center space-y-3 pop">
        <div className="text-5xl">{score === total ? "🏆" : "🌟"}</div>
        <div className="text-2xl font-black">
          نتيجتك: {toAr(score)} / {toAr(total)}
        </div>
        <div className="flex justify-center gap-2">
          <button className="btn btn-primary" onClick={() => setRound(round + 1)}>
            🔁 جولة جديدة
          </button>
          <button className="btn btn-gold" onClick={onDone}>
            ✅ إنهاء
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
        <span>عدد الفراغات:</span>
        {[1, 2, 3].map((n) => (
          <button key={n} className={`chip cursor-pointer ${blanksN === n ? "chip-active" : ""}`} onClick={() => setBlanksN(n)}>
            {toAr(n)}
          </button>
        ))}
        <div className="flex-1" />
        <span className="chip">
          السؤال {toAr(qi + 1)}/{toAr(questions.length)}
        </span>
        <span className="chip">✅ {toAr(score)}</span>
        <span className="chip">🔥 {toAr(streak)}</span>
      </div>
      <ProgressBar value={qi} max={questions.length} />
      <div className="card p-6 leading-[2.4] quran text-center" style={{ fontSize: 30 }}>
        {cur.text.map((w, i) => {
          const bi = cur.blanks.indexOf(i);
          if (bi === -1) return <span key={i}>{w} </span>;
          if (bi < step || (bi === step && feedback !== null)) {
            const okAns = normalize(picked[bi] ?? "") === normalize(cur.answer[bi]);
            return (
              <span key={i} className={okAns ? "text-emerald-600" : "text-red-600"}>
                {okAns ? w : `${picked[bi]}→${w}`}{" "}
              </span>
            );
          }
          return (
            <span key={i} className={bi === step ? "border-b-4 border-amber-500 px-6" : "border-b-2 border-dashed px-5 opacity-60"}>
              {" "}
              ؟{" "}
            </span>
          );
        })}
        <div className="text-xs muted font-sans mt-1">({cur.ref})</div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {cur.opts[step].map((o) => {
          const isAns = normalize(o) === normalize(cur.answer[step]);
          const state = feedback === null ? "" : isAns ? "!bg-emerald-600 !text-white" : picked[picked.length - 1] === o ? "!bg-red-600 !text-white" : "opacity-50";
          return (
            <button key={o} className={`btn btn-ghost quran !text-2xl !py-3 ${state}`} onClick={() => choose(o)}>
              {o}
            </button>
          );
        })}
      </div>
      {feedback !== null && (
        <div className="flex items-center justify-between pop">
          <div className={`font-bold ${feedback ? "text-emerald-600" : "text-red-600"}`}>{feedback ? "✅ أحسنت!" : "❌ الصحيح: " + cur.answer[step]}</div>
          <button className="btn btn-primary" onClick={next}>
            التالي ←
          </button>
        </div>
      )}
    </div>
  );
}

type Puzzle = { ref: string; words: string[] };

export function OrderTrainer({ q, range, onDone }: TrainerProps) {
  const ayahs = useAyahs(q, range);
  const puzzles = useMemo<Puzzle[]>(() => {
    const out: Puzzle[] = [];
    for (const a of shuffle(ayahs)) {
      const ws = words(a.text);
      if (ws.length < 2) continue;
      const parts = Math.ceil(ws.length / 9);
      const size = Math.ceil(ws.length / parts);
      for (let i = 0; i < ws.length; i += size) {
        const chunk = ws.slice(i, i + size);
        if (chunk.length >= 2) out.push({ ref: `${q.surahs[a.s - 1].n} : ${a.a}${parts > 1 ? ` (جزء ${toAr(i / size + 1)})` : ""}`, words: chunk });
      }
    }
    return out.slice(0, 10);
  }, [ayahs, q]);

  const [qi, setQi] = useState(0);
  const [score, setScore] = useState(0);
  const [chosen, setChosen] = useState<number[]>([]);
  const [result, setResult] = useState<null | boolean>(null);
  const cur = puzzles[qi];
  const order = useMemo(() => (cur ? shuffle(cur.words.map((_, i) => i)) : []), [cur]);

  useEffect(() => {
    setQi(0);
    setScore(0);
    setChosen([]);
    setResult(null);
  }, [puzzles]);

  if (!puzzles.length) return <div className="card p-6 muted">اختر نطاقاً يحتوي على آيات أطول قليلاً.</div>;
  if (qi >= puzzles.length) {
    return (
      <div className="card p-8 text-center space-y-3 pop">
        <div className="text-5xl">🏆</div>
        <div className="text-2xl font-black">
          أصبتَ {toAr(score)} من {toAr(puzzles.length)}
        </div>
        <button className="btn btn-gold" onClick={onDone}>
          ✅ إنهاء
        </button>
      </div>
    );
  }
  const remaining = order.filter((i) => !chosen.includes(i));

  function check() {
    const ok = chosen.every((ci, pos) => normalize(cur.words[ci]) === normalize(cur.words[pos]));
    setResult(ok);
    if (ok) setScore((s) => s + 1);
  }
  function next() {
    setChosen([]);
    setResult(null);
    setQi(qi + 1);
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between text-sm font-bold">
        <span>
          اللغز {toAr(qi + 1)} من {toAr(puzzles.length)} — <span className="muted">{cur.ref}</span>
        </span>
        <span className="chip">✅ {toAr(score)}</span>
      </div>
      <ProgressBar value={qi} max={puzzles.length} />
      <div className={`card p-5 min-h-[110px] quran flex flex-wrap gap-2 items-center ${result === true ? "!border-emerald-500" : result === false ? "!border-red-500" : ""}`} style={{ fontSize: 28 }}>
        {chosen.length === 0 && <span className="muted font-sans text-base">اضغط الكلمات بالترتيب الصحيح...</span>}
        {chosen.map((ci) => (
          <button key={ci} className="btn btn-ghost !text-2xl quran" disabled={result !== null} onClick={() => setChosen(chosen.filter((x) => x !== ci))}>
            {cur.words[ci]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 justify-center">
        {remaining.map((i) => (
          <button key={i} className="btn btn-gold quran !text-2xl" disabled={result !== null} onClick={() => setChosen([...chosen, i])}>
            {cur.words[i]}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        {result === null ? (
          <>
            <button className="btn btn-primary" disabled={remaining.length > 0} onClick={check}>
              تحقّق ✓
            </button>
            <button className="btn btn-ghost" onClick={() => setChosen([])}>
              مسح
            </button>
          </>
        ) : (
          <>
            <div className={`font-bold ${result ? "text-emerald-600" : "text-red-600"}`}>{result ? "✅ صحيح!" : "❌ الترتيب الصحيح: " + cur.words.join(" ")}</div>
            <div className="flex-1" />
            <button className="btn btn-primary" onClick={next}>
              التالي ←
            </button>
          </>
        )}
      </div>
    </div>
  );
}
