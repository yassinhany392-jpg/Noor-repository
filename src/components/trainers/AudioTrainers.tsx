"use client";
import { useEffect, useRef, useState } from "react";
import { usePlayer } from "@/lib/audio";
import { toAr } from "@/lib/arabic";
import { AyahBlock, ProgressBar, useAyahs, type TrainerProps } from "./common";

export function RepeatTrainer({ q, range, reciter, rate, onDone }: TrainerProps) {
  const ayahs = useAyahs(q, range);
  const [i, setI] = useState(0);
  const [reps, setReps] = useState(5);
  const [count, setCount] = useState(0);
  const [hidden, setHidden] = useState(false);
  const { play, stop, playing } = usePlayer(reciter, rate);
  const cur = ayahs[i];

  useEffect(() => {
    setI(0);
  }, [range]);
  useEffect(() => {
    stop();
    setCount(0);
    setHidden(false);
  }, [i, stop]);

  if (!cur) return null;
  const last = i === ayahs.length - 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm font-bold">
        <span>
          الآية {toAr(i + 1)} من {toAr(ayahs.length)}
        </span>
        <span className="chip">تكرار: {toAr(count)} / {toAr(reps)}</span>
      </div>
      <ProgressBar value={i} max={ayahs.length} />
      <div className="card p-6 text-center min-h-[180px] flex items-center justify-center">
        {hidden ? (
          <div className="muted text-lg">🙈 النص مخفي — سمّع الآية من حفظك ثم اكشف للتأكد</div>
        ) : (
          <AyahBlock item={cur} size={34} active={playing} />
        )}
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm font-bold">عدد التكرار:</span>
        {[3, 5, 10, 20].map((n) => (
          <button key={n} className={`chip cursor-pointer ${reps === n ? "chip-active" : ""}`} onClick={() => setReps(n)}>
            {toAr(n)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {!playing ? (
          <button
            className="btn btn-primary"
            onClick={() => {
              setCount(0);
              play([cur], { repeat: reps, onItem: (_, __, r) => setCount(r + 1), gap: 600 });
            }}
          >
            ▶ ابدأ التكرار ({toAr(reps)} مرات)
          </button>
        ) : (
          <button className="btn btn-danger" onClick={stop}>
            ⏹ إيقاف
          </button>
        )}
        <button className="btn btn-gold" onClick={() => setHidden(!hidden)}>
          {hidden ? "👁️ اكشف النص" : "🙈 أخفِ وسمّع"}
        </button>
        <button className="btn btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>
          → السابقة
        </button>
        {!last ? (
          <button className="btn btn-ghost" onClick={() => setI(i + 1)}>
            التالية ←
          </button>
        ) : (
          <button className="btn btn-primary" onClick={onDone}>
            ✅ إنهاء الجلسة
          </button>
        )}
      </div>
      <p className="text-xs muted">💡 اقرأ مع القارئ بصوتك، ثم أخفِ النص وسمّع، ولا تنتقل حتى تتقن الآية دون تردد.</p>
    </div>
  );
}

export function ChainTrainer({ q, range, reciter, rate, onDone }: TrainerProps) {
  const ayahs = useAyahs(q, range);
  const [k, setK] = useState(0);
  const [onlyNew, setOnlyNew] = useState(false);
  const { play, stop, playing, cur } = usePlayer(reciter, rate);

  useEffect(() => {
    setK(0);
  }, [range]);
  useEffect(() => {
    stop();
  }, [k, stop]);

  const chain = ayahs.slice(0, k + 1);
  const shown = onlyNew ? chain.slice(-1) : chain;
  const last = k === ayahs.length - 1;

  return (
    <div className="space-y-4">
      <div className="flex justify-between text-sm font-bold">
        <span>
          الحلقة {toAr(k + 1)} من {toAr(ayahs.length)}
        </span>
        <span className="chip">⛓️ آية ١ ← {toAr(k + 1)}</span>
      </div>
      <ProgressBar value={k} max={ayahs.length} />
      <div className="card p-6 leading-loose min-h-[160px]">
        {!onlyNew && chain.length > 1 && <div className="text-xs muted mb-2">ما سبق (راجعه) + الآية الجديدة بالأسفل</div>}
        {shown.map((a, idx) => (
          <span key={a.g} className={idx === shown.length - 1 ? "text-emerald-700 dark:text-emerald-300" : "opacity-80"}>
            <AyahBlock item={a} size={30} active={playing && cur?.s === a.s && cur?.a === a.a} />
          </span>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {!playing ? (
          <button className="btn btn-primary" onClick={() => play(chain, { loops: 2, gap: 300 })}>
            ▶ استمع للسلسلة (مرتين)
          </button>
        ) : (
          <button className="btn btn-danger" onClick={stop}>
            ⏹ إيقاف
          </button>
        )}
        <button className="btn btn-gold" onClick={() => setOnlyNew(!onlyNew)}>
          {onlyNew ? "عرض السلسلة كاملة" : "🙈 أخفِ السابق واقرأه من ذاكرتك"}
        </button>
        <button className="btn btn-ghost" disabled={k === 0} onClick={() => setK(k - 1)}>
          → رجوع
        </button>
        {!last ? (
          <button className="btn btn-primary" onClick={() => setK(k + 1)}>
            أتقنتُ السلسلة، أضف آية ←
          </button>
        ) : (
          <button className="btn btn-primary" onClick={onDone}>
            ✅ ربطتُ المقطع كاملاً
          </button>
        )}
      </div>
      <p className="text-xs muted">💡 في كل حلقة اقرأ كل ما سبق بالتسلسل من حفظك قبل أن تنظر في الجديد، ثم أضف الآية الجديدة.</p>
    </div>
  );
}

export function ListenTrainer({ q, range, reciter, rate, onDone }: TrainerProps) {
  const ayahs = useAyahs(q, range);
  const [repeat, setRepeat] = useState(2);
  const [loops, setLoops] = useState(3);
  const [gap, setGap] = useState(1500);
  const [showText, setShowText] = useState(true);
  const [sleep, setSleep] = useState(0);
  const [dim, setDim] = useState(false);
  const { play, stop, playing, cur } = usePlayer(reciter, rate);
  const [info, setInfo] = useState({ l: 0, r: 0 });
  const sleepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const curRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    curRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [cur]);

  function start() {
    if (sleepTimer.current) clearTimeout(sleepTimer.current);
    if (sleep) sleepTimer.current = setTimeout(stop, sleep * 60000);
    play(
      ayahs.map((a) => ({ s: a.s, a: a.a })),
      {
        repeat,
        loops,
        gap,
        onItem: (_, __, r, l) => setInfo({ l: l + 1, r: r + 1 }),
        onDone,
      },
    );
  }
  useEffect(
    () => () => {
      if (sleepTimer.current) clearTimeout(sleepTimer.current);
    },
    [],
  );

  const Sel = ({ label, value, set, opts }: { label: string; value: number; set: (n: number) => void; opts: [number, string][] }) => (
    <label className="text-sm font-bold">
      {label}
      <select className="input mt-1" value={value} onChange={(e) => set(Number(e.target.value))}>
        {opts.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Sel label="تكرار كل آية" value={repeat} set={setRepeat} opts={[[1, "مرة"], [2, "مرتان"], [3, "٣ مرات"], [5, "٥ مرات"], [10, "١٠ مرات"]]} />
        <Sel label="تكرار المقطع" value={loops} set={setLoops} opts={[[1, "مرة"], [3, "٣ مرات"], [5, "٥ مرات"], [10, "١٠ مرات"], [0, "بلا نهاية ∞"]]} />
        <Sel label="الفاصل بين الآيات" value={gap} set={setGap} opts={[[0, "بدون"], [1500, "ثانيتان"], [4000, "٤ ثوانٍ (لتردّد خلفه)"], [7000, "٧ ثوانٍ"]]} />
        <Sel label="مؤقّت النوم" value={sleep} set={setSleep} opts={[[0, "بدون"], [10, "١٠ دقائق"], [20, "٢٠ دقيقة"], [30, "٣٠ دقيقة"], [60, "ساعة"]]} />
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        {!playing ? (
          <button className="btn btn-primary" onClick={start}>
            ▶ ابدأ الاستماع
          </button>
        ) : (
          <button className="btn btn-danger" onClick={stop}>
            ⏹ إيقاف
          </button>
        )}
        <button className="btn btn-ghost" onClick={() => setShowText(!showText)}>
          {showText ? "إخفاء النص" : "إظهار النص"}
        </button>
        <button className="btn btn-ghost" onClick={() => setDim(true)}>
          😴 وضع النوم
        </button>
        {playing && (
          <span className="chip">
            دورة {toAr(info.l)} · تكرار {toAr(info.r)}
          </span>
        )}
      </div>
      {showText && (
        <div className="card p-5 max-h-[420px] overflow-y-auto leading-loose">
          {ayahs.map((a) => {
            const active = cur?.s === a.s && cur?.a === a.a;
            return (
              <div key={a.g} ref={active ? curRef : undefined} className="inline">
                <AyahBlock item={a} size={28} active={active} />
              </div>
            );
          })}
        </div>
      )}
      {dim && (
        <div className="fixed inset-0 z-[80] bg-black flex flex-col items-center justify-center text-white/50 gap-4" onClick={() => setDim(false)}>
          <div className="text-6xl">🌙</div>
          <div>{playing ? "يتم التشغيل... اضغط في أي مكان للعودة" : "اضغط للعودة"}</div>
        </div>
      )}
      <p className="text-xs muted">💡 اجعل الفاصل ٤ ثوانٍ لتردّد الآية خلف القارئ بصوتك — هذه أقوى طريقة للاستماع الفعّال.</p>
    </div>
  );
}
