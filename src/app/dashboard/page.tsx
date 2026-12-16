"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { LoginHint, Loading, PageHeader } from "@/components/ui";
import { addDays, toAr, today } from "@/lib/arabic";
import { BADGES, computeStreak, levelOf, memorizedCount, titleOf } from "@/lib/state";
import { juzOfG } from "@/lib/quran";

const AVATARS = ["🌙", "⭐", "🕌", "📖", "🌿", "🕋", "🌹", "🦋", "🌴", "☀️", "💎", "🦅"];

export default function Dashboard() {
  const { quran: q, state, user, openAuth, notify } = useApp();
  const [name, setName] = useState("");

  const juzStats = useMemo(() => {
    if (!q) return [];
    const arr = Array.from({ length: 30 }, () => ({ mem: 0, total: 0 }));
    for (let g = 0; g < q.total; g++) arr[juzOfG(q, g) - 1].total++;
    for (const [s, ays] of Object.entries(state.mem)) {
      for (const a of ays) arr[juzOfG(q, q.offsets[Number(s) - 1] + a - 1) - 1].mem++;
    }
    return arr;
  }, [q, state.mem]);

  if (!q) return <Loading />;
  const mem = memorizedCount(state);
  const lv = levelOf(state.xp);
  const streak = computeStreak(state.act);
  const t = today();
  const days = Array.from({ length: 70 }, (_, i) => addDays(t, -69 + i));
  const hadithLearned = Object.values(state.hadith).filter((h) => h.lvl >= 3).length;
  const dueSrs = Object.values(state.srs).filter((v) => v.due <= t).length;
  const completeSurahs = Object.entries(state.mem).filter(([s, a]) => a.length === q.surahs[Number(s) - 1].a.length).length;
  const planIdx = state.plan ? Math.max(0, Math.min(state.plan.days - 1, Math.round((Date.parse(t) - Date.parse(state.plan.start)) / 86400000))) : -1;

  const partial = Object.entries(state.mem).find(([s, a]) => a.length < q.surahs[Number(s) - 1].a.length);
  const next = partial ? Number(partial[0]) : Array.from({ length: 37 }, (_, i) => 114 - i).find((s) => !state.mem[s]) || 1;

  async function saveProfile(avatar?: string) {
    const r = await fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName: name || user?.displayName, avatar }) });
    notify(r.ok ? "تم حفظ الملف الشخصي — أعد تحميل الصفحة لرؤية التغيير" : "تعذّر الحفظ");
  }

  return (
    <div className="space-y-6">
      <PageHeader icon="📊" title="لوحتي" sub="تقدّمك في الحفظ والمراجعة والأحاديث في مكان واحد." />
      <LoginHint text="أنت تتصفح كزائر — تقدّمك محفوظ في هذا المتصفح فقط. أنشئ حساباً لحفظه على جميع أجهزتك والمشاركة في لوحة الشرف ورفيق الحفظ." />

      <div className="hero-bg rounded-3xl p-6 text-white grid md:grid-cols-[auto_1fr_auto] gap-5 items-center">
        <div className="text-6xl">{user?.avatar || "🌙"}</div>
        <div className="space-y-2">
          <div className="text-2xl font-black">{user?.displayName || "زائر كريم"}</div>
          <div className="text-amber-300 font-bold">المستوى {toAr(lv.lvl)} — {titleOf(lv.lvl)}</div>
          <div className="h-3 rounded-full bg-white/20 overflow-hidden max-w-md">
            <div className="h-full bg-gradient-to-l from-amber-300 to-amber-500" style={{ width: `${lv.pct}%` }} />
          </div>
          <div className="text-xs opacity-80">{toAr(state.xp)} نقطة · المستوى التالي عند {toAr(lv.next)}</div>
        </div>
        <div className="flex gap-3 text-center">
          <div className="rounded-2xl bg-white/10 px-4 py-3"><div className="text-3xl font-black">🔥 {toAr(streak)}</div><div className="text-xs">يوم متواصل</div></div>
          <div className="rounded-2xl bg-white/10 px-4 py-3"><div className="text-3xl font-black">{toAr(mem)}</div><div className="text-xs">آية محفوظة</div></div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { i: "📗", v: `${toAr(((mem / 6236) * 100).toFixed(1))}٪`, l: "من المصحف" },
          { i: "🏅", v: toAr(completeSurahs), l: "سورة كاملة" },
          { i: "📜", v: toAr(hadithLearned), l: "حديثاً متقناً" },
          { i: "🎯", v: toAr(state.stats.quizzes), l: "مسابقة" },
          { i: "🔁", v: toAr(state.stats.reviews), l: "مراجعة" },
          { i: "🧭", v: toAr(state.stats.sessions), l: "جلسة حفظ" },
          { i: "🧪", v: toAr(state.stats.methods.length), l: "طرق مجرَّبة" },
          { i: "🏆", v: toAr(state.badges.length), l: "وساماً" },
        ].map((s) => (
          <div key={s.l} className="card p-4 text-center">
            <div className="text-2xl">{s.i}</div>
            <div className="text-2xl font-black">{s.v}</div>
            <div className="text-xs muted">{s.l}</div>
          </div>
        ))}
      </div>

      <section className="card p-5 space-y-3">
        <h2 className="font-extrabold text-lg">🧭 خطوتك التالية</h2>
        <div className="grid md:grid-cols-3 gap-3">
          <Link href="/revision" className="soft p-4 hover:shadow-md">
            <div className="font-bold">🔁 المراجعة</div>
            <div className="text-sm muted mt-1">
              {dueSrs ? `لديك ${toAr(dueSrs)} وحدات مستحقة اليوم` : state.plan ? `ورد اليوم: اليوم ${toAr(planIdx + 1)} من خطتك` : "ابدأ خطة مراجعة"}
            </div>
          </Link>
          <Link href={`/hifz/smart?surah=${next}`} className="soft p-4 hover:shadow-md">
            <div className="font-bold">🧠 حفظ جديد</div>
            <div className="text-sm muted mt-1">تابع سورة {q.surahs[next - 1].n} بالجلسة الذكية</div>
          </Link>
          <Link href="/compete" className="soft p-4 hover:shadow-md">
            <div className="font-bold">🏆 تحدّي اليوم</div>
            <div className="text-sm muted mt-1">اختبر حفظك وتصدّر لوحة الشرف</div>
          </Link>
        </div>
      </section>

      <section className="card p-5">
        <h2 className="font-extrabold text-lg mb-3">📚 تقدّمك في الأجزاء</h2>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {juzStats.map((j, i) => {
            const p = j.mem / j.total;
            return (
              <Link key={i} href={`/revision`} className="rounded-xl border border-[var(--border)] p-2 text-center relative overflow-hidden" title={`${j.mem}/${j.total}`}>
                <div className="absolute inset-x-0 bottom-0 bg-emerald-500/40" style={{ height: `${p * 100}%` }} />
                <div className="relative font-black">{toAr(i + 1)}</div>
                <div className="relative text-[10px] muted">{toAr(Math.round(p * 100))}٪</div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="font-extrabold text-lg mb-3">🗓️ نشاطك (آخر ١٠ أسابيع)</h2>
        <div className="grid grid-flow-col grid-rows-7 gap-1 w-fit" dir="ltr">
          {days.map((d) => {
            const v = state.act[d] || 0;
            const c = v === 0 ? "bg-[var(--soft)]" : v < 30 ? "bg-emerald-300" : v < 80 ? "bg-emerald-500" : "bg-emerald-700";
            return <div key={d} title={`${d}: ${v}`} className={`h-4 w-4 rounded-[4px] border border-[var(--border)] ${c}`} />;
          })}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="font-extrabold text-lg mb-3">🏆 الأوسمة</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {BADGES.map((b) => {
            const on = state.badges.includes(b.id);
            return (
              <div key={b.id} title={b.desc} className={`soft p-3 text-center ${on ? "" : "opacity-40 grayscale"}`}>
                <div className="text-3xl">{b.icon}</div>
                <div className="text-xs font-bold mt-1">{b.name}</div>
                <div className="text-[10px] muted">{b.desc}</div>
              </div>
            );
          })}
        </div>
      </section>

      {user && (
        <section className="card p-5 space-y-3">
          <h2 className="font-extrabold text-lg">👤 الملف الشخصي</h2>
          <div className="flex flex-wrap gap-2">
            {AVATARS.map((a) => (
              <button key={a} className={`text-2xl rounded-xl p-2 border ${user.avatar === a ? "border-emerald-600 bg-[var(--soft)]" : "border-[var(--border)]"}`} onClick={() => saveProfile(a)}>
                {a}
              </button>
            ))}
          </div>
          <div className="flex gap-2 max-w-md">
            <input className="input" placeholder={user.displayName} value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn btn-primary" onClick={() => saveProfile()}>تغيير الاسم</button>
          </div>
        </section>
      )}
      {!user && (
        <button className="btn btn-primary" onClick={() => openAuth("register")}>
          أنشئ حساباً لحفظ تقدّمك
        </button>
      )}
    </div>
  );
}
