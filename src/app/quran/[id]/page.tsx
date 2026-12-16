"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { AyahMark, Loading } from "@/components/ui";
import { RECITERS, usePlayer } from "@/lib/audio";
import { toAr } from "@/lib/arabic";
import { juzOfG, pageOfG } from "@/lib/quran";

let tafsirCache: string[][] | null = null;
async function getTafsir() {
  if (!tafsirCache) tafsirCache = await fetch("/data/tafsir.json").then((r) => r.json());
  return tafsirCache!;
}

export default function SurahPage() {
  const { id } = useParams<{ id: string }>();
  const sid = Number(id);
  const { quran: q, state, update, setMemorized, notify } = useApp();
  const { play, stop, playing, cur } = usePlayer(state.settings.reciter, state.settings.rate);
  const [tafsir, setTafsir] = useState<string[][] | null>(null);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [showTafsirAll, setShowTafsirAll] = useState(false);
  const curRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!q) return;
    const h = window.location.hash;
    if (h) setTimeout(() => document.getElementById(h.slice(1))?.scrollIntoView({ block: "center" }), 200);
  }, [q, sid]);
  useEffect(() => {
    curRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [cur]);
  useEffect(() => {
    stop();
  }, [sid, stop]);

  async function toggleTafsir(a: number) {
    if (!tafsir) setTafsir(await getTafsir());
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(a)) n.delete(a);
      else n.add(a);
      return n;
    });
  }

  if (!q) return <Loading />;
  const s = q.surahs[sid - 1];
  if (!s) return <div className="card p-8 text-center">السورة غير موجودة</div>;
  const mem = new Set(state.mem[sid] || []);
  const g0 = q.offsets[sid - 1];
  const fs = state.settings.fs;

  const startFrom = (a: number) =>
    play(
      s.a.slice(a - 1).map((_, i) => ({ s: sid, a: a + i })),
      {},
    );

  return (
    <div className="space-y-5">
      <div className="hero-bg rounded-3xl p-6 md:p-8 text-white text-center shadow-xl">
        <div className="flex justify-between text-sm opacity-80">
          {sid > 1 ? <Link href={`/quran/${sid - 1}`}>→ {q.surahs[sid - 2].n}</Link> : <span />}
          {sid < 114 ? <Link href={`/quran/${sid + 1}`}>{q.surahs[sid].n} ←</Link> : <span />}
        </div>
        <h1 className="quran text-5xl md:text-6xl text-amber-300">سورة {s.n}</h1>
        <div className="mt-1 opacity-90">
          {s.t === "م" ? "مكية" : "مدنية"} · {toAr(s.a.length)} آية · الجزء {toAr(juzOfG(q, g0))} · الصفحة {toAr(pageOfG(q, g0))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2 justify-center">
          {!playing ? (
            <button className="btn btn-gold" onClick={() => startFrom(1)}>
              ▶ استمع للسورة
            </button>
          ) : (
            <button className="btn btn-danger" onClick={stop}>
              ⏹ إيقاف
            </button>
          )}
          <Link href={`/hifz/smart?surah=${sid}`} className="btn !bg-white/15 !text-white border !border-white/30">
            🧠 ابدأ حفظها
          </Link>
          <Link href={`/compete?surah=${sid}`} className="btn !bg-white/15 !text-white border !border-white/30">
            🏆 اختبر نفسك
          </Link>
        </div>
      </div>

      <div className="card p-3 flex flex-wrap items-center gap-3 text-sm">
        <select className="input !w-auto" value={state.settings.reciter} onChange={(e) => update((x) => ({ ...x, settings: { ...x.settings, reciter: e.target.value } }))}>
          {RECITERS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 font-bold">
          حجم الخط
          <input type="range" min={22} max={52} value={fs} className="accent-emerald-600" onChange={(e) => update((x) => ({ ...x, settings: { ...x.settings, fs: Number(e.target.value) } }))} />
        </label>
        <button className="btn btn-ghost btn-sm" onClick={async () => { if (!tafsir) setTafsir(await getTafsir()); setShowTafsirAll(!showTafsirAll); }}>
          📚 {showTafsirAll ? "إخفاء التفسير" : "إظهار التفسير للكل"}
        </button>
        <div className="flex-1" />
        <span className="chip">
          محفوظ: {toAr(mem.size)} / {toAr(s.a.length)}
        </span>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => {
            const all = mem.size === s.a.length;
            setMemorized(sid, s.a.map((_, i) => i + 1), !all);
            notify(all ? "تم إلغاء التعليم" : `بارك الله فيك! علّمتَ سورة ${s.n} كمحفوظة`);
          }}
        >
          {mem.size === s.a.length ? "إلغاء حفظ السورة" : "✅ حفظتُ السورة كاملة"}
        </button>
      </div>

      {sid !== 1 && sid !== 9 && <div className="quran text-center text-4xl text-emerald-800 dark:text-emerald-300 py-2">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>}

      <div className="space-y-2">
        {s.a.map((text, i) => {
          const a = i + 1;
          const active = cur?.s === sid && cur?.a === a;
          const isMem = mem.has(a);
          return (
            <div
              key={a}
              id={`a${a}`}
              ref={active ? curRef : undefined}
              className={`card p-4 transition ${active ? "!border-amber-500 shadow-lg" : ""} ${isMem ? "!bg-emerald-50 dark:!bg-emerald-950/40" : ""}`}
            >
              <div className="quran" style={{ fontSize: fs }}>
                {text} <AyahMark n={a} />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                <button className="btn btn-ghost btn-sm" onClick={() => (active && playing ? stop() : startFrom(a))}>
                  {active && playing ? "⏹" : "▶"} استمع
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => toggleTafsir(a)}>
                  📚 تفسير
                </button>
                <button className={`btn btn-sm ${isMem ? "btn-primary" : "btn-ghost"}`} onClick={() => setMemorized(sid, [a], !isMem)}>
                  {isMem ? "✅ محفوظة" : "☐ علّمها"}
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    navigator.clipboard?.writeText(`﴿${text}﴾ [${s.n}: ${a}]`);
                    notify("تم نسخ الآية");
                  }}
                >
                  📋
                </button>
                <span className="text-xs muted mr-auto">ص {toAr(pageOfG(q, g0 + i))}</span>
              </div>
              {(showTafsirAll || open.has(a)) && tafsir && (
                <div className="mt-3 soft p-3 text-sm leading-7">
                  <div className="font-bold text-amber-700 dark:text-amber-300 mb-1">التفسير الميسّر</div>
                  {tafsir[sid - 1][i]}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
