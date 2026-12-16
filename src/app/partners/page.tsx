"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { PageHeader } from "@/components/ui";
import { toAr } from "@/lib/arabic";

type Member = { id: number; displayName: string; avatar: string; xp: number; streak: number; memorizedCount: number; partnershipId: number };
type Room = { id: number; code: string; name: string; members: Member[] };
type Post = { id: number; title: string; details: string; level: string; goal: string; timePref: string; displayName: string; avatar: string; mine: boolean };

async function api(body: object) {
  const r = await fetch("/api/partners", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: r.ok, data: await r.json() };
}

const IDEAS = [
  { i: "🗣️", t: "التسميع المتبادل", d: "أرسل لرفيقك مقطعاً ليسمّعه عليك ويصحّح أخطاءك مباشرة داخل غرفتكما." },
  { i: "🎯", t: "هدف مشترك", d: "حدّدا سورة ومدى آيات وموعداً، وشاهدا تقدّم كل منكما على شريط الهدف." },
  { i: "🔥", t: "سلسلة الالتزام", d: "تسجيل الإنجاز اليومي يرى فيه رفيقك التزامك، فيشدّ كل منكما الآخر." },
  { i: "💬", t: "محادثة وتشجيع", d: "دردشة داخل الغرفة للتذكير والدعاء والتشجيع." },
];

export default function Partners() {
  const { user, openAuth, notify } = useApp();
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [board, setBoard] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [form, setForm] = useState({ title: "", details: "", level: "مبتدئ", goal: "", timePref: "" });

  const load = useCallback(() => {
    fetch("/api/partners")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setRooms(d.rooms);
          setBoard(d.board);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user) load();
    else setLoading(false);
  }, [user, load]);

  async function act(body: object, redirect = true) {
    const { ok, data } = await api(body);
    if (!ok) return notify(data.error || "حدث خطأ");
    if (redirect && data.id) router.push(`/partners/${data.id}`);
    else load();
  }

  return (
    <div className="space-y-8">
      <PageHeader icon="🤝" title="رفيق الحفظ" sub="الحفظ مع رفيق أثبت وأمتع: غرفة خاصة بكما فيها تسميع متبادل، هدف مشترك، محادثة، ومتابعة للتقدّم. أنشئ غرفة وادعُ صديقك بالكود، أو ابحث عن رفيق من لوحة الرفقاء." />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {IDEAS.map((x) => (
          <div key={x.t} className="soft p-4">
            <div className="text-2xl">{x.i}</div>
            <div className="font-extrabold">{x.t}</div>
            <p className="text-sm mt-1">{x.d}</p>
          </div>
        ))}
      </div>

      {!user ? (
        <div className="card p-8 text-center space-y-3">
          <div className="text-5xl">🔐</div>
          <div className="text-xl font-black">سجّل الدخول لتبدأ الحفظ مع رفيق</div>
          <button className="btn btn-primary" onClick={() => openAuth("register")}>
            إنشاء حساب / دخول
          </button>
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="card p-5 space-y-3">
              <h3 className="font-extrabold text-lg">➕ أنشئ غرفة حفظ جديدة</h3>
              <input className="input" placeholder="اسم الغرفة (مثال: رفقاء جزء عمّ)" value={name} onChange={(e) => setName(e.target.value)} />
              <button className="btn btn-primary" onClick={() => act({ action: "create", name })}>
                إنشاء الغرفة
              </button>
              <p className="text-xs muted">ستحصل على كود دعوة تشاركه مع رفيقك (حتى ٦ أعضاء).</p>
            </div>
            <div className="card p-5 space-y-3">
              <h3 className="font-extrabold text-lg">🔑 انضم بكود دعوة</h3>
              <input className="input text-center tracking-[0.4em] font-black uppercase" dir="ltr" maxLength={6} placeholder="ABC123" value={code} onChange={(e) => setCode(e.target.value)} />
              <button className="btn btn-gold" onClick={() => act({ action: "join", code })}>
                انضمام
              </button>
            </div>
          </div>

          <section>
            <h2 className="text-xl font-black mb-3">👥 غرفي ({toAr(rooms.length)})</h2>
            {loading ? <div className="muted">جارٍ التحميل...</div> : rooms.length === 0 ? (
              <div className="card p-6 text-center muted">لا توجد غرف بعد. أنشئ واحدة أو انضم لإعلان من لوحة الرفقاء.</div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {rooms.map((r) => (
                  <Link key={r.id} href={`/partners/${r.id}`} className="card p-4 hover:shadow-lg hover:-translate-y-0.5 transition block">
                    <div className="flex justify-between items-start">
                      <div className="font-extrabold text-lg">{r.name}</div>
                      <span className="chip" dir="ltr">{r.code}</span>
                    </div>
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {r.members.map((m) => (
                        <span key={m.id} className="chip">
                          {m.avatar} {m.displayName}
                        </span>
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black">📌 لوحة الرفقاء — ابحث عن شريك حفظ</h2>
            <div className="card p-5 grid md:grid-cols-2 gap-3">
              <input className="input md:col-span-2" placeholder="عنوان إعلانك (مثال: أبحث عن رفيق لحفظ سورة الكهف)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <select className="input" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                {["مبتدئ", "متوسط", "متقدم", "خاتم للقرآن"].map((l) => <option key={l}>{l}</option>)}
              </select>
              <input className="input" placeholder="هدفك (مثال: جزء عمّ، المراجعة...)" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} />
              <input className="input" placeholder="الوقت المناسب (مثال: بعد الفجر)" value={form.timePref} onChange={(e) => setForm({ ...form, timePref: e.target.value })} />
              <input className="input" placeholder="تفاصيل إضافية (اختياري)" value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
              <button className="btn btn-primary md:col-span-2" onClick={async () => {
                const { ok, data } = await api({ action: "post", ...form });
                if (!ok) return notify(data.error || "خطأ");
                setForm({ title: "", details: "", level: "مبتدئ", goal: "", timePref: "" });
                notify("تم نشر إعلانك ✅");
                load();
              }}>
                نشر الإعلان
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {board.map((p) => (
                <div key={p.id} className="card p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{p.avatar}</span>
                    <div className="flex-1">
                      <div className="font-extrabold">{p.title}</div>
                      <div className="text-xs muted">{p.displayName}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="chip">📶 {p.level}</span>
                    {p.goal && <span className="chip">🎯 {p.goal}</span>}
                    {p.timePref && <span className="chip">🕐 {p.timePref}</span>}
                  </div>
                  {p.details && <p className="text-sm">{p.details}</p>}
                  {p.mine ? (
                    <button className="btn btn-ghost btn-sm" onClick={() => act({ action: "unpost", id: p.id }, false)}>
                      حذف إعلاني
                    </button>
                  ) : (
                    <button className="btn btn-primary btn-sm" onClick={() => act({ action: "connect", id: p.id })}>
                      🤝 لنحفظ معاً
                    </button>
                  )}
                </div>
              ))}
              {board.length === 0 && <div className="card p-6 text-center muted sm:col-span-2">لا توجد إعلانات بعد — كن أول من ينشر!</div>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
