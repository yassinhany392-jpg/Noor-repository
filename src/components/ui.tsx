"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "./AppProvider";
import { juzRange, pageRange, surahRange, gOf, rangeLabel, type Quran } from "@/lib/quran";
import { toAr } from "@/lib/arabic";

export function Loading({ text = "جارٍ تحميل المصحف..." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3 muted">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
      <div className="font-semibold">{text}</div>
    </div>
  );
}

export function PageHeader({ icon, title, sub, children }: { icon: string; title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl md:text-4xl font-black title-grad flex items-center gap-2">
          <span>{icon}</span> {title}
        </h1>
        {sub && <p className="mt-1 muted max-w-2xl">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function AyahMark({ n }: { n: number }) {
  return <span className="ayah-no">﴿{toAr(n)}﴾</span>;
}

export function RequireQuran({ children }: { children: (q: Quran) => ReactNode }) {
  const { quran } = useApp();
  if (!quran) return <Loading />;
  return <>{children(quran)}</>;
}

export function LoginHint({ text }: { text: string }) {
  const { user, openAuth } = useApp();
  if (user) return null;
  return (
    <div className="soft p-3 flex flex-wrap items-center justify-between gap-2 text-sm mb-4">
      <span>💡 {text}</span>
      <button className="btn btn-primary btn-sm" onClick={() => openAuth("register")}>
        أنشئ حساباً مجانياً
      </button>
    </div>
  );
}

type Mode = "surah" | "juz" | "page";

/** Range picker producing a global ayah index range [from, to] */
export function RangePicker({
  q,
  onChange,
  modes = ["surah", "juz", "page"],
  initialSurah = 1,
  maxAyahs,
}: {
  q: Quran;
  onChange: (r: [number, number]) => void;
  modes?: Mode[];
  initialSurah?: number;
  maxAyahs?: number;
}) {
  const [mode, setMode] = useState<Mode>(modes[0]);
  const [s, setS] = useState(initialSurah);
  const [a1, setA1] = useState(1);
  const [a2, setA2] = useState(q.surahs[initialSurah - 1].a.length);
  const [j, setJ] = useState(30);
  const [p1, setP1] = useState(1);
  const [p2, setP2] = useState(1);
  const cb = useRef(onChange);
  useEffect(() => {
    cb.current = onChange;
  });

  let range: [number, number];
  if (mode === "surah") {
    const n = q.surahs[s - 1].a.length;
    const lo = Math.min(Math.max(1, a1), n);
    const hi = Math.min(Math.max(lo, a2), n);
    range = [gOf(q, s, lo), gOf(q, s, hi)];
  } else if (mode === "juz") range = juzRange(q, j);
  else range = pageRange(q, Math.min(p1, p2), Math.max(p1, p2));
  if (maxAyahs && range[1] - range[0] + 1 > maxAyahs) range = [range[0], range[0] + maxAyahs - 1];

  const key = range.join("-");
  useEffect(() => {
    cb.current(range);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const label: Record<Mode, string> = { surah: "سورة", juz: "جزء", page: "صفحات" };
  return (
    <div className="space-y-3">
      {modes.length > 1 && (
        <div className="flex gap-2">
          {modes.map((m) => (
            <button key={m} className={`chip cursor-pointer ${mode === m ? "chip-active" : ""}`} onClick={() => setMode(m)}>
              {label[m]}
            </button>
          ))}
        </div>
      )}
      {mode === "surah" && (
        <div className="grid grid-cols-3 gap-2">
          <label className="col-span-3 sm:col-span-1 text-sm font-bold">
            السورة
            <select
              className="input mt-1"
              value={s}
              onChange={(e) => {
                const v = Number(e.target.value);
                setS(v);
                setA1(1);
                setA2(q.surahs[v - 1].a.length);
              }}
            >
              {q.surahs.map((x) => (
                <option key={x.i} value={x.i}>
                  {x.i}. {x.n} ({x.a.length})
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-bold col-span-3 sm:col-span-1">
            من آية
            <input className="input mt-1" type="number" min={1} max={q.surahs[s - 1].a.length} value={a1} onChange={(e) => setA1(Number(e.target.value) || 1)} />
          </label>
          <label className="text-sm font-bold col-span-3 sm:col-span-1">
            إلى آية
            <input className="input mt-1" type="number" min={1} max={q.surahs[s - 1].a.length} value={a2} onChange={(e) => setA2(Number(e.target.value) || 1)} />
          </label>
        </div>
      )}
      {mode === "juz" && (
        <label className="text-sm font-bold block">
          الجزء
          <select className="input mt-1" value={j} onChange={(e) => setJ(Number(e.target.value))}>
            {Array.from({ length: 30 }, (_, i) => i + 1).map((x) => (
              <option key={x} value={x}>
                الجزء {x}
              </option>
            ))}
          </select>
        </label>
      )}
      {mode === "page" && (
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-bold">
            من صفحة
            <input className="input mt-1" type="number" min={1} max={604} value={p1} onChange={(e) => setP1(Math.min(604, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
          <label className="text-sm font-bold">
            إلى صفحة
            <input className="input mt-1" type="number" min={1} max={604} value={p2} onChange={(e) => setP2(Math.min(604, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
        </div>
      )}
      <div className="text-xs muted">
        النطاق المختار: {rangeLabel(q, range[0], range[1])} — <b>{range[1] - range[0] + 1}</b> آية
        {maxAyahs && range[1] - range[0] + 1 >= maxAyahs ? ` (الحد الأقصى ${maxAyahs})` : ""}
      </div>
    </div>
  );
}

export { surahRange };
