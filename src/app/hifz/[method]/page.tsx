"use client";
import { Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { Loading, RangePicker } from "@/components/ui";
import { TRAINERS } from "@/components/trainers";
import { METHODS } from "@/lib/methods";
import { RECITERS } from "@/lib/audio";
import { ayahAt, rangeLabel } from "@/lib/quran";

function Inner() {
  const { method } = useParams<{ method: string }>();
  const sp = useSearchParams();
  const { quran: q, state, update, award, setMemorized } = useApp();
  const [range, setRange] = useState<[number, number]>([0, 0]);
  const [done, setDone] = useState(false);
  const [session, setSession] = useState(0);
  const m = METHODS.find((x) => x.id === method);
  const Trainer = TRAINERS[method];
  const onRange = useCallback((r: [number, number]) => setRange(r), []);

  if (!m || !Trainer) return <div className="card p-8 text-center">الطريقة غير موجودة. <Link href="/hifz" className="underline">العودة</Link></div>;
  if (!q) return <Loading />;

  const surah = Math.min(114, Math.max(1, Number(sp.get("surah")) || 1));

  function finish() {
    if (done) return;
    setDone(true);
    update((s) => ({
      ...s,
      stats: { ...s.stats, sessions: s.stats.sessions + 1, methods: s.stats.methods.includes(method) ? s.stats.methods : [...s.stats.methods, method] },
    }));
    award(25, "أحسنت! أتممت جلسة حفظ");
  }

  function markAll() {
    if (!q) return;
    const bySurah: Record<number, number[]> = {};
    for (let g = range[0]; g <= range[1]; g++) {
      const a = ayahAt(q, g);
      (bySurah[a.s] ||= []).push(a.a);
    }
    Object.entries(bySurah).forEach(([s, ay]) => setMemorized(Number(s), ay, true));
  }

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl bg-gradient-to-l ${m.color} p-6 text-white shadow-lg`}>
        <Link href="/hifz" className="text-sm opacity-80 hover:opacity-100">
          ← كل الطرق
        </Link>
        <h1 className="text-3xl font-black mt-1">
          {m.icon} {m.name}
        </h1>
        <p className="opacity-90 mt-1">{m.desc}</p>
      </div>

      <div className="grid lg:grid-cols-[320px_1fr] gap-5 items-start">
        <aside className="card p-4 space-y-4 lg:sticky lg:top-20">
          <h2 className="font-extrabold">⚙️ إعدادات الجلسة</h2>
          <RangePicker q={q} onChange={onRange} initialSurah={surah} maxAyahs={m.id === "listen" ? 120 : 40} />
          <label className="text-sm font-bold block">
            القارئ
            <select
              className="input mt-1"
              value={state.settings.reciter}
              onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, reciter: e.target.value } }))}
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-bold block">
            سرعة التلاوة: {state.settings.rate}×
            <input
              type="range"
              min={0.6}
              max={1.5}
              step={0.1}
              className="w-full accent-emerald-600"
              value={state.settings.rate}
              onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, rate: Number(e.target.value) } }))}
            />
          </label>
          <div className="soft p-3 text-xs space-y-1">
            <div className="font-bold">طريقة العمل:</div>
            <ol className="list-decimal mr-4 space-y-0.5">
              {m.how.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ol>
          </div>
        </aside>

        <section className="space-y-4 min-w-0">
          {range[1] > 0 || range[0] > 0 || true ? (
            <div key={`${range.join("-")}-${session}`}>
              <Trainer q={q} range={range} reciter={state.settings.reciter} rate={state.settings.rate} onDone={finish} />
            </div>
          ) : null}
          {done && (
            <div className="card p-6 text-center space-y-3 pop border-emerald-500">
              <div className="text-4xl">🎉</div>
              <div className="text-xl font-black">ما شاء الله! أنهيت الجلسة</div>
              <div className="muted text-sm">{rangeLabel(q, range[0], range[1])}</div>
              <div className="flex flex-wrap gap-2 justify-center">
                <button className="btn btn-primary" onClick={() => { markAll(); }}>
                  ✅ علّم هذا المقطع كمحفوظ
                </button>
                <button className="btn btn-ghost" onClick={() => { setDone(false); setSession(session + 1); }}>
                  🔁 جلسة جديدة
                </button>
                <Link href="/hifz" className="btn btn-gold">
                  جرّب طريقة أخرى
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Inner />
    </Suspense>
  );
}
