"use client";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/ui";
import { FINDER_QUESTIONS, METHODS } from "@/lib/methods";

const PERSONAS = [
  { icon: "👦", t: "الطفل", d: "جلسات قصيرة (٥-١٠ دقائق)، الاستماع المتكرر، ثم ألعاب إكمال الكلمات وترتيبها. اجعل المكافأة فورية." },
  { icon: "🚗", t: "المشغول", d: "الاستماع المتكرر في الطريق + جلسة إخفاء تدريجي ١٠ دقائق قبل النوم. القليل الدائم خير من الكثير المنقطع." },
  { icon: "🎓", t: "الطالب", d: "الجلسة الذكية المتكاملة صباحاً بعد الفجر، ومراجعة الكتابة من الذاكرة مساءً." },
  { icon: "👴", t: "كبير السن", d: "التكرار المتدرّج بالقارئ الواضح (الحصري المعلّم) وسرعة ٠٫٨×، آية آية دون استعجال." },
  { icon: "📚", t: "الحافظ", d: "التسميع الصوتي والكتابة من الذاكرة، ثم أداة كشف المتشابهات لتحصين مواضع الخلط." },
  { icon: "🌙", t: "قبل النوم", d: "وضع النوم في الاستماع المتكرر مع مؤقّت — يثبّت الحفظ أثناء النوم بإذن الله." },
];

export default function HifzHub() {
  const [step, setStep] = useState(0);
  const [score, setScore] = useState<Record<string, number>>({});
  const done = step >= FINDER_QUESTIONS.length;
  const top = Object.entries(score)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => METHODS.find((m) => m.id === id)!)
    .filter(Boolean);

  return (
    <div className="space-y-10">
      <PageHeader icon="🧭" title="طرق الحفظ التفاعلية" sub="لا نشرح لك الطرق فقط — الموقع نفسه ينفّذها معك: صوت، إخفاء، ألعاب، كتابة، وتسميع. اختر ما يناسبك أو دع الموقع يرشّح لك." />

      <section className="card p-6 border-amber-400/60">
        <h2 className="text-xl font-black mb-1">🎯 اعثر على طريقتك المثالية</h2>
        <p className="muted text-sm mb-4">٥ أسئلة سريعة ونرشّح لك أنسب الطرق لشخصيتك وظروفك</p>
        {!done ? (
          <div key={step} className="pop">
            <div className="text-sm muted mb-1">
              السؤال {step + 1} من {FINDER_QUESTIONS.length}
            </div>
            <div className="text-lg font-extrabold mb-3">{FINDER_QUESTIONS[step].q}</div>
            <div className="grid sm:grid-cols-2 gap-2">
              {FINDER_QUESTIONS[step].options.map((o) => (
                <button
                  key={o.t}
                  className="btn btn-ghost !justify-start !py-3 text-right"
                  onClick={() => {
                    setScore((s) => {
                      const n = { ...s };
                      Object.entries(o.w).forEach(([k, v]) => (n[k] = (n[k] || 0) + v));
                      return n;
                    });
                    setStep(step + 1);
                  }}
                >
                  {o.t}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="pop space-y-3">
            <div className="font-extrabold">🌟 الطرق المرشّحة لك:</div>
            <div className="grid md:grid-cols-3 gap-3">
              {top.map((m, i) => (
                <Link key={m.id} href={`/hifz/${m.id}`} className={`rounded-2xl p-4 text-white bg-gradient-to-br ${m.color} shadow hover:scale-[1.02] transition`}>
                  <div className="text-xs opacity-80">{i === 0 ? "الأنسب لك" : `الخيار ${i + 1}`}</div>
                  <div className="text-lg font-black">
                    {m.icon} {m.name}
                  </div>
                  <div className="text-xs opacity-90 mt-1">{m.best}</div>
                </Link>
              ))}
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => { setStep(0); setScore({}); }}>
              إعادة الاختبار
            </button>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-2xl font-black mb-4">🛠️ جميع الطرق ({METHODS.length})</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {METHODS.map((m) => (
            <Link key={m.id} href={`/hifz/${m.id}`} className="card overflow-hidden group hover:-translate-y-1 hover:shadow-xl transition">
              <div className={`bg-gradient-to-br ${m.color} p-4 text-white`}>
                <div className="flex justify-between items-start">
                  <div className="text-3xl">{m.icon}</div>
                  <span className="chip !bg-white/20 !text-white !border-white/30">{m.level}</span>
                </div>
                <div className="text-lg font-black mt-2">{m.name}</div>
                <div className="text-xs opacity-90">{m.tag}</div>
              </div>
              <div className="p-4 space-y-2 text-sm">
                <p>{m.desc}</p>
                <div className="muted text-xs">👤 الأنسب: {m.best}</div>
                <div className="muted text-xs">⏱️ {m.time}</div>
                <div className="btn btn-primary btn-sm w-full group-hover:brightness-110">ابدأ الآن ←</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-black mb-4">👥 ما يناسب كل شخص</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PERSONAS.map((p) => (
            <div key={p.t} className="soft p-4">
              <div className="font-extrabold">
                {p.icon} {p.t}
              </div>
              <p className="text-sm mt-1">{p.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-xl font-black mb-2">📌 قواعد ذهبية للحفظ</h2>
        <ul className="grid md:grid-cols-2 gap-2 text-sm list-disc mr-5">
          <li>اعتمد مصحفاً واحداً حتى ترتسم صورة الصفحة في ذهنك.</li>
          <li>احفظ بعد الفجر؛ فالذهن صافٍ والبركة في البكور.</li>
          <li>مقدار ثابت يومي صغير أفضل من كثير متقطّع: «أحبّ الأعمال إلى الله أدومها وإن قلّ».</li>
          <li>قاعدة ١ : ٣ — لكل يوم حفظ جديد خصّص ثلاثة أضعافه للمراجعة.</li>
          <li>افهم المعنى قبل الحفظ (التفسير الميسّر متاح في المصحف).</li>
          <li>انتبه للمتشابهات بأداة الكشف عنها، وسمّع لرفيق حفظ.</li>
        </ul>
      </section>
    </div>
  );
}
