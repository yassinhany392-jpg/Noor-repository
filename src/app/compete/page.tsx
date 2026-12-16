"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import QuizPlayer, { type QuizResult } from "@/components/QuizPlayer";
import { Loading, PageHeader, RangePicker } from "@/components/ui";
import { hashStr, mulberry32, toAr, today } from "@/lib/arabic";
import { makeQuiz, QTYPE_INFO, type QType, type Question } from "@/lib/quiz";
import { juzRange, rangeLabel, surahRange, type Quran } from "@/lib/quran";

type Row = { id: number; displayName: string; avatar: string; points: number; games: number; best: number };

function Leaderboard() {
  const [period, setPeriod] = useState("week");
  const [rows, setRows] = useState<Row[]>([]);
  const [me, setMe] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    fetch(`/api/leaderboard?period=${period}`)
      .then((r) => r.json())
      .then((d) => {
        setRows(d.rows);
        setMe(d.me);
      })
      .finally(() => setLoading(false));
  }, [period]);
  const medals = ["🥇", "🥈", "🥉"];
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {[["today", "اليوم"], ["week", "الأسبوع"], ["month", "الشهر"], ["all", "الكل"]].map(([k, v]) => (
          <button key={k} className={`chip cursor-pointer !text-sm !py-1.5 ${period === k ? "chip-active" : ""}`} onClick={() => setPeriod(k)}>
            {v}
          </button>
        ))}
      </div>
      <div className="card overflow-hidden">
        {loading ? <div className="p-6 muted">جارٍ التحميل...</div> : rows.length === 0 ? (
          <div className="p-8 text-center muted">لا توجد نتائج بعد في هذه الفترة. كن أول من ينافس! 🏁</div>
        ) : (
          rows.map((r, i) => (
            <div key={r.id} className={`flex items-center gap-3 px-4 py-3 border-b border-[var(--border)] last:border-0 ${r.id === me ? "bg-amber-50 dark:bg-amber-900/20" : ""}`}>
              <div className="w-8 text-center text-xl font-black">{medals[i] || toAr(i + 1)}</div>
              <div className="text-2xl">{r.avatar}</div>
              <div className="flex-1">
                <div className="font-extrabold">{r.displayName}{r.id === me ? " (أنت)" : ""}</div>
                <div className="text-xs muted">{toAr(r.games)} مسابقة · أفضل نتيجة {toAr(r.best || 0)}٪</div>
              </div>
              <div className="chip !bg-emerald-700 !text-white !text-sm">{toAr(r.points)} نقطة</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const PRESETS: { name: string; icon: string; range: (q: Quran) => [number, number] }[] = [
  { name: "جزء عمّ", icon: "🌟", range: (q) => juzRange(q, 30) },
  { name: "سورة البقرة", icon: "🐄", range: (q) => surahRange(q, 2) },
  { name: "سورة الكهف", icon: "⛰️", range: (q) => surahRange(q, 18) },
  { name: "سورة يس", icon: "💚", range: (q) => surahRange(q, 36) },
  { name: "سورة الملك", icon: "👑", range: (q) => surahRange(q, 67) },
  { name: "الجزء ٢٩", icon: "📗", range: (q) => juzRange(q, 29) },
  { name: "آل عمران", icon: "🏛️", range: (q) => surahRange(q, 3) },
  { name: "المصحف كله", icon: "🕋", range: (q) => [0, q.total - 1] },
];

function Inner() {
  const { quran: q, user, update, award, openAuth, notify } = useApp();
  const sp = useSearchParams();
  const [tab, setTab] = useState<"play" | "daily" | "board">(sp.get("surah") ? "play" : "play");
  const [range, setRange] = useState<[number, number]>([0, 0]);
  const [types, setTypes] = useState<QType[]>(["next", "complete", "missing", "surah"]);
  const [count, setCount] = useState(10);
  const [secs, setSecs] = useState(0);
  const [run, setRun] = useState<null | { qs: Question[]; mode: string; scope: string; secs: number }>(null);
  const [result, setResult] = useState<null | { r: QuizResult; points: number | null; scope: string }>(null);
  const cb = useCallback((r: [number, number]) => setRange(r), []);
  const surahParam = Math.min(114, Math.max(1, Number(sp.get("surah")) || 1));

  const start = useCallback(
    (rng: [number, number], mode: string, scope: string, tys: QType[], n: number, s: number, seed?: number) => {
      if (!q) return;
      const qs = makeQuiz(q, rng, tys, n, seed !== undefined ? mulberry32(seed) : Math.random);
      if (!qs.length) return notify("هذا النطاق صغير جداً لهذا النوع من الأسئلة، جرّب نطاقاً أوسع");
      setResult(null);
      setRun({ qs, mode, scope, secs: s });
    },
    [q, notify],
  );

  async function finish(r: QuizResult) {
    if (!run) return;
    const { mode, scope } = run;
    let points: number | null = null;
    if (user) {
      const res = await fetch("/api/leaderboard", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, scope, score: r.score, total: r.total }) });
      if (res.ok) points = (await res.json()).points;
    }
    update((s) => ({
      ...s,
      stats: { ...s.stats, quizzes: s.stats.quizzes + 1, perfect: s.stats.perfect + (r.score === r.total ? 1 : 0) },
    }));
    award(Math.max(5, r.score * 4 + (r.score === r.total ? 20 : 0)));
    setResult({ r, points, scope });
    setRun(null);
  }

  const dailySeed = useMemo(() => hashStr(today()), []);
  if (!q) return <Loading />;

  if (run) {
    return (
      <div className="max-w-3xl mx-auto space-y-3">
        <div className="flex justify-between items-center">
          <div className="font-extrabold">🏆 {run.scope}</div>
          <button className="btn btn-ghost btn-sm" onClick={() => setRun(null)}>✕ إنهاء</button>
        </div>
        <QuizPlayer questions={run.qs} secondsPerQ={run.secs} onFinish={finish} />
      </div>
    );
  }

  if (result) {
    const pct = Math.round((result.r.score / result.r.total) * 100);
    return (
      <div className="max-w-xl mx-auto card p-8 text-center space-y-4 pop">
        <div className="text-6xl">{pct === 100 ? "🏆" : pct >= 70 ? "🥇" : pct >= 40 ? "👍" : "💪"}</div>
        <div className="text-3xl font-black">
          {toAr(result.r.score)} / {toAr(result.r.total)}
        </div>
        <div className="muted">{result.scope}</div>
        {result.points !== null ? (
          <div className="chip !bg-emerald-700 !text-white !text-base mx-auto">+{toAr(result.points)} نقطة في لوحة الشرف</div>
        ) : (
          <div className="soft p-3 text-sm">
            سجّل دخولك لتحتسب نقاطك في لوحة الشرف وتنافس الآخرين.
            <button className="btn btn-primary btn-sm mr-2" onClick={() => openAuth("register")}>تسجيل</button>
          </div>
        )}
        <div className="flex gap-2 justify-center">
          <button className="btn btn-primary" onClick={() => setResult(null)}>مسابقة جديدة</button>
          <button className="btn btn-gold" onClick={() => { setResult(null); setTab("board"); }}>لوحة الشرف 🏅</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader icon="🏆" title="مسابقات القرآن" sub="اختبر حفظك في أي سورة أو جزء: الآية التالية، إكمال الآية، الكلمة الناقصة، موضع الآية... واجمع النقاط وتصدّر لوحة الشرف." />
      <div className="flex flex-wrap gap-2">
        {[["play", "🎯 مسابقة جديدة"], ["daily", "📅 تحدّي اليوم"], ["board", "🏅 لوحة الشرف"]].map(([k, v]) => (
          <button key={k} className={`chip cursor-pointer !text-sm !py-1.5 ${tab === k ? "chip-active" : ""}`} onClick={() => setTab(k as typeof tab)}>
            {v}
          </button>
        ))}
      </div>

      {tab === "play" && (
        <div className="space-y-5">
          <div>
            <h3 className="font-extrabold mb-2">⚡ سباق سريع</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESETS.map((p) => (
                <button key={p.name} className="card p-3 text-center hover:-translate-y-0.5 hover:shadow-lg transition" onClick={() => start(p.range(q), "preset", p.name, ["next", "complete", "missing", "surah", "number", "juz", "prev"], 10, 20)}>
                  <div className="text-2xl">{p.icon}</div>
                  <div className="font-bold text-sm">{p.name}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="card p-5 grid md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="font-extrabold">🛠️ مسابقة مخصّصة</h3>
              <RangePicker q={q} onChange={cb} initialSurah={surahParam} />
            </div>
            <div className="space-y-3">
              <div>
                <div className="text-sm font-bold mb-1">أنواع الأسئلة</div>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(QTYPE_INFO) as QType[]).map((t) => (
                    <button key={t} className={`chip cursor-pointer ${types.includes(t) ? "chip-active" : ""}`} onClick={() => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])}>
                      {QTYPE_INFO[t].icon} {QTYPE_INFO[t].name}
                    </button>
                  ))}
                </div>
                <p className="text-xs muted mt-1">أسئلة «من أي سورة» و«عدد الآيات» و«الجزء» تظهر فقط إذا اتّسع النطاق لأكثر من سورة/جزء.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-bold">
                  عدد الأسئلة
                  <select className="input mt-1" value={count} onChange={(e) => setCount(Number(e.target.value))}>
                    {[5, 10, 15, 20, 30].map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
                <label className="text-sm font-bold">
                  الوقت لكل سؤال
                  <select className="input mt-1" value={secs} onChange={(e) => setSecs(Number(e.target.value))}>
                    <option value={0}>بلا وقت</option>
                    <option value={30}>٣٠ ثانية</option>
                    <option value={20}>٢٠ ثانية</option>
                    <option value={12}>١٢ ثانية (تحدٍّ)</option>
                  </select>
                </label>
              </div>
              <button className="btn btn-primary w-full" disabled={!types.length} onClick={() => start(range, "custom", rangeLabel(q, range[0], range[1]), types, count, secs)}>
                🚀 ابدأ المسابقة
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "daily" && (
        <div className="card p-8 text-center space-y-4 max-w-xl mx-auto">
          <div className="text-6xl">📅</div>
          <h2 className="text-2xl font-black">تحدّي اليوم</h2>
          <p className="muted">١٢ سؤالاً متنوّعاً من المصحف كله، نفس الأسئلة لجميع المتنافسين اليوم، ٢٠ ثانية لكل سؤال. أول محاولة فقط تُحتسب في لوحة الشرف مع مكافأة +٢٠ نقطة.</p>
          <button className="btn btn-gold !px-8 !py-3 !text-lg" onClick={() => start([0, q.total - 1], "daily", "تحدّي اليوم", ["next", "complete", "missing", "surah", "number", "juz", "prev", "count"], 12, 20, dailySeed)}>
            ⚔️ ابدأ التحدّي
          </button>
          {!user && <p className="text-xs muted">سجّل دخولك لتُحتسب نقاطك.</p>}
        </div>
      )}

      {tab === "board" && <Leaderboard />}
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
