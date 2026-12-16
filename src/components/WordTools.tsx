"use client";
import { useEffect, useMemo, useState } from "react";
import { normalize, shuffle, toAr, words } from "@/lib/arabic";
import { seededHide } from "./trainers/common";

export function WordFade({ text, onMastered, font = "hadith-text" }: { text: string; onMastered?: () => void; font?: string }) {
  const ws = useMemo(() => words(text), [text]);
  const [pct, setPct] = useState(0.25);
  const [seed, setSeed] = useState(1);
  const [rev, setRev] = useState<Set<number>>(new Set());
  const hide = useMemo(() => seededHide(ws.length, pct, seed), [ws.length, pct, seed]);
  useEffect(() => setRev(new Set()), [pct, seed, text]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm font-bold">مستوى الإخفاء:</span>
        {[0.25, 0.5, 0.75, 1].map((p) => (
          <button key={p} className={`chip cursor-pointer ${pct === p ? "chip-active" : ""}`} onClick={() => setPct(p)}>
            {toAr(p * 100)}٪
          </button>
        ))}
        <button className="chip cursor-pointer" onClick={() => setSeed(seed + 1)}>
          🎲 تغيير
        </button>
      </div>
      <div className={`card p-6 ${font}`} style={{ fontSize: 26, lineHeight: 2.6 }}>
        {ws.map((w, i) =>
          hide[i] && !rev.has(i) ? (
            <span key={i} className="word-hidden" style={{ width: `${Math.max(2.2, w.length * 0.5)}em` }} onClick={() => setRev(new Set(rev).add(i))}>
              {w}
            </span>
          ) : (
            <span key={i}>{w}{" "}</span>
          ),
        )}
      </div>
      <div className="flex justify-between items-center">
        <span className="text-xs muted">اضغط على الفراغ لكشف الكلمة بعد أن تتذكرها</span>
        {pct < 1 ? (
          <button className="btn btn-primary btn-sm" onClick={() => setPct(Math.min(1, pct + 0.25))}>
            ارفع المستوى ⬆
          </button>
        ) : (
          <button className="btn btn-gold btn-sm" onClick={onMastered}>
            ✅ أتقنتُ الإخفاء الكامل
          </button>
        )}
      </div>
    </div>
  );
}

export function WordOrder({ text, onDone, font = "hadith-text" }: { text: string; onDone?: () => void; font?: string }) {
  const puzzles = useMemo(() => {
    const ws = words(text);
    const parts = Math.min(5, Math.ceil(ws.length / 8));
    const size = Math.ceil(ws.length / Math.ceil(ws.length / 8));
    const out: string[][] = [];
    for (let i = 0; i < ws.length && out.length < parts; i += size) {
      const c = ws.slice(i, i + size);
      if (c.length >= 2) out.push(c);
    }
    return out.length ? out : [ws];
  }, [text]);
  const [qi, setQi] = useState(0);
  const [chosen, setChosen] = useState<number[]>([]);
  const [res, setRes] = useState<boolean | null>(null);
  useEffect(() => {
    setQi(0);
    setChosen([]);
    setRes(null);
  }, [text]);
  const cur = puzzles[qi];
  const order = useMemo(() => (cur ? shuffle(cur.map((_, i) => i)) : []), [cur]);
  if (!cur) return null;
  const remaining = order.filter((i) => !chosen.includes(i));

  return (
    <div className="space-y-4">
      <div className="chip">
        المقطع {toAr(qi + 1)} من {toAr(puzzles.length)}
      </div>
      <div className={`card p-4 min-h-[100px] flex flex-wrap gap-2 ${font} ${res === true ? "!border-emerald-500" : res === false ? "!border-red-500" : ""}`} style={{ fontSize: 24 }}>
        {chosen.length === 0 && <span className="muted font-sans text-sm">اضغط الكلمات بالترتيب الصحيح...</span>}
        {chosen.map((ci) => (
          <button key={ci} className={`btn btn-ghost ${font}`} style={{ fontSize: 22 }} disabled={res !== null} onClick={() => setChosen(chosen.filter((x) => x !== ci))}>
            {cur[ci]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 justify-center">
        {remaining.map((i) => (
          <button key={i} className={`btn btn-gold ${font}`} style={{ fontSize: 22 }} disabled={res !== null} onClick={() => setChosen([...chosen, i])}>
            {cur[i]}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        {res === null ? (
          <button
            className="btn btn-primary"
            disabled={remaining.length > 0}
            onClick={() => setRes(chosen.every((ci, p) => normalize(cur[ci]) === normalize(cur[p])))}
          >
            تحقّق ✓
          </button>
        ) : (
          <>
            <span className={`font-bold ${res ? "text-emerald-600" : "text-red-600"}`}>{res ? "✅ صحيح" : "❌ الصحيح: " + cur.join(" ")}</span>
            <div className="flex-1" />
            <button
              className="btn btn-primary"
              onClick={() => {
                if (qi + 1 >= puzzles.length) onDone?.();
                else {
                  setQi(qi + 1);
                  setChosen([]);
                  setRes(null);
                }
              }}
            >
              {qi + 1 >= puzzles.length ? "إنهاء ✅" : "التالي ←"}
            </button>
          </>
        )}
        <button className="btn btn-ghost btn-sm" onClick={() => setChosen([])} disabled={res !== null}>
          مسح
        </button>
      </div>
    </div>
  );
}
