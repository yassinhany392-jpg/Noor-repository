"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Loading, RangePicker } from "@/components/ui";
import { ayahAt, rangeLabel } from "@/lib/quran";
import { toAr } from "@/lib/arabic";

type Member = { id: number; displayName: string; avatar: string; xp: number; streak: number; memorizedCount: number; activeToday: boolean; goalDone: number };
type Msg = { id: number; userId: number; kind: string; body: string; meta: Record<string, unknown>; createdAt: string };
type Goal = { s?: number; from?: number; to?: number; deadline?: string; note?: string };
type Room = { id: number; code: string; name: string; goal: Goal };

const GRADES: Record<string, { t: string; c: string }> = {
  excellent: { t: "✅ ممتاز — بلا أخطاء", c: "text-emerald-600" },
  mistakes: { t: "⚠️ فيه أخطاء تحتاج مراجعة", c: "text-amber-600" },
  redo: { t: "🔁 أعد الحفظ والتسميع", c: "text-red-600" },
};

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const { quran: q, user, openAuth, notify, award } = useApp();
  const [room, setRoom] = useState<Room | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [me, setMe] = useState(0);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [showReq, setShowReq] = useState(false);
  const [showGoal, setShowGoal] = useState(false);
  const [range, setRange] = useState<[number, number]>([0, 0]);
  const [goalRange, setGoalRange] = useState<[number, number]>([0, 0]);
  const [deadline, setDeadline] = useState("");
  const last = useRef(0);
  const bottom = useRef<HTMLDivElement>(null);

  const poll = useCallback(async () => {
    const r = await fetch(`/api/partners/${id}?after=${last.current}`);
    if (!r.ok) {
      setErr(r.status === 401 ? "سجّل الدخول للدخول إلى الغرفة" : "لا يمكنك الوصول لهذه الغرفة");
      return;
    }
    const d = await r.json();
    setRoom(d.room);
    setMembers(d.members);
    setMe(d.me);
    if (d.messages.length) {
      last.current = Math.max(last.current, d.messages[d.messages.length - 1].id);
      setMsgs((prev) => {
        const ids = new Set(prev.map((x) => x.id));
        const add = (d.messages as Msg[]).filter((x) => !ids.has(x.id));
        return add.length ? [...prev, ...add] : prev;
      });
    }
  }, [id]);

  useEffect(() => {
    if (!user) return;
    poll();
    const t = setInterval(poll, 4000);
    return () => clearInterval(t);
  }, [user, poll]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs.length]);

  const send = useCallback(
    async (kind: string, body: string, meta: object = {}) => {
      const r = await fetch(`/api/partners/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "send", kind, body, meta }) });
      if (r.ok) poll();
      else notify("تعذّر الإرسال");
    },
    [id, poll, notify],
  );

  if (!user)
    return (
      <div className="card p-8 text-center space-y-3">
        <div className="text-5xl">🔐</div>
        <div className="font-black text-xl">سجّل الدخول للدخول إلى غرفة الحفظ</div>
        <button className="btn btn-primary" onClick={() => openAuth("login")}>دخول</button>
      </div>
    );
  if (err) return <div className="card p-8 text-center">{err} <Link href="/partners" className="underline">رجوع</Link></div>;
  if (!room || !q) return <Loading text="جارٍ فتح الغرفة..." />;

  const goal = room.goal || {};
  const goalTotal = goal.s ? (goal.to || 1) - (goal.from || 1) + 1 : 0;
  const nameOf = (uid: number) => members.find((m) => m.id === uid);
  const results = msgs.filter((m) => m.kind === "result");

  return (
    <div className="space-y-4">
      <div className="hero-bg rounded-2xl p-5 text-white flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[220px]">
          <Link href="/partners" className="text-xs opacity-70">← غرفي</Link>
          <h1 className="text-2xl font-black">{room.name}</h1>
          <button className="chip !bg-white/15 !text-white !border-white/30 mt-1" dir="ltr" onClick={() => { navigator.clipboard?.writeText(room.code); notify("تم نسخ كود الدعوة"); }}>
            🔑 {room.code} (انسخ للدعوة)
          </button>
        </div>
        <div className="flex gap-2 flex-wrap">
          {members.map((m) => (
            <div key={m.id} className="rounded-xl bg-white/10 px-3 py-2 text-center min-w-[96px]">
              <div className="text-2xl">{m.avatar}</div>
              <div className="text-sm font-bold">{m.displayName}{m.id === me ? " (أنت)" : ""}</div>
              <div className="text-[11px] opacity-80">🔥 {toAr(m.streak)} · 📗 {toAr(m.memorizedCount)}</div>
              <div className="text-[11px]">{m.activeToday ? "🟢 نشط اليوم" : "⚪ لم ينشط اليوم"}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-4 items-start">
        <div className="card flex flex-col h-[70vh]">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {msgs.map((m) => {
              const mine = m.userId === me;
              const who = nameOf(m.userId);
              const meta = m.meta as { s?: number; from?: number; to?: number; reqId?: number; grade?: string };
              if (m.kind === "request" && meta.s && meta.from && meta.to) {
                const g1 = q.offsets[meta.s - 1] + meta.from - 1;
                const g2 = q.offsets[meta.s - 1] + meta.to - 1;
                const graded = results.filter((r) => (r.meta as { reqId?: number }).reqId === m.id);
                return (
                  <div key={m.id} className="soft p-4 space-y-2 border-amber-400/60">
                    <div className="font-bold">🗣️ {who?.displayName} يطلب تسميعاً: {rangeLabel(q, g1, g2)}</div>
                    <div className="quran text-xl max-h-40 overflow-y-auto leading-loose">
                      {Array.from({ length: Math.min(g2 - g1 + 1, 12) }, (_, i) => ayahAt(q, g1 + i).text).join(" ۝ ")}
                    </div>
                    {graded.map((r) => (
                      <div key={r.id} className={`text-sm font-bold ${GRADES[(r.meta as { grade?: string }).grade || "excellent"]?.c}`}>
                        {nameOf(r.userId)?.displayName}: {GRADES[(r.meta as { grade?: string }).grade || "excellent"]?.t} {r.body && `— ${r.body}`}
                      </div>
                    ))}
                    {!mine && !graded.some((r) => r.userId === me) && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <span className="text-sm">قيّم تسميعه:</span>
                        {Object.entries(GRADES).map(([k, v]) => (
                          <button key={k} className="btn btn-ghost btn-sm" onClick={() => { send("result", "", { reqId: m.id, grade: k }); award(10, "جزاك الله خيراً على التصحيح"); }}>
                            {v.t}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }
              if (m.kind === "result") return null;
              if (m.kind === "goal") {
                return <div key={m.id} className="text-center text-sm font-bold text-amber-700 dark:text-amber-300">🎯 {who?.displayName}: {m.body}</div>;
              }
              if (m.kind === "checkin") {
                return <div key={m.id} className="text-center text-sm font-bold text-emerald-700 dark:text-emerald-300 soft p-2">✅ {who?.displayName} {m.body}</div>;
              }
              return (
                <div key={m.id} className={`flex ${mine ? "justify-start" : "justify-end"}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${mine ? "bg-emerald-700 text-white" : "bg-[var(--soft)] border border-[var(--border)]"}`}>
                    {!mine && <div className="text-xs font-bold opacity-70">{who?.avatar} {who?.displayName}</div>}
                    <div className="whitespace-pre-wrap break-words">{m.body}</div>
                    <div className="text-[10px] opacity-60 mt-0.5">{new Date(m.createdAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</div>
                  </div>
                </div>
              );
            })}
            <div ref={bottom} />
          </div>
          <form
            className="border-t border-[var(--border)] p-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              send("text", text.trim());
              setText("");
            }}
          >
            <input className="input" placeholder="اكتب رسالة تشجيع أو تذكير..." value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn btn-primary">إرسال</button>
          </form>
        </div>

        <aside className="space-y-3">
          <div className="card p-4 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold">🎯 الهدف المشترك</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowGoal(!showGoal)}>تعديل</button>
            </div>
            {goal.s ? (
              <>
                <div className="font-bold">
                  سورة {q.surahs[goal.s - 1].n}: الآيات {toAr(goal.from || 1)} – {toAr(goal.to || 1)}
                </div>
                {goal.deadline && <div className="text-xs muted">الموعد: {goal.deadline}</div>}
                {members.map((m) => (
                  <div key={m.id}>
                    <div className="flex justify-between text-xs font-bold">
                      <span>{m.avatar} {m.displayName}</span>
                      <span>{toAr(m.goalDone)} / {toAr(goalTotal)}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--soft)] overflow-hidden border border-[var(--border)]">
                      <div className="h-full bg-gradient-to-l from-amber-400 to-emerald-600" style={{ width: `${Math.min(100, (m.goalDone / Math.max(1, goalTotal)) * 100)}%` }} />
                    </div>
                  </div>
                ))}
                <p className="text-[11px] muted">يُحسب التقدّم من الآيات التي علّمها كل عضو كمحفوظة في المصحف.</p>
              </>
            ) : (
              <p className="text-sm muted">لم يُحدَّد هدف بعد. اختر سورة ومدى وموعداً لتتسابقا نحوه.</p>
            )}
            {showGoal && (
              <div className="soft p-3 space-y-2 pop">
                <RangePicker q={q} modes={["surah"]} onChange={setGoalRange} />
                <input type="date" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
                <button
                  className="btn btn-primary btn-sm w-full"
                  onClick={async () => {
                    const f1 = q.flat[goalRange[0]];
                    const f2 = q.flat[goalRange[1]];
                    await fetch(`/api/partners/${id}`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "goal", goal: { s: f1.s, from: f1.a, to: f2.a, deadline } }),
                    });
                    setShowGoal(false);
                    poll();
                  }}
                >
                  حفظ الهدف
                </button>
              </div>
            )}
          </div>

          <div className="card p-4 space-y-2">
            <h3 className="font-extrabold">🛠️ أدوات الغرفة</h3>
            <button className="btn btn-gold w-full" onClick={() => setShowReq(!showReq)}>🗣️ اطلب تسميعاً من رفيقك</button>
            {showReq && (
              <div className="soft p-3 space-y-2 pop">
                <RangePicker q={q} modes={["surah"]} onChange={setRange} maxAyahs={30} />
                <button
                  className="btn btn-primary btn-sm w-full"
                  onClick={() => {
                    const f1 = q.flat[range[0]];
                    const f2 = q.flat[range[1]];
                    send("request", "", { s: f1.s, from: f1.a, to: f2.a });
                    setShowReq(false);
                  }}
                >
                  إرسال الطلب
                </button>
              </div>
            )}
            <button className="btn btn-primary w-full" onClick={() => { send("checkin", "أنجز ورده اليوم 🌟"); award(10, "بارك الله فيك"); }}>
              ✅ سجّل إنجاز اليوم
            </button>
            <Link href="/hifz" className="btn btn-ghost w-full">🧭 افتحا جلسة حفظ معاً</Link>
          </div>
          <div className="soft p-3 text-xs leading-6">
            💡 <b>طريقة الحفظ مع رفيق:</b> احفظا المقدار نفسه، ثم يسمّع كل منكما للآخر عبر «طلب تسميع» ويصحّح له. التسميع للغير يكشف الأخطاء الخفيّة.
          </div>
        </aside>
      </div>
    </div>
  );
}
