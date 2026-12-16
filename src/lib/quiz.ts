import { normalize, shuffle, words } from "./arabic";
import { juzOfG, type Quran } from "./quran";

export type QType = "next" | "prev" | "complete" | "surah" | "number" | "missing" | "count" | "juz";

export const QTYPE_INFO: Record<QType, { name: string; icon: string }> = {
  next: { name: "ما الآية التالية؟", icon: "⏭️" },
  prev: { name: "ما الآية السابقة؟", icon: "⏮️" },
  complete: { name: "أكمل الآية", icon: "🧩" },
  missing: { name: "الكلمة الناقصة", icon: "❓" },
  surah: { name: "من أي سورة؟", icon: "📖" },
  number: { name: "رقم الآية", icon: "🔢" },
  count: { name: "عدد آيات السورة", icon: "🧮" },
  juz: { name: "في أي جزء؟", icon: "📚" },
};

export type Question = {
  type: QType;
  title: string;
  prompt: string;
  options: string[];
  answer: number;
  ref: string;
  quranOpts: boolean;
  quranPrompt: boolean;
  explain?: string;
};

const txt = (q: Quran, g: number) => q.surahs[q.flat[g].s - 1].a[q.flat[g].a - 1];
const trunc = (s: string, n: number, fromEnd = false) => {
  const w = words(s);
  if (w.length <= n) return s;
  return fromEnd ? "… " + w.slice(-n).join(" ") : w.slice(0, n).join(" ") + " …";
};
const refOf = (q: Quran, g: number) => `${q.surahs[q.flat[g].s - 1].n} : ${q.flat[g].a}`;

function pickDistinct<T>(pool: T[], key: (t: T) => string, avoid: Set<string>, n: number, rnd: () => number): T[] {
  const out: T[] = [];
  for (const t of shuffle(pool, rnd)) {
    if (out.length >= n) break;
    const k = key(t);
    if (!avoid.has(k)) {
      avoid.add(k);
      out.push(t);
    }
  }
  return out;
}

