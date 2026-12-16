"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import type { HDto } from "@/components/HadithCard";
import { Loading } from "@/components/ui";
import { WordFade, WordOrder } from "@/components/WordTools";
import { diffWords } from "@/lib/diff";
import { matn, toAr, today } from "@/lib/arabic";
import { TOPIC_MAP } from "@/lib/hadith-topics";

const MODES = [
  { id: "read", name: "١. اقرأ وافهم", icon: "👁️" },
  { id: "fade", name: "٢. الإخفاء التدريجي", icon: "🌫️" },
  { id: "order", name: "٣. رتّب الكلمات", icon: "🔀" },
  { id: "type", name: "٤. اكتب من الذاكرة", icon: "✍️" },
] as const;

function Inner() {
  const sp = useSearchParams();
  const id = sp.get("id") || "";
  const { state, update, award } = useApp();
  const [h, setH] = useState<HDto | null>(null);
  const [related, setRelated] = useState<HDto[]>([]);
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("read");
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState(false);
  const [err, setErr] = useState(false);

  useEffect(() => {
    if (!id) return;
    setH(null);
    setMode("read");
    setTyped("");
    setChecked(false);
    fetch(`/api/hadith?id=${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setH(d.item);
        setRelated(d.related || []);
      })
      .catch(() => setErr(true));
  }, [id]);

  if (err) return <div className="card p-8 text-center">لم يتم العثور على الحديث. <Link className="underline" href="/hadith">رجوع</Link></div>;
  if (!h) return <Loading text="جارٍ تحميل الحديث..." />;

  const m = h.col === "curated" ? h.text : matn(h.text);
  const lvl = state.hadith[id]?.lvl ?? 0;

  function reach(level: number, msg: string) {
    if (lvl >= level) return;
    update((s) => ({ ...s, hadith: { ...s.hadith, [id]: { lvl: level, last: today() } } }));
    award(level === 4 ? 25 : 10, msg);
  }

  const d = checked ? diffWords(m, typed) : null;

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <Link href="/hadith" className="text-sm muted hover:underline">← كل الأحاديث</Link>
      <div className="hero-bg rounded-2xl p-5 text-white">
        <div className="text-sm text-amber-300 font-bold">🎓 تعلّم الحديث</div>
        <div className="flex flex-wrap gap-2 mt-2">
          {h.topics.slice(0, 3).map((t) => (
            <span key={t} className="chip !bg-white/15 !text-white !border-white/30">
              {TOPIC_MAP[t]?.icon} {TOPIC_MAP[t]?.name}
            </span>
          ))}
          <span className="chip !bg-white/15 !text-white !border-white/30">📚 {h.src}</span>
        </div>
        <div className="mt-3 flex items-center gap-2 text-sm">
          مستوى إتقانك:
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={`h-3 w-8 rounded-full ${lvl >= n ? "bg-amber-400" : "bg-white/25"}`} />
          ))}
          <span>{toAr(lvl)}/٤</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {MODES.map((x) => (
          <button key={x.id} className={`chip cursor-pointer !text-sm !py-1.5 ${mode === x.id ? "chip-active" : ""}`} onClick={() => setMode(x.id)}>
            {x.icon} {x.name}
          </button>
        ))}
      </div>

      {mode === "read" && (
        <div className="space-y-4">
          <div className="card p-6 hadith-text text-[28px] leading-[2.3]">{m}</div>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-gold"
              onClick={() => {
                const u = new SpeechSynthesisUtterance(m);
                u.lang = "ar-SA";
                u.rate = 0.8;
                speechSynthesis.cancel();
                speechSynthesis.speak(u);
              }}
            >
              🔊 اسمع الحديث
            </button>
            <button className="btn btn-ghost" onClick={() => speechSynthesis.cancel()}>⏹</button>
            <button className="btn btn-primary" onClick={() => { reach(1, "قرأتَ الحديث وفهمتَه"); setMode("fade"); }}>
              قرأتُه عدة مرات، التالي ←
            </button>
          </div>
          {h.col !== "curated" && m !== h.text && (
            <details className="text-sm muted">
              <summary className="cursor-pointer">النص الكامل بالسند</summary>
              <p className="hadith-text text-lg leading-loose mt-2">{h.text}</p>
            </details>
          )}
          <div className="soft p-3 text-sm">💡 اقرأ الحديث ٥ مرات بصوت مسموع، وتأمّل معناه وموقفه في حياتك، ثم انتقل للتمارين.</div>
        </div>
      )}

      {mode === "fade" && <WordFade text={m} onMastered={() => { reach(2, "أتقنتَ الإخفاء"); setMode("order"); }} />}
      {mode === "order" && <WordOrder text={m} onDone={() => { reach(3, "أتقنتَ ترتيب الحديث"); setMode("type"); }} />}

      {mode === "type" && (
        <div className="space-y-3">
          <textarea dir="rtl" className="input hadith-text min-h-[160px]" style={{ fontSize: 22 }} placeholder="اكتب الحديث من حفظك..." value={typed} onChange={(e) => { setTyped(e.target.value); setChecked(false); }} />
          <div className="flex gap-2 flex-wrap">
            <button className="btn btn-primary" disabled={!typed.trim()} onClick={() => { setChecked(true); const acc = diffWords(m, typed).accuracy; if (acc >= 90) reach(4, "حفظتَ الحديث! 🎉"); }}>
              ✓ صحّح لي
            </button>
            <button className="btn btn-ghost" onClick={() => { setTyped(""); setChecked(false); }}>مسح</button>
          </div>
          {d && (
            <div className="card p-5 space-y-2 pop">
              <div className="hadith-text text-2xl leading-[2.3]">
                {d.toks.map((t, i) => (
                  <span key={i} className={t.status === "ok" ? "text-emerald-600" : "text-red-600 underline decoration-wavy"}>{t.w} </span>
                ))}
              </div>
              {d.extra.length > 0 && <div className="text-sm text-red-600">زائد/خاطئ: {d.extra.join("، ")}</div>}
              <div className={`chip ${d.accuracy >= 90 ? "!bg-emerald-600 !text-white" : ""}`}>الإتقان: {toAr(d.accuracy)}٪ {d.accuracy >= 90 ? "— ما شاء الله، حفظتَه!" : "— أعد المحاولة"}</div>
            </div>
          )}
        </div>
      )}

      {related.length > 0 && (
        <section className="space-y-2 pt-4">
          <h3 className="font-extrabold">أحاديث قريبة من الموضوع</h3>
          {related.map((r) => (
            <Link key={r.id} href={`/hadith/learn?id=${encodeURIComponent(r.id)}`} className="card block p-4 hover:shadow-lg">
              <div className="hadith-text text-lg line-clamp-2">{r.col === "curated" ? r.text : matn(r.text)}</div>
              <div className="text-xs muted mt-1">{r.src}</div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}

export default function LearnPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Inner />
    </Suspense>
  );
}
