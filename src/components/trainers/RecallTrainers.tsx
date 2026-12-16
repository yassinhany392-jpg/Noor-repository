"use client";
import { useEffect, useRef, useState } from "react";
import { toAr } from "@/lib/arabic";
import { diffWords } from "@/lib/diff";
import { AyahBlock, ProgressBar, useAyahs, type TrainerProps } from "./common";
import { usePlayer } from "@/lib/audio";

function DiffView({ target, attempt }: { target: string; attempt: string }) {
  const d = diffWords(target, attempt);
  return (
    <div className="space-y-2 pop">
      <div className="quran leading-[2.4]" style={{ fontSize: 28 }}>
        {d.toks.map((t, i) => (
          <span key={i} className={t.status === "ok" ? "text-emerald-600" : "text-red-600 underline decoration-wavy"}>
            {t.w}{" "}
          </span>
        ))}
      </div>
      {d.extra.length > 0 && <div className="text-sm text-red-600">كلمات زائدة/خاطئة: {d.extra.join("، ")}</div>}
      <div className={`chip ${d.accuracy >= 95 ? "!bg-emerald-600 !text-white" : ""}`}>نسبة الإتقان: {toAr(d.accuracy)}٪</div>
    </div>
  );
}

export function TypeTrainer({ q, range, reciter, rate, onDone }: TrainerProps) {
  const ayahs = useAyahs(q, range);
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  const [checked, setChecked] = useState(false);
  const [hint, setHint] = useState(false);
  const { play, stop, playing } = usePlayer(reciter, rate);
  const cur = ayahs[i];

  useEffect(() => setI(0), [range]);
  useEffect(() => {
    setText("");
    setChecked(false);
    setHint(false);
    stop();
  }, [i, stop]);
  if (!cur) return null;
  const firstWords = cur.text.split(/\s+/).slice(0, 2).join(" ");

  return (
    <div className="space-y-4">
      <div className="flex justify-between text-sm font-bold">
        <span>
          الآية {toAr(i + 1)} من {toAr(ayahs.length)} — <span className="muted">{q.surahs[cur.s - 1].n} : {toAr(cur.a)}</span>
        </span>
      </div>
      <ProgressBar value={i} max={ayahs.length} />
      <div className="card p-4 space-y-3">
        <div className="text-sm muted">اكتب الآية من ذاكرتك (يمكنك كتابتها بدون تشكيل):</div>
        {hint && <div className="quran text-amber-700 dark:text-amber-300" style={{ fontSize: 24 }}>تلميح: {firstWords} ...</div>}
        <textarea
          dir="rtl"
          className="input quran min-h-[130px]"
          style={{ fontSize: 26 }}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="اكتب هنا..."
          disabled={checked}
        />
        {checked && <DiffView target={cur.text} attempt={text} />}
      </div>
      <div className="flex flex-wrap gap-2">
        {!checked ? (
          <button className="btn btn-primary" disabled={!text.trim()} onClick={() => setChecked(true)}>
            ✓ صحّح لي
          </button>
        ) : (
          <button className="btn btn-ghost" onClick={() => { setChecked(false); setText(""); }}>
            🔁 أعد المحاولة
          </button>
        )}
        <button className="btn btn-gold" onClick={() => setHint(true)}>
          💡 تلميح
        </button>
        <button className="btn btn-ghost" onClick={() => (playing ? stop() : play([{ s: cur.s, a: cur.a }]))}>
          {playing ? "⏹" : "🔊 استمع"}
        </button>
        <div className="flex-1" />
        <button className="btn btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>
          → السابقة
        </button>
        {i < ayahs.length - 1 ? (
          <button className="btn btn-primary" onClick={() => setI(i + 1)}>
            التالية ←
          </button>
        ) : (
          <button className="btn btn-primary" onClick={onDone}>
            ✅ إنهاء
          </button>
        )}
      </div>
    </div>
  );
}

