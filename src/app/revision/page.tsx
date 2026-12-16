"use client";
import { useCallback, useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import RangeTest from "@/components/RangeTest";
import { LoginHint, Loading, PageHeader, RangePicker } from "@/components/ui";
import { addDays, diffDays, fmtDate, toAr, today } from "@/lib/arabic";
import { evenSplit, manazil, nearFar, PRESETS } from "@/lib/plans";
import { pageRange, rangeLabel, type Quran } from "@/lib/quran";
import { SRS_INTERVALS, type Plan } from "@/lib/state";
import { usePlayer } from "@/lib/audio";
import { ayahAt } from "@/lib/quran";

type TestTarget = { range: [number, number]; label: string } | null;

function PlayRange({ q, range }: { q: Quran; range: [number, number] }) {
  const { state } = useApp();
  const { play, stop, playing } = usePlayer(state.settings.reciter, state.settings.rate);
  return (
    <button
      className="btn btn-ghost btn-sm"
      onClick={() => {
        if (playing) return stop();
        const items = [];
        for (let g = range[0]; g <= Math.min(range[1], range[0] + 150); g++) {
          const a = ayahAt(q, g);
          items.push({ s: a.s, a: a.a });
        }
        play(items);
      }}
    >
      {playing ? "⏹ إيقاف" : "🔊 استمع"}
    </button>
  );
}

function PlanSetup({ q }: { q: Quran }) {
  const { update, notify } = useApp();
  const [preset, setPreset] = useState("month");
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(604);
  const [days, setDays] = useState(30);
  const [nearFrom, setNearFrom] = useState(582);
  const [nearTo, setNearTo] = useState(604);
  const [farDays, setFarDays] = useState(30);

  function create() {
    let sched;
    let name = PRESETS.find((p) => p.id === preset)!.name;
    if (preset === "week") sched = evenSplit(1, 604, 7);
    else if (preset === "ten") sched = evenSplit(1, 604, 10);
    else if (preset === "month") sched = evenSplit(1, 604, 30).map((d, i) => d.map(([a, b]) => [a, b, `الجزء ${i + 1} تقريباً`] as [number, number, string]));
    else if (preset === "manazil") sched = manazil(q);
    else if (preset === "nearfar") sched = nearFar(nearFrom, nearTo, 1, Math.max(1, nearFrom - 1), farDays);
    else {
      sched = evenSplit(from, Math.max(from, to), Math.max(1, days));
      name = `مراجعة الصفحات ${from}-${to}`;
    }
    const plan: Plan = { type: preset, name, start: today(), days: sched.length, sched, done: [] };
    update((s) => ({ ...s, plan }));
    notify("تم إنشاء خطتك! ابدأ ورد اليوم 🌟");
  }

  const num = (v: string, min: number, max: number) => Math.min(max, Math.max(min, Number(v) || min));

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {PRESETS.map((p) => (
          <button key={p.id} onClick={() => setPreset(p.id)} className={`card p-4 text-right transition hover:-translate-y-0.5 ${preset === p.id ? "!border-emerald-600 ring-2 ring-emerald-500/40" : ""}`}>
            <div className="flex justify-between">
              <span className="text-2xl">{p.icon}</span>
              <span className="chip">{p.perDay}</span>
            </div>
            <div className="font-extrabold mt-1">{p.name}</div>
            <p className="text-sm mt-1">{p.desc}</p>
            <div className="text-xs muted mt-2">👤 {p.best}</div>
          </button>
        ))}
      </div>
      <div className="card p-5 space-y-3">
        {preset === "custom" && (
          <div className="grid grid-cols-3 gap-3">
            <label className="text-sm font-bold">من صفحة<input className="input mt-1" type="number" value={from} onChange={(e) => setFrom(num(e.target.value, 1, 604))} /></label>
            <label className="text-sm font-bold">إلى صفحة<input className="input mt-1" type="number" value={to} onChange={(e) => setTo(num(e.target.value, 1, 604))} /></label>
            <label className="text-sm font-bold">عدد الأيام<input className="input mt-1" type="number" value={days} onChange={(e) => setDays(num(e.target.value, 1, 365))} /></label>
          </div>
        )}
        {preset === "nearfar" && (
          <div className="grid grid-cols-3 gap-3">
            <label className="text-sm font-bold">القريب: من صفحة<input className="input mt-1" type="number" value={nearFrom} onChange={(e) => setNearFrom(num(e.target.value, 2, 604))} /></label>
            <label className="text-sm font-bold">إلى صفحة<input className="input mt-1" type="number" value={nearTo} onChange={(e) => setNearTo(num(e.target.value, 2, 604))} /></label>
            <label className="text-sm font-bold">أيام دورة البعيد<input className="input mt-1" type="number" value={farDays} onChange={(e) => setFarDays(num(e.target.value, 1, 120))} /></label>
            <p className="col-span-3 text-xs muted">القريب = ما حفظته مؤخراً (يُراجع يومياً). البعيد = الصفحات السابقة له (١ إلى {nearFrom - 1}) وتُوزّع على أيام الدورة.</p>
          </div>
        )}
        {preset !== "custom" && preset !== "nearfar" && <p className="text-sm muted">سيتم تقسيم المصحف تلقائياً وإنشاء جدول بالأيام ابتداءً من اليوم.</p>}
        <button className="btn btn-primary" onClick={create}>
          🚀 ابدأ هذه الخطة
        </button>
      </div>
    </div>
  );
}

