"use client";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { METHODS } from "@/lib/methods";
import { toAr } from "@/lib/arabic";
import { usePlayer } from "@/lib/audio";
import { computeStreak, memorizedCount } from "@/lib/state";

const FEATURES = [
  { href: "/hifz", icon: "🧭", t: "٩ طرق حفظ تفاعلية", d: "الموقع ينفّذ الطرق بنفسه: تكرار صوتي، ربط تراكمي، إخفاء تدريجي، ترتيب كلمات، كتابة وتسميع صوتي، وجلسة ذكية تجمعها كلها.", c: "from-emerald-600 to-teal-800" },
  { href: "/revision", icon: "🔁", t: "مراجعة الخاتمين", d: "ختمة أسبوعية، كل ١٠ أيام، شهرية، منازل الصحابة، القريب والبعيد، ومراجعة متباعدة بنظام الصناديق مع جدول يومي يتابعه الموقع.", c: "from-amber-500 to-orange-700" },
  { href: "/partners", icon: "🤝", t: "احفظ مع رفيق", d: "غرف حفظ خاصة: تسميع متبادل وتصحيح، هدف مشترك، متابعة تقدّم كل عضو، ومحادثة. أو ابحث عن رفيق من لوحة الرفقاء.", c: "from-sky-600 to-indigo-800" },
  { href: "/compete", icon: "🏆", t: "مسابقات السور", d: "أسئلة متنوعة على أي سورة أو جزء: الآية التالية، إكمال الآية، الكلمة الناقصة، موضع الآية. تحدٍّ يومي ولوحة شرف.", c: "from-rose-600 to-red-800" },
  { href: "/hadith", icon: "📜", t: "الأحاديث حسب الموقف", d: "أكثر من ١٦ ألف حديث مصنّفة: دخول البيت، النوم، السفر، الطعام... وتعلّم كل حديث بالإخفاء والترتيب والكتابة.", c: "from-violet-600 to-purple-900" },
  { href: "/tools", icon: "🔍", t: "كاشف المتشابهات", d: "يحلّل الموقع المصحف ويكشف لك الآيات المتشابهة في سورتك، أكبر أسباب الخلط عند الحفّاظ، مع حاسبات الخطط.", c: "from-lime-600 to-green-800" },
];

function DailyAyah() {
  const { quran: q, state } = useApp();
  const { play, stop, playing } = usePlayer(state.settings.reciter, 1);
  if (!q) return <div className="h-32" />;
  const day = Math.floor(Date.now() / 86400000);
  const g = (day * 7919) % q.total;
  const f = q.flat[g];
  const text = q.surahs[f.s - 1].a[f.a - 1];
  return (
    <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/20 p-5 max-w-3xl mx-auto text-center">
      <div className="text-xs text-amber-300 font-bold mb-1">✨ آية اليوم</div>
      <div className="quran text-3xl md:text-4xl leading-[2.1]">﴿ {text} ﴾</div>
      <div className="text-sm opacity-80 mt-1">
        سورة {q.surahs[f.s - 1].n} — الآية {toAr(f.a)}
      </div>
      <div className="mt-2 flex gap-2 justify-center">
        <button className="btn btn-gold btn-sm" onClick={() => (playing ? stop() : play([{ s: f.s, a: f.a }]))}>
          {playing ? "⏹ إيقاف" : "🔊 استمع"}
        </button>
        <Link href={`/hifz/repeat?surah=${f.s}`} className="btn btn-sm !bg-white/15 !text-white border !border-white/30">
          احفظ السورة
        </Link>
      </div>
    </div>
  );
}