export function makeQuiz(q: Quran, range: [number, number], typesIn: QType[], n: number, rnd: () => number = Math.random): Question[] {
  const multiSurah = q.flat[range[0]].s !== q.flat[range[1]].s;
  const multiJuz = juzOfG(q, range[0]) !== juzOfG(q, range[1]);
  const types = typesIn.filter((t) => (t === "surah" || t === "count" ? multiSurah : t === "juz" ? multiJuz : true));
  const usable = types.length ? types : (["next", "complete", "missing"] as QType[]);
  const rangeG = Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[0] + i);
  const out: Question[] = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 30) {
    const type = usable[Math.floor(rnd() * usable.length)];
    const g = range[0] + Math.floor(rnd() * rangeG.length);
    const f = q.flat[g];
    const t = txt(q, g);
    const ws = words(t);
    const mk = (
      title: string,
      prompt: string,
      correct: string,
      wrong: string[],
      extra: Partial<Question> = {},
    ): Question => {
      const opts = shuffle([correct, ...wrong], rnd);
      return {
        type,
        title,
        prompt,
        options: opts,
        answer: opts.indexOf(correct),
        ref: refOf(q, g),
        quranOpts: false,
        quranPrompt: false,
        ...extra,
      };
    };
    const pool = rangeG.length >= 8 ? rangeG : Array.from({ length: 60 }, () => Math.floor(rnd() * q.total));

    if (type === "next" || type === "prev") {
      const g2 = type === "next" ? g + 1 : g - 1;
      if (g2 < 0 || g2 >= q.total || q.flat[g2].s !== f.s) continue;
      const correct = trunc(txt(q, g2), 12);
      const avoid = new Set([normalize(correct), normalize(trunc(t, 12))]);
      const wrong = pickDistinct(pool.filter((x) => x !== g2 && x !== g), (x) => normalize(trunc(txt(q, x), 12)), avoid, 3, rnd).map((x) => trunc(txt(q, x), 12));
      if (wrong.length < 3) continue;
      out.push(
        mk(type === "next" ? "ما الآية التي تلي هذه الآية؟" : "ما الآية التي قبل هذه الآية؟", trunc(t, 14, true), correct, wrong, {
          quranOpts: true,
          quranPrompt: true,
          explain: `${refOf(q, g2)}`,
        }),
      );
    } else if (type === "complete") {
      if (ws.length < 6) continue;
      const cut = Math.max(2, Math.floor(ws.length * (0.35 + rnd() * 0.25)));
      const head = ws.slice(0, cut).join(" ");
      const tail = (w: string[]) => trunc(w.join(" "), 9);
      const correct = tail(ws.slice(cut));
      const avoid = new Set([normalize(correct)]);
      const wrong = pickDistinct(pool.filter((x) => x !== g && words(txt(q, x)).length >= 5), (x) => normalize(tail(words(txt(q, x)).slice(Math.min(cut, 3)))), avoid, 3, rnd).map((x) =>
        tail(words(txt(q, x)).slice(Math.min(cut, Math.max(1, words(txt(q, x)).length - 3)))),
      );
      if (wrong.length < 3) continue;
      out.push(mk("أكمل الآية", head + " …", correct, wrong, { quranOpts: true, quranPrompt: true }));
    } else if (type === "missing") {
      const cand = ws.map((_, i) => i).filter((i) => normalize(ws[i]).length >= 3);
      if (ws.length < 4 || !cand.length) continue;
      const bi = cand[Math.floor(rnd() * cand.length)];
      const correct = ws[bi];
      const allWords = pool.flatMap((x) => words(txt(q, x))).filter((w) => normalize(w).length >= 3);
      const avoid = new Set([normalize(correct)]);
      const wrong = pickDistinct(allWords, (w) => normalize(w), avoid, 3, rnd);
      if (wrong.length < 3) continue;
      const shown = ws.map((w, i) => (i === bi ? "＿＿＿＿" : w)).join(" ");
      out.push(mk("ما الكلمة الناقصة؟", trunc(shown, 22), correct, wrong, { quranOpts: true, quranPrompt: true }));
    } else if (type === "surah") {
      if (ws.length < 4) continue;
      const correct = `سورة ${q.surahs[f.s - 1].n}`;
      const avoid = new Set([correct]);
      const wrong = pickDistinct(q.surahs.filter((s) => s.i !== f.s), (s) => `سورة ${s.n}`, avoid, 3, rnd).map((s) => `سورة ${s.n}`);
      out.push(mk("من أي سورة هذه الآية؟", trunc(t, 16), correct, wrong, { quranPrompt: true }));
    } else if (type === "number") {
      if (ws.length < 3) continue;
      const total = q.surahs[f.s - 1].a.length;
      if (total < 6) continue;
      const set = new Set<number>([f.a]);
      let tries = 0;
      while (set.size < 4 && tries++ < 50) {
        const d = Math.floor(rnd() * 7) - 3;
        const c = f.a + d;
        if (c >= 1 && c <= total) set.add(c);
      }
      if (set.size < 4) continue;
      const wrong = Array.from(set)
        .filter((x) => x !== f.a)
        .map(String);
      out.push(mk(`ما رقم هذه الآية في سورة ${q.surahs[f.s - 1].n}؟`, trunc(t, 16), String(f.a), wrong, { quranPrompt: true }));
    } else if (type === "count") {
      const s = q.surahs[f.s - 1];
      const set = new Set<number>([s.a.length]);
      let tries = 0;
      while (set.size < 4 && tries++ < 60) {
        const c = s.a.length + Math.floor(rnd() * 21) - 10;
        if (c >= 3) set.add(c);
      }
      const wrong = Array.from(set)
        .filter((x) => x !== s.a.length)
        .map(String);
      out.push(mk(`كم عدد آيات سورة ${s.n}؟`, `سورة ${s.n}`, String(s.a.length), wrong, { ref: `سورة ${s.n}` }));
    } else if (type === "juz") {
      if (ws.length < 4) continue;
      const j = juzOfG(q, g);
      const set = new Set<number>([j]);
      let tries = 0;
      while (set.size < 4 && tries++ < 60) {
        const c = j + Math.floor(rnd() * 9) - 4;
        if (c >= 1 && c <= 30) set.add(c);
      }
      const wrong = Array.from(set)
        .filter((x) => x !== j)
        .map((x) => `الجزء ${x}`);
      out.push(mk("في أي جزء تقع هذه الآية؟", trunc(t, 14), `الجزء ${j}`, wrong, { quranPrompt: true }));
    }
  }
  return out;
}