function ActivePlan({ q, plan, onTest }: { q: Quran; plan: Plan; onTest: (t: TestTarget) => void }) {
  const { update, award } = useApp();
  const idx = Math.max(0, Math.min(plan.days - 1, diffDays(plan.start, today())));
  const finished = plan.done.length >= plan.days;
  const [sel, setSel] = useState(idx);
  const dayTasks = plan.sched[sel] || [];

  function toggleDone(d: number) {
    const was = plan.done.includes(d);
    update((s) => {
      if (!s.plan) return s;
      return {
        ...s,
        plan: { ...s.plan, done: was ? s.plan.done.filter((x) => x !== d) : [...s.plan.done, d] },
        stats: was ? s.stats : { ...s.stats, reviews: s.stats.reviews + 1 },
      };
    });
    if (!was) award(25, "أتممتَ ورد المراجعة");
  }

  return (
    <div className="space-y-5">
      <div className="hero-bg rounded-2xl text-white p-5 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[220px]">
          <div className="text-sm opacity-80">خطتك الحالية</div>
          <div className="text-2xl font-black">{plan.name}</div>
          <div className="text-sm opacity-90">بدأت {fmtDate(plan.start)} · {toAr(plan.days)} يوماً</div>
        </div>
        <div className="text-center">
          <div className="text-4xl font-black">{toAr(plan.done.length)}/{toAr(plan.days)}</div>
          <div className="text-xs opacity-80">أيام مكتملة</div>
        </div>
        <button className="btn !bg-white/15 !text-white border !border-white/30 btn-sm" onClick={() => confirm("هل تريد إلغاء الخطة؟") && update((s) => ({ ...s, plan: null }))}>
          إلغاء الخطة
        </button>
      </div>

      {finished && <div className="card p-5 text-center border-amber-500"><div className="text-4xl">🎉</div><div className="text-xl font-black">ما شاء الله! أتممتَ الخطة كاملة — تقبّل الله منك</div><button className="btn btn-gold mt-2" onClick={() => update((s) => ({ ...s, plan: null }))}>ابدأ خطة جديدة</button></div>}

      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-lg">
            {sel === idx ? "ورد اليوم" : `اليوم ${toAr(sel + 1)}`} <span className="muted text-sm font-normal">— {fmtDate(addDays(plan.start, sel))}</span>
          </h3>
          {plan.done.includes(sel) && <span className="chip !bg-emerald-600 !text-white">✔ مكتمل</span>}
        </div>
        {dayTasks.map(([p1, p2, label], i) => {
          const r = pageRange(q, p1, p2);
          return (
            <div key={i} className="soft p-3 flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-[200px]">
                <div className="font-bold">{label}</div>
                <div className="text-sm muted">
                  الصفحات {toAr(p1)} – {toAr(p2)} · {rangeLabel(q, r[0], r[1])}
                </div>
              </div>
              <PlayRange q={q} range={r} />
              <button className="btn btn-gold btn-sm" onClick={() => onTest({ range: r, label })}>
                🧪 اختبرني
              </button>
            </div>
          );
        })}
        <button className={`btn w-full ${plan.done.includes(sel) ? "btn-ghost" : "btn-primary"}`} onClick={() => toggleDone(sel)}>
          {plan.done.includes(sel) ? "↩ إلغاء الإكمال" : "✅ أتممتُ ورد هذا اليوم"}
        </button>
      </div>

      <div className="card p-5">
        <h3 className="font-extrabold mb-3">📅 جدول الخطة</h3>
        <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
          {Array.from({ length: plan.days }, (_, d) => {
            const done = plan.done.includes(d);
            const missed = !done && d < idx;
            return (
              <button
                key={d}
                onClick={() => setSel(d)}
                className={`rounded-xl py-2 text-sm font-bold border transition ${
                  done ? "bg-emerald-600 text-white border-emerald-600" : missed ? "bg-red-100 dark:bg-red-950/40 border-red-300 text-red-700" : d === idx ? "bg-amber-100 dark:bg-amber-900/30 border-amber-500" : "bg-[var(--soft)] border-[var(--border)]"
                } ${sel === d ? "ring-2 ring-emerald-500" : ""}`}
              >
                {toAr(d + 1)}
              </button>
            );
          })}
        </div>
        <div className="flex gap-3 text-xs muted mt-3">
          <span>🟩 مكتمل</span>
          <span>🟥 فائت</span>
          <span>🟨 اليوم</span>
        </div>
      </div>
    </div>
  );
}