export default function Home() {
  const { state, user, openAuth } = useApp();
  const mem = memorizedCount(state);
  const streak = computeStreak(state.act);
  return (
    <div className="space-y-12 -mt-2">
      <section className="hero-bg rounded-[2rem] px-5 py-10 md:py-14 text-white text-center space-y-6 shadow-2xl overflow-hidden relative">
        <div className="absolute inset-0 opacity-[0.07] pointer-events-none text-[18rem] leading-none font-black flex items-center justify-center quran select-none">ﷲ</div>
        <div className="relative space-y-4">
          <div className="inline-block chip !bg-white/15 !text-amber-200 !border-white/25">🌙 منصّة حفظ القرآن الأولى — مجانية بالكامل</div>
          <h1 className="text-4xl md:text-6xl font-black leading-tight">
            احفظ كتاب الله <span className="text-amber-300">بالطريقة التي تناسبك</span>
          </h1>
          <p className="max-w-2xl mx-auto text-lg opacity-90">
            كل طرق الحفظ والمراجعة في مكان واحد — والموقع نفسه يطبّقها معك. حفظ مع رفيق، مسابقات في السور، وتعلّم الأحاديث النبوية حسب المواقف.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/hifz" className="btn btn-gold !px-7 !py-3 !text-lg">🧭 ابدأ الحفظ الآن</Link>
            <Link href="/revision" className="btn !px-7 !py-3 !text-lg !bg-white/15 !text-white border !border-white/30">🔁 أنا خاتم — أريد المراجعة</Link>
          </div>
          {(mem > 0 || streak > 0 || user) && (
            <div className="flex justify-center gap-3 text-sm">
              <span className="chip !bg-white/15 !text-white !border-white/25">📗 {toAr(mem)} آية محفوظة</span>
              <span className="chip !bg-white/15 !text-white !border-white/25">🔥 {toAr(streak)} يوم متواصل</span>
              <Link href="/dashboard" className="chip !bg-amber-400 !text-emerald-950 !border-amber-300">لوحتي ←</Link>
            </div>
          )}
        </div>
        <DailyAyah />
      </section>

      <section>
        <h2 className="text-3xl font-black text-center mb-2 title-grad">كل ما تحتاجه لتحفظ وتثبّت</h2>
        <p className="text-center muted mb-6">ست ركائز متكاملة، صُمّمت لتناسب المبتدئ والحافظ والخاتم والطفل والمشغول</p>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f) => (
            <Link key={f.href} href={f.href} className="card overflow-hidden group hover:-translate-y-1.5 hover:shadow-2xl transition-all">
              <div className={`h-2 bg-gradient-to-l ${f.c}`} />
              <div className="p-5 space-y-2">
                <div className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br ${f.c} text-3xl shadow-lg`}>{f.icon}</div>
                <h3 className="text-xl font-extrabold">{f.t}</h3>
                <p className="text-sm muted leading-7">{f.d}</p>
                <div className="text-emerald-700 dark:text-emerald-300 font-bold text-sm group-hover:translate-x-[-4px] transition">افتح ←</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-3xl font-black text-center mb-6 title-grad">طرق الحفظ في الموقع</h2>
        <div className="flex flex-wrap justify-center gap-2.5">
          {METHODS.map((m) => (
            <Link key={m.id} href={`/hifz/${m.id}`} className={`rounded-2xl px-4 py-3 text-white font-bold bg-gradient-to-br ${m.color} shadow hover:scale-105 transition`}>
              {m.icon} {m.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        {[
          { n: "١", t: "اختر ما تحفظ", d: "سورة أو مدى آيات أو صفحات، واختر القارئ والسرعة." },
          { n: "٢", t: "نفّذ الطريقة", d: "الموقع يشغّل الصوت ويخفي الكلمات ويصحّح لك خطوة بخطوة." },
          { n: "٣", t: "ثبّت وتنافس", d: "راجع بخطة ذكية، اختبر نفسك، واحفظ مع رفيق وتصدّر لوحة الشرف." },
        ].map((s) => (
          <div key={s.n} className="card p-6 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white text-2xl font-black">{s.n}</div>
            <div className="font-extrabold text-lg mt-3">{s.t}</div>
            <p className="text-sm muted mt-1">{s.d}</p>
          </div>
        ))}
      </section>

      {!user && (
        <section className="card p-8 text-center space-y-3 border-amber-400/50">
          <div className="quran text-3xl text-emerald-800 dark:text-emerald-300">«خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ»</div>
          <p className="muted">أنشئ حساباً مجانياً لحفظ تقدّمك على كل أجهزتك، والحفظ مع رفيق، والمنافسة في لوحة الشرف.</p>
          <button className="btn btn-primary !px-8 !py-3" onClick={() => openAuth("register")}>
            ابدأ رحلتك مجاناً
          </button>
        </section>
      )}
    </div>
  );
}
