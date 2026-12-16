"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import HadithCard, { type HDto } from "@/components/HadithCard";
import { PageHeader } from "@/components/ui";
import { COLLECTIONS, TOPICS, TOPIC_MAP } from "@/lib/hadith-topics";
import { toAr } from "@/lib/arabic";

type Meta = { topicCounts: Record<string, number>; colCounts: Record<string, number>; total: number };

export default function HadithPage() {
  const { state } = useApp();
  const [tab, setTab] = useState<"explore" | "mine">("explore");
  const [meta, setMeta] = useState<Meta | null>(null);
  const [daily, setDaily] = useState<HDto | null>(null);
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [topic, setTopic] = useState("");
  const [col, setCol] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<HDto[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [mine, setMine] = useState<HDto[]>([]);
  const reqId = useRef(0);

  useEffect(() => {
    fetch("/api/hadith?meta=1").then((r) => r.json()).then(setMeta).catch(() => {});
    fetch("/api/hadith?daily=1").then((r) => r.json()).then((d) => setDaily(d.item)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDq(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  const browsing = !topic && !dq && !col;

  useEffect(() => {
    if (browsing) {
      setItems([]);
      setTotal(0);
      return;
    }
    const id = ++reqId.current;
    setLoading(true);
    const params = new URLSearchParams({ q: dq, topic, col, sort, page: String(page) });
    fetch(`/api/hadith?${params}`)
      .then((r) => r.json())
      .then((d) => {
        if (id !== reqId.current) return;
        setItems((prev) => (page === 1 ? d.items : [...prev, ...d.items]));
        setTotal(d.total);
      })
      .finally(() => id === reqId.current && setLoading(false));
  }, [dq, topic, col, sort, page, browsing]);

  const mineKeys = Object.keys(state.hadith).join(",");
  useEffect(() => {
    if (tab !== "mine" || !mineKeys) return;
    fetch(`/api/hadith?ids=${encodeURIComponent(mineKeys)}`).then((r) => r.json()).then((d) => setMine(d.items || []));
  }, [tab, mineKeys]);

  const pickTopic = useCallback((t: string) => {
    setTopic(t);
    setPage(1);
    setTab("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        icon="📜"
        title="الأحاديث النبوية"
        sub={`فهرس يضم ${meta ? toAr(meta.total) : "آلاف"} حديث من الصحيحين والأربعين النووية والقدسية والموطأ، مصنّفة حسب الموقف والموضوع — ابحث عن «دخول البيت» أو «النوم» أو «السفر» وتعلّم الحديث بالإخفاء والترتيب والكتابة.`}
      />

      <div className="flex gap-2">
        <button className={`chip cursor-pointer !text-sm !py-1.5 ${tab === "explore" ? "chip-active" : ""}`} onClick={() => setTab("explore")}>
          🔎 استكشاف
        </button>
        <button className={`chip cursor-pointer !text-sm !py-1.5 ${tab === "mine" ? "chip-active" : ""}`} onClick={() => setTab("mine")}>
          ⭐ أحاديثي ({toAr(Object.keys(state.hadith).length)})
        </button>
      </div>

      {tab === "explore" && (
        <>
          {daily && browsing && (
            <div className="hero-bg rounded-2xl p-5 text-white">
              <div className="text-sm text-amber-300 font-bold mb-1">✨ حديث اليوم</div>
              <div className="hadith-text text-2xl leading-[2.1]">{daily.text}</div>
              <div className="text-sm opacity-80 mt-1">{daily.src}</div>
            </div>
          )}

          <div className="card p-4 space-y-3">
            <input
              className="input !text-lg"
              placeholder="ابحث: دخول البيت، النوم، السفر، الأكل، الصدقة، «إنما الأعمال»..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
            <div className="flex flex-wrap gap-2 text-sm">
              <select className="input !w-auto" value={col} onChange={(e) => { setCol(e.target.value); setPage(1); }}>
                <option value="">كل الكتب</option>
                {Object.entries(COLLECTIONS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v} {meta ? `(${toAr(meta.colCounts[k] || 0)})` : ""}
                  </option>
                ))}
              </select>
              <select className="input !w-auto" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
                <option value="">الترتيب: الأنسب للحفظ</option>
                <option value="short">الأقصر أولاً</option>
              </select>
              {!browsing && (
                <button className="btn btn-ghost btn-sm" onClick={() => { setQ(""); setTopic(""); setCol(""); setPage(1); }}>
                  ✕ مسح الفلاتر
                </button>
              )}
            </div>
          </div>

          {browsing ? (
            <section>
              <h2 className="text-xl font-black mb-3">🗂️ تصفّح حسب الموضوع / الموقف</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {TOPICS.map((t) => (
                  <button key={t.id} onClick={() => pickTopic(t.id)} className="card p-4 text-right hover:-translate-y-1 hover:shadow-lg transition">
                    <div className="text-3xl">{t.icon}</div>
                    <div className="font-extrabold mt-1">{t.name}</div>
                    <div className="text-xs muted mt-0.5 line-clamp-2">{t.desc}</div>
                    {meta && <div className="chip mt-2">{toAr(meta.topicCounts[t.id] || 0)} حديث</div>}
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {topic && (
                  <span className="chip chip-active !text-sm">
                    {TOPIC_MAP[topic]?.icon} {TOPIC_MAP[topic]?.name}
                    <button onClick={() => { setTopic(""); setPage(1); }} className="mr-1">✕</button>
                  </span>
                )}
                <span className="text-sm muted">{loading && page === 1 ? "جارٍ البحث..." : `${toAr(total)} نتيجة`}</span>
              </div>
              {items.map((h) => (
                <HadithCard key={h.id} h={h} onTopic={pickTopic} />
              ))}
              {!loading && items.length === 0 && <div className="card p-8 text-center muted">لا توجد نتائج. جرّب كلمات أخرى أو موضوعاً مختلفاً.</div>}
              {items.length < total && (
                <button className="btn btn-primary w-full" disabled={loading} onClick={() => setPage(page + 1)}>
                  {loading ? "..." : `عرض المزيد (${toAr(total - items.length)} متبقٍ)`}
                </button>
              )}
            </section>
          )}
        </>
      )}

      {tab === "mine" && (
        <section className="space-y-3">
          {Object.keys(state.hadith).length === 0 && <div className="card p-8 text-center muted">لم تبدأ تعلّم أي حديث بعد. اختر حديثاً من الاستكشاف واضغط «تعلّم هذا الحديث».</div>}
          {mine.map((h) => (
            <HadithCard key={h.id} h={h} onTopic={pickTopic} />
          ))}
        </section>
      )}
    </div>
  );
}