function Srs({ q, onTest }: { q: Quran; onTest: (t: TestTarget) => void }) {
  const { state, update, award } = useApp();
  const [kind, setKind] = useState<"j" | "s">("j");
  const [num, setNum] = useState(30);
  const items = Object.entries(state.srs);
  const t = today();
  const due = items.filter(([, v]) => v.due <= t).sort((a, b) => a[1].due.localeCompare(b[1].due));
  const upcoming = items.filter(([, v]) => v.due > t).sort((a, b) => a[1].due.localeCompare(b[1].due));
  const [active, setActive] = useState<string | null>(null);

  const rangeOf = (key: string): [number, number] => {
    const id = Number(key.slice(1));
    if (key[0] === "j") return [q.juz[id - 1], (id < 30 ? q.juz[id] : q.total) - 1];
    return [q.offsets[id - 1], q.offsets[id - 1] + q.surahs[id - 1].a.length - 1];
  };

  function add(k: string, label: string) {
    update((s) => (s.srs[k] ? s : { ...s, srs: { ...s.srs, [k]: { box: 0, due: today(), last: "", label } } }));
  }

  function rate(key: string, level: 0 | 1 | 2) {
    update((s) => {
      const it = s.srs[key];
      if (!it) return s;
      const box = level === 0 ? 0 : level === 1 ? it.box : Math.min(SRS_INTERVALS.length - 1, it.box + 1);
      const interval = level === 0 ? 1 : level === 1 ? Math.max(1, Math.round(SRS_INTERVALS[box] / 2)) : SRS_INTERVALS[box];
      return {
        ...s,
        srs: { ...s.srs, [key]: { ...it, box, last: today(), due: addDays(today(), interval) } },
        stats: { ...s.stats, reviews: s.stats.reviews + 1 },
      };
    });
    setActive(null);
    award(15, "تمت المراجعة");
  }

  const fullSurahs = Object.entries(state.mem).filter(([s, a]) => a.length === q.surahs[Number(s) - 1].a.length);

  return (
    <div className="space-y-5">
      <div className="soft p-4 text-sm leading-7">
        <b>المراجعة المتباعدة (نظام لايتنر):</b> كل وحدة تحفظها لها «صندوق». إن راجعتها بسهولة انتقلت لصندوق أبعد (١ ← ٣ ← ٧ ← ١٤ ← ٣٠ ← ٦٠ ← ١٢٠ يوماً)، وإن نسيتها عادت لليوم التالي. هكذا تراجع الأضعف أكثر وتوفّر وقتك.
      </div>

      <div className="card p-4 space-y-3">
        <div className="font-extrabold">➕ أضف وحدة للمراجعة</div>
        <div className="flex flex-wrap gap-2 items-end">
          <select className="input !w-auto" value={kind} onChange={(e) => { setKind(e.target.value as "j" | "s"); setNum(1); }}>
            <option value="j">جزء</option>
            <option value="s">سورة</option>
          </select>
          <select className="input !w-auto" value={num} onChange={(e) => setNum(Number(e.target.value))}>
            {kind === "j"
              ? Array.from({ length: 30 }, (_, i) => i + 1).map((x) => <option key={x} value={x}>الجزء {x}</option>)
              : q.surahs.map((s) => <option key={s.i} value={s.i}>{s.i}. {s.n}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => add(`${kind}${num}`, kind === "j" ? `الجزء ${num}` : `سورة ${q.surahs[num - 1].n}`)}>
            إضافة
          </button>
          {fullSurahs.length > 0 && (
            <button className="btn btn-gold" onClick={() => fullSurahs.forEach(([s]) => add(`s${s}`, `سورة ${q.surahs[Number(s) - 1].n}`))}>
              أضف كل سوري المحفوظة ({toAr(fullSurahs.length)})
            </button>
          )}
        </div>
      </div>

      <div>
        <h3 className="font-extrabold text-lg mb-2">⏰ مستحقة اليوم ({toAr(due.length)})</h3>
        {due.length === 0 && <div className="card p-5 text-center muted">لا توجد مراجعات مستحقة 🎉 {items.length === 0 && "— أضف وحدات من الأعلى"}</div>}
        <div className="space-y-3">
          {due.map(([key, v]) => (
            <div key={key} className="card p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex-1">
                  <div className="font-extrabold text-lg">{v.label}</div>
                  <div className="text-xs muted">الصندوق {toAr(v.box + 1)} · آخر مراجعة: {v.last || "لم تُراجع بعد"}</div>
                </div>
                <PlayRange q={q} range={rangeOf(key)} />
                <button className="btn btn-gold btn-sm" onClick={() => onTest({ range: rangeOf(key), label: v.label })}>
                  🧪 اختبرني
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => setActive(active === key ? null : key)}>
                  ✅ راجعتُها
                </button>
              </div>
              {active === key && (
                <div className="soft p-3 pop flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm">كيف كانت المراجعة؟</span>
                  <button className="btn btn-primary btn-sm" onClick={() => rate(key, 2)}>😄 سهلة</button>
                  <button className="btn btn-gold btn-sm" onClick={() => rate(key, 1)}>🙂 متوسطة</button>
                  <button className="btn btn-danger btn-sm" onClick={() => rate(key, 0)}>😟 صعبة / نسيت</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {upcoming.length > 0 && (
        <div>
          <h3 className="font-extrabold text-lg mb-2">📆 القادمة</h3>
          <div className="grid sm:grid-cols-2 gap-2">
            {upcoming.map(([key, v]) => (
              <div key={key} className="soft p-3 flex items-center gap-2">
                <div className="flex-1">
                  <div className="font-bold">{v.label}</div>
                  <div className="text-xs muted">بعد {toAr(diffDays(t, v.due))} يوم · {fmtDate(v.due)}</div>
                </div>
                <button className="text-red-600 text-sm" onClick={() => update((s) => { const n = { ...s.srs }; delete n[key]; return { ...s, srs: n }; })}>
                  حذف
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function FreeTest({ q, onTest }: { q: Quran; onTest: (t: TestTarget) => void }) {
  const [range, setRange] = useState<[number, number]>([0, 0]);
  const cb = useCallback((r: [number, number]) => setRange(r), []);
  return (
    <div className="card p-5 space-y-4 max-w-xl">
      <div className="font-extrabold">🎲 اختبار حرّ على أي مقطع</div>
      <RangePicker q={q} onChange={cb} initialSurah={2} />
      <button className="btn btn-primary" onClick={() => onTest({ range, label: rangeLabel(q, range[0], range[1]) })}>
        🧪 ابدأ الاختبار
      </button>
    </div>
  );
}

const TIPS = [
  { t: "قاعدة ١:٣", d: "لكل صفحة حفظ جديد راجع ثلاث صفحات قديمة. المراجعة هي الحفظ الحقيقي." },
  { t: "المراجعة في الصلاة", d: "اجعل ما تراجعه ورد صلاتك في النوافل والقيام — اختبار عملي لحفظك." },
  { t: "سمّع لغيرك", d: "التسميع لرفيق يكشف أخطاء لا تراها بنفسك. استخدم ميزة «رفيق الحفظ»." },
  { t: "ثبّت المتشابهات", d: "افتح أداة المتشابهات في «أدوات» وركّز على مواضع الخلط." },
  { t: "غيّر القارئ والمصحف", d: "الاستماع لقارئ جديد ينعش الحفظ ويكشف الاعتماد على نغمة واحدة." },
  { t: "النوم والمراجعة", d: "راجع قبل النوم ثم بعد الفجر: النوم يثبّت الذاكرة." },
];

export default function RevisionPage() {
  const { quran: q, state } = useApp();
  const [tab, setTab] = useState<"plan" | "srs" | "test" | "tips">("plan");
  const [test, setTest] = useState<TestTarget>(null);
  const dueCount = useMemo(() => Object.values(state.srs).filter((v) => v.due <= today()).length, [state.srs]);

  if (!q) return <Loading />;
  const tabs = [
    { id: "plan", t: "📅 خطة المراجعة" },
    { id: "srs", t: `🔁 المراجعة المتباعدة${dueCount ? ` (${toAr(dueCount)})` : ""}` },
    { id: "test", t: "🧪 اختبار حرّ" },
    { id: "tips", t: "💡 نصائح للخاتمين" },
  ] as const;

  return (
    <div className="space-y-5">
      <PageHeader icon="🔁" title="مراجعة الخاتمين" sub="لمن ختم القرآن: خطط جاهزة، وجدول يومي يتابعه الموقع، ومراجعة متباعدة ذكية، واختبارات تكشف نقاط ضعفك." />
      <LoginHint text="سجّل حسابك ليُحفظ جدول مراجعتك وتصل إليه من أي جهاز." />
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.id} className={`chip cursor-pointer !text-sm !py-1.5 ${tab === t.id ? "chip-active" : ""}`} onClick={() => { setTab(t.id); setTest(null); }}>
            {t.t}
          </button>
        ))}
      </div>

      {test && (
        <div className="space-y-3 border-2 border-amber-400/60 rounded-2xl p-4">
          <div className="flex justify-between items-center">
            <div className="font-extrabold">🧪 {test.label}</div>
            <button className="btn btn-ghost btn-sm" onClick={() => setTest(null)}>✕ إغلاق الاختبار</button>
          </div>
          <RangeTest q={q} range={test.range} />
        </div>
      )}

      {tab === "plan" && (state.plan ? <ActivePlan q={q} plan={state.plan} onTest={setTest} /> : <PlanSetup q={q} />)}
      {tab === "srs" && <Srs q={q} onTest={setTest} />}
      {tab === "test" && <FreeTest q={q} onTest={setTest} />}
      {tab === "tips" && (
        <div className="grid sm:grid-cols-2 gap-3">
          {TIPS.map((x) => (
            <div key={x.t} className="card p-4">
              <div className="font-extrabold text-emerald-700 dark:text-emerald-300">{x.t}</div>
              <p className="text-sm mt-1">{x.d}</p>
            </div>
          ))}
          <div className="card p-4 sm:col-span-2 bg-amber-50 dark:bg-amber-950/20">
            <div className="quran text-2xl">«تَعَاهَدُوا هَذَا الْقُرْآنَ، فَوَالَّذِي نَفْسُ مُحَمَّدٍ بِيَدِهِ لَهُوَ أَشَدُّ تَفَلُّتًا مِنَ الْإِبِلِ فِي عُقُلِهَا»</div>
            <div className="text-xs muted mt-1">متفق عليه</div>
          </div>
        </div>
      )}
    </div>
  );
}