type SR = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function ReciteTrainer({ q, range, onDone }: TrainerProps) {
  const ayahs = useAyahs(q, range);
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [grades, setGrades] = useState<number[]>([]);
  const [supported, setSupported] = useState(false);
  const recRef = useRef<SR | null>(null);
  const cur = ayahs[i];

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    setSupported(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);
  useEffect(() => {
    setI(0);
    setGrades([]);
  }, [range]);
  useEffect(() => {
    setRevealed(false);
    setTranscript("");
  }, [i]);

  function startVoice() {
    const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const C = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!C) return;
    const r = new C();
    r.lang = "ar-SA";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let t = "";
      for (let k = 0; k < e.results.length; k++) t += e.results[k][0].transcript + " ";
      setTranscript(t.trim());
    };
    r.onend = () => {
      setListening(false);
      setRevealed(true);
    };
    r.onerror = () => setListening(false);
    recRef.current = r;
    setTranscript("");
    setListening(true);
    r.start();
  }
  function stopVoice() {
    recRef.current?.stop();
  }
  useEffect(() => () => recRef.current?.stop(), []);

  if (!cur) return null;
  if (grades.length >= ayahs.length) {
    const good = grades.filter((g) => g === 2).length;
    return (
      <div className="card p-8 text-center space-y-3 pop">
        <div className="text-5xl">{good === grades.length ? "🏆" : "📈"}</div>
        <div className="text-2xl font-black">
          أتقنتَ {toAr(good)} من {toAr(grades.length)} آية
        </div>
        <div className="muted">الآيات التي تعثّرت فيها أعد تسميعها مرة أخرى بالإخفاء التدريجي.</div>
        <div className="flex justify-center gap-2">
          <button className="btn btn-ghost" onClick={() => { setGrades([]); setI(0); }}>
            🔁 أعد التسميع
          </button>
          <button className="btn btn-gold" onClick={onDone}>
            ✅ إنهاء
          </button>
        </div>
      </div>
    );
  }

  function grade(g: number) {
    setGrades([...grades, g]);
    if (i < ayahs.length - 1) setI(i + 1);
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between text-sm font-bold">
        <span>
          آية {toAr(i + 1)} من {toAr(ayahs.length)} — <span className="muted">{q.surahs[cur.s - 1].n} : {toAr(cur.a)}</span>
        </span>
        <span className="chip">{supported ? "🎙️ التعرّف الصوتي متاح" : "التقييم الذاتي"}</span>
      </div>
      <ProgressBar value={grades.length} max={ayahs.length} />
      <div className="card p-6 min-h-[180px] space-y-3">
        {!revealed ? (
          <div className="text-center muted text-lg py-6">
            {listening ? "🔴 أستمع إليك... سمّع الآية ثم اضغط إيقاف" : i > 0 ? `ابدأ من الآية ${toAr(cur.a)} — (تلميح: كانت الآية السابقة تنتهي بـ «${ayahs[i - 1].text.split(" ").slice(-2).join(" ")}»)` : "سمّع الآية الأولى من حفظك"}
          </div>
        ) : (
          <div className="space-y-3">
            {transcript ? (
              <>
                <div className="text-sm muted">ما سمعناه: «{transcript}»</div>
                <DiffView target={cur.text} attempt={transcript} />
              </>
            ) : (
              <AyahBlock item={cur} size={32} />
            )}
          </div>
        )}
      </div>
      {!revealed ? (
        <div className="flex flex-wrap gap-2">
          {supported &&
            (!listening ? (
              <button className="btn btn-primary" onClick={startVoice}>
                🎙️ سمّع بصوتك
              </button>
            ) : (
              <button className="btn btn-danger" onClick={stopVoice}>
                ⏹ إيقاف وتصحيح
              </button>
            ))}
          <button className="btn btn-gold" onClick={() => setRevealed(true)}>
            👁️ اكشف النص وقيّم نفسي
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="text-sm font-bold">كيف كان تسميعك؟</div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={() => grade(2)}>
              ✅ أتقنتها
            </button>
            <button className="btn btn-gold" onClick={() => grade(1)}>
              ⚠️ تعثّرت قليلاً
            </button>
            <button className="btn btn-danger" onClick={() => grade(0)}>
              ❌ نسيتها
            </button>
            {transcript && (
              <button className="btn btn-ghost" onClick={() => { setRevealed(false); setTranscript(""); }}>
                🔁 أعد المحاولة
              </button>
            )}
          </div>
        </div>
      )}
      {supported && <p className="text-xs muted">ℹ️ التعرّف الصوتي للقرآن قد لا يكون دقيقاً دائماً (يعتمد على متصفحك)، فاعتبره مساعداً وليس حكماً نهائياً.</p>}
    </div>
  );
}
