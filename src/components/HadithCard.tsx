"use client";
import Link from "next/link";
import { useState } from "react";
import { useApp } from "./AppProvider";
import { matn, toAr } from "@/lib/arabic";
import { TOPIC_MAP } from "@/lib/hadith-topics";

export type HDto = { id: string; col: string; colName: string; n: number; text: string; src: string; topics: string[] };

export default function HadithCard({ h, onTopic }: { h: HDto; onTopic?: (t: string) => void }) {
  const { state, notify } = useApp();
  const [full, setFull] = useState(false);
  const m = h.col === "curated" ? h.text : matn(h.text);
  const hasMore = m !== h.text;
  const lvl = state.hadith[h.id]?.lvl ?? 0;
  const words = m.split(/\s+/).length;
  const long = words > 70 && !full;

  return (
    <div className="card p-5 space-y-3">
      <div className="hadith-text text-[22px] leading-[2.2]">
        {long ? m.split(/\s+/).slice(0, 55).join(" ") + " ..." : m}
        {words > 70 && (
          <button className="btn-sm text-emerald-700 dark:text-emerald-300 underline mr-2 text-sm font-sans" onClick={() => setFull(!full)}>
            {full ? "عرض أقل" : "عرض الكل"}
          </button>
        )}
      </div>
      {hasMore && (
        <details className="text-sm muted">
          <summary className="cursor-pointer">عرض النص الكامل بالسند</summary>
          <p className="hadith-text text-lg leading-loose mt-2">{h.text}</p>
        </details>
      )}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="chip !bg-amber-100 dark:!bg-amber-900/30">📚 {h.src}</span>
        {h.topics.slice(0, 3).map((t) => (
          <button key={t} className="chip cursor-pointer" onClick={() => onTopic?.(t)}>
            {TOPIC_MAP[t]?.icon} {TOPIC_MAP[t]?.name}
          </button>
        ))}
        {lvl > 0 && <span className="chip !bg-emerald-600 !text-white">تعلّمتُ {toAr(lvl)}/٤</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/hadith/learn?id=${encodeURIComponent(h.id)}`} className="btn btn-primary btn-sm">
          🎓 تعلّم هذا الحديث
        </Link>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => {
            navigator.clipboard?.writeText(`${m}\n— ${h.src}`);
            notify("تم نسخ الحديث");
          }}
        >
          📋 نسخ
        </button>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => {
            const u = new SpeechSynthesisUtterance(m);
            u.lang = "ar-SA";
            u.rate = 0.85;
            speechSynthesis.cancel();
            speechSynthesis.speak(u);
          }}
        >
          🔊 استمع
        </button>
      </div>
    </div>
  );
}
