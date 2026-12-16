"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Loading, PageHeader } from "@/components/ui";
import { addDays, fmtDate, toAr, today, words } from "@/lib/arabic";
import { memorizedCount } from "@/lib/state";
import type { Quran } from "@/lib/quran";

function Mutashabihat({ q }: { q: Quran }) {
  const [s, setS] = useState(2);
  const [kind, setKind] = useState<"start" | "end">("start");
  const [n, setN] = useState(4);

  const index = useMemo(() => {
    const m = new Map<string, number[]>();
    for (let g = 0; g < q.total; g++) {
      const w = q.norm[g].split(" ");
      if (w.length < n + 1) continue;
      const key = kind === "start" ? w.slice(0, n).join(" ") : w.slice(-n).join(" ");
      const arr = m.get(key);
      if (arr) arr.push(g);
      else m.set(key, [g]);
    }
    return m;
  }, [q, kind, n]);

  const groups = useMemo(() => {
    const out: { g: number; others: number[] }[] = [];
    const base = q.offsets[s - 1];
    for (let i = 0; i < q.surahs[s - 1].a.length; i++) {
      const g = base + i;
      const w = q.norm[g].split(" ");
      if (w.length < n + 1) continue;
      const key = kind === "start" ? w.slice(0, n).join(" ") : w.slice(-n).join(" ");
      const arr = index.get(key) || [];
      if (arr.length > 1) out.push({ g, others: arr.filter((x) => x !== g) });
    }
    return out;
  }, [q, s, index, kind, n]);

  const show = (g: number) => {
    const f = q.flat[g];
    return { ref: `${q.surahs[f.s - 1].n} : ${toAr(f.a)}`, text: q.surahs[f.s - 1].a[f.a - 1], s: f.s, a: f.a };
  };

  return (
    <div className="space-y-4">
      <div className="soft p-4 text-sm leading-7">
        <b>كاشف المتشابهات:</b> يحلّل الموقع المصحف كله ويعرض لك الآيات في السورة التي تتشابه {kind === "start" ? "بدايتها" : "نهايتها"} مع آيات أخرى — وهي أكثر مواضع الخلط عند الحفّاظ. ركّز عليها عند المراجعة.
      </div>
      <div className="card p-4 grid sm:grid-cols-3 gap-3">
        <label className="text-sm font-bold">
          السورة
          <select className="input mt-1" value={s} onChange={(e) => setS(Number(e.target.value))}>
            {q.surahs.map((x) => <option key={x.i} value={x.i}>{x.i}. {x.n}</option>)}
          </select>
        </label>
        <label className="text-sm font-bold">
          نوع التشابه
          <select className="input mt-1" value={kind} onChange={(e) => setKind(e.target.value as "start" | "end")}>
            <option value="start">تشابه البداية</option>
            <option value="end">تشابه النهاية (الفواصل)</option>
          </select>
        </label>
        <label className="text-sm font-bold">
          عدد الكلمات المتطابقة
          <select className="input mt-1" value={n} onChange={(e) => setN(Number(e.target.value))}>
            {[2, 3, 4, 5, 6].map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </label>
      </div>
      <div className="text-sm muted">وُجد {toAr(groups.length)} موضع متشابه في سورة {q.surahs[s - 1].n}</div>
      <div className="space-y-3">
        {groups.slice(0, 60).map(({ g, others }) => {
          const a = show(g);
          return (
            <div key={g} className="card p-4 space-y-2">
              <div className="quran text-2xl leading-loose">{a.text} <span className="text-xs font-sans muted">({a.ref})</span></div>
              <div className="text-xs font-bold text-amber-700 dark:text-amber-300">يشبه {toAr(others.length)} موضعاً آخر:</div>
              <div className="space-y-1.5">
                {others.slice(0, 5).map((o) => {
                  const b = show(o);
                  return (
                    <Link href={`/quran/${b.s}#a${b.a}`} key={o} className="block soft p-2 hover:shadow">
                      <span className="quran text-lg">{words(b.text).slice(0, 14).join(" ")}{words(b.text).length > 14 ? " ..." : ""}</span>
                      <span className="text-xs muted mr-2">({b.ref})</span>
                    </Link>
                  );
                })}
                {others.length > 5 && <div className="text-xs muted">و{toAr(others.length - 5)} مواضع أخرى</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PlanCalc() {
  const { state } = useApp();
  const mem = memorizedCount(state);
  const remaining = 6236 - mem;
  const [perDay, setPerDay] = useState(5);
  const daysNeeded = Math.ceil(remaining / perDay);
  const rows = [
    { l: "سطر واحد يومياً", v: 1 * 0.6667 },
    { l: "٥ أسطر (ثلث صفحة)", v: 5 * 0.6667 / 1 },
    { l: "نصف صفحة", v: 5 },
    { l: "صفحة واحدة", v: 10.3 },
    { l: "صفحتان", v: 20.6 },
  ];
  return (
    <div className="space-y-4">
      <div className="card p-5 space-y-4">
        <div className="grid grid-cols-3 text-center gap-2">
          <div><div className="text-3xl font-black">{toAr(mem)}</div><div className="text-xs muted">محفوظ</div></div>
          <div><div className="text-3xl font-black">{toAr(remaining)}</div><div className="text-xs muted">متبقٍ</div></div>
          <div><div className="text-3xl font-black">{toAr(daysNeeded)}</div><div className="text-xs muted">يوماً للختم</div></div>
        </div>
        <label className="text-sm font-bold block">
          وتيرة الحفظ: {toAr(perDay)} آيات يومياً ≈ {toAr((perDay / 10.3).toFixed(1))} صفحة
          <input type="range" min={1} max={40} value={perDay} onChange={(e) => setPerDay(Number(e.target.value))} className="w-full accent-emerald-600" />
        </label>
        <div className="hero-bg rounded-2xl p-4 text-white text-center">
          بهذه الوتيرة تختم الحفظ بإذن الله في <b>{fmtDate(addDays(today(), daysNeeded))}</b>
          <div className="text-sm opacity-80">(بعد {toAr(Math.round(daysNeeded / 30.4))} شهراً تقريباً)</div>
        </div>
      </div>
      <div className="card p-4">
        <h3 className="font-extrabold mb-2">مقارنة الوتائر (من الصفر)</h3>
        <table className="w-full text-sm">
          <thead><tr className="text-right muted"><th className="py-1">المقدار</th><th>آيات/يوم تقريباً</th><th>مدة الختم</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.l} className="border-t border-[var(--border)]">
                <td className="py-2 font-bold">{r.l}</td>
                <td>{toAr(r.v.toFixed(1))}</td>
                <td>{toAr((6236 / r.v / 365).toFixed(1))} سنة</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function KhatmaCalc() {
  const [days, setDays] = useState(30);
  const pages = 604 / days;
  return (
    <div className="card p-5 space-y-4 max-w-xl">
      <label className="text-sm font-bold block">
        أريد أن أختم القرآن في: {toAr(days)} يوماً
        <input type="range" min={1} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-full accent-emerald-600" />
      </label>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="soft p-3"><div className="text-2xl font-black">{toAr(pages.toFixed(1))}</div><div className="text-xs muted">صفحة يومياً</div></div>
        <div className="soft p-3"><div className="text-2xl font-black">{toAr((30 / days).toFixed(2))}</div><div className="text-xs muted">جزء يومياً</div></div>
        <div className="soft p-3"><div className="text-2xl font-black">{toAr((pages / 5).toFixed(1))}</div><div className="text-xs muted">صفحة بعد كل صلاة</div></div>
      </div>
      <p className="text-xs muted">يستغرق قراءة الصفحة الواحدة نحو ٢-٣ دقائق تقريباً، أي ≈ {toAr(Math.round(pages * 2.5))} دقيقة يومياً.</p>
    </div>
  );
}

function Tasbeeh() {
  const [c, setC] = useState(0);
  const [target, setTarget] = useState(33);
  const [round, setRound] = useState(0);
  const dhikr = ["سبحان الله", "الحمد لله", "الله أكبر", "لا إله إلا الله", "أستغفر الله", "اللهم صلّ على محمد"];
  const [d, setD] = useState(0);
  return (
    <div className="card p-6 text-center space-y-4 max-w-sm mx-auto">
      <select className="input" value={d} onChange={(e) => { setD(Number(e.target.value)); setC(0); }}>
        {dhikr.map((x, i) => <option key={x} value={i}>{x}</option>)}
      </select>
      <div className="hadith-text text-3xl">{dhikr[d]}</div>
      <button
        className="mx-auto grid h-44 w-44 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-900 text-white text-6xl font-black shadow-xl active:scale-95 transition"
        onClick={() => {
          if (navigator.vibrate) navigator.vibrate(15);
          if (c + 1 >= target) { setRound(round + 1); setC(0); if (navigator.vibrate) navigator.vibrate([60, 40, 60]); } else setC(c + 1);
        }}
      >
        {toAr(c)}
      </button>
      <div className="flex justify-center gap-2 items-center text-sm">
        {[33, 100].map((n) => <button key={n} className={`chip cursor-pointer ${target === n ? "chip-active" : ""}`} onClick={() => { setTarget(n); setC(0); }}>{toAr(n)}</button>)}
        <span className="chip">الدورات: {toAr(round)}</span>
        <button className="chip cursor-pointer" onClick={() => { setC(0); setRound(0); }}>تصفير</button>
      </div>
    </div>
  );
}

export default function Tools() {
  const { quran: q } = useApp();
  const [tab, setTab] = useState("mut");
  if (!q) return <Loading />;
  const tabs = [["mut", "🔍 كاشف المتشابهات"], ["plan", "🧮 حاسبة خطة الحفظ"], ["khatma", "📆 حاسبة الختمة"], ["tasbeeh", "📿 المسبحة"]];
  return (
    <div className="space-y-5">
      <PageHeader icon="🧰" title="أدوات مساعدة" sub="أدوات ذكية تكمّل رحلتك: تحصين مواضع الخلط، وتخطيط الوقت، ومسبحة إلكترونية." />
      <div className="flex flex-wrap gap-2">
        {tabs.map(([k, v]) => (
          <button key={k} className={`chip cursor-pointer !text-sm !py-1.5 ${tab === k ? "chip-active" : ""}`} onClick={() => setTab(k)}>{v}</button>
        ))}
      </div>
      {tab === "mut" && <Mutashabihat q={q} />}
      {tab === "plan" && <PlanCalc />}
      {tab === "khatma" && <KhatmaCalc />}
      {tab === "tasbeeh" && <Tasbeeh />}
    </div>
  );
}
