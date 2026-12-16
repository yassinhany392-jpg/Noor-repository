"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Loading, PageHeader } from "@/components/ui";
import { juzOfG, juzRange } from "@/lib/quran";
import { normalize, toAr } from "@/lib/arabic";

export default function QuranIndex() {
  const { quran: q, state } = useApp();
  const [query, setQuery] = useState("");
  const [juz, setJuz] = useState(0);
  const [tab, setTab] = useState<"surah" | "search">("surah");
  const [ayahQ, setAyahQ] = useState("");

  const surahs = useMemo(() => {
    if (!q) return [];
    const nq = normalize(query);
    return q.surahs.filter((s) => {
      if (nq && !normalize(s.n).includes(nq) && String(s.i) !== nq && !s.e.toLowerCase().includes(nq.toLowerCase())) return false;
      if (juz) {
        const [a, b] = juzRange(q, juz);
        const start = q.offsets[s.i - 1];
        const end = start + s.a.length - 1;
        if (end < a || start > b) return false;
      }
      return true;
    });
  }, [q, query, juz]);

  const results = useMemo(() => {
    if (!q) return [];
    const nq = normalize(ayahQ);
    if (nq.length < 3) return [];
    const out: number[] = [];
    for (let g = 0; g < q.total && out.length < 40; g++) if (q.norm[g].includes(nq)) out.push(g);
    return out;
  }, [q, ayahQ]);

  if (!q) return <Loading />;
  const total = Object.values(state.mem).reduce((n, a) => n + a.length, 0);

  return (
    <div>
      <PageHeader icon="📖" title="المصحف الشريف" sub="تصفّح السور، استمع بصوت ١٢ قارئاً، اطّلع على التفسير الميسّر، وعلّم ما حفظتَ.">
        <div className="chip">محفوظي: {toAr(total)} / ٦٢٣٦ آية</div>
      </PageHeader>

      <div className="flex gap-2 mb-4">
        <button className={`chip cursor-pointer ${tab === "surah" ? "chip-active" : ""}`} onClick={() => setTab("surah")}>
          فهرس السور
        </button>
        <button className={`chip cursor-pointer ${tab === "search" ? "chip-active" : ""}`} onClick={() => setTab("search")}>
          🔎 بحث في الآيات
        </button>
      </div>

      {tab === "surah" ? (
        <>
          <div className="card p-4 mb-4 space-y-3">
            <input className="input" placeholder="ابحث عن سورة بالاسم أو الرقم..." value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="flex flex-wrap gap-1.5">
              <button className={`chip cursor-pointer ${juz === 0 ? "chip-active" : ""}`} onClick={() => setJuz(0)}>
                كل الأجزاء
              </button>
              {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                <button key={j} className={`chip cursor-pointer ${juz === j ? "chip-active" : ""}`} onClick={() => setJuz(j)}>
                  جزء {toAr(j)}
                </button>
              ))}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {surahs.map((s) => {
              const m = (state.mem[s.i] || []).length;
              const pct = Math.round((m / s.a.length) * 100);
              return (
                <Link key={s.i} href={`/quran/${s.i}`} className="card p-4 flex items-center gap-3 hover:-translate-y-0.5 hover:shadow-lg transition">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-900 text-amber-200 font-black rotate-45">
                    <span className="-rotate-45">{toAr(s.i)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="quran text-2xl leading-tight">{s.n}</div>
                    <div className="text-xs muted">
                      {s.t === "م" ? "مكية" : "مدنية"} · {toAr(s.a.length)} آية · جزء {toAr(juzOfG(q, q.offsets[s.i - 1]))}
                    </div>
                    {m > 0 && (
                      <div className="mt-1.5 h-1.5 rounded-full bg-[var(--soft)] overflow-hidden">
                        <div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                  {pct === 100 && <span title="محفوظة">🏅</span>}
                </Link>
              );
            })}
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <input className="input" placeholder="اكتب كلمات من الآية (٣ أحرف على الأقل)..." value={ayahQ} onChange={(e) => setAyahQ(e.target.value)} />
          {ayahQ.length >= 3 && <div className="text-sm muted">{results.length >= 40 ? "أول ٤٠ نتيجة" : `${toAr(results.length)} نتيجة`}</div>}
          <div className="space-y-2">
            {results.map((g) => {
              const f = q.flat[g];
              return (
                <Link key={g} href={`/quran/${f.s}#a${f.a}`} className="card block p-4 hover:shadow-lg">
                  <div className="quran text-2xl">{q.surahs[f.s - 1].a[f.a - 1]}</div>
                  <div className="text-xs muted mt-1">
                    سورة {q.surahs[f.s - 1].n} — آية {toAr(f.a)}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
