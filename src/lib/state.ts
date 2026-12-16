import { addDays, today } from "./arabic";

export type Plan = {
  type: string;
  name: string;
  start: string;
  days: number;
  sched: [number, number, string][][];
  done: number[];
};

export type SrsItem = { box: number; due: string; last: string; label: string };

export type AppState = {
  v: 1;
  mem: Record<string, number[]>;
  srs: Record<string, SrsItem>;
  plan: Plan | null;
  hadith: Record<string, { lvl: number; last: string }>;
  act: Record<string, number>;
  xp: number;
  badges: string[];
  settings: { reciter: string; rate: number; dark: boolean; fs: number; goal: number };
  stats: { sessions: number; quizzes: number; perfect: number; reviews: number; methods: string[] };
};

export const defaultState = (): AppState => ({
  v: 1,
  mem: {},
  srs: {},
  plan: null,
  hadith: {},
  act: {},
  xp: 0,
  badges: [],
  settings: { reciter: "Alafasy_128kbps", rate: 1, dark: false, fs: 30, goal: 5 },
  stats: { sessions: 0, quizzes: 0, perfect: 0, reviews: 0, methods: [] },
});

export function normalizeState(raw: unknown): AppState {
  const d = defaultState();
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Partial<AppState>;
  return {
    ...d,
    ...r,
    settings: { ...d.settings, ...(r.settings || {}) },
    stats: { ...d.stats, ...(r.stats || {}) },
    mem: r.mem || {},
    srs: r.srs || {},
    hadith: r.hadith || {},
    act: r.act || {},
    badges: r.badges || [],
  } as AppState;
}

export function isEmptyState(s: AppState) {
  return s.xp === 0 && Object.keys(s.mem).length === 0 && Object.keys(s.hadith).length === 0 && !s.plan;
}

export function memorizedCount(s: AppState) {
  return Object.values(s.mem).reduce((n, a) => n + a.length, 0);
}

export function computeStreak(act: Record<string, number>): number {
  let day = today();
  if (!act[day]) day = addDays(day, -1);
  let n = 0;
  while (act[day]) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function levelOf(xp: number) {
  const lvl = Math.floor(Math.sqrt(xp / 60)) + 1;
  const base = 60 * (lvl - 1) ** 2;
  const next = 60 * lvl ** 2;
  return { lvl, pct: Math.round(((xp - base) / (next - base)) * 100), next, base };
}

const TITLES = ["طالب مبتدئ", "متعلّم", "مثابر", "حافظ ناشئ", "حافظ مجتهد", "متقن", "مُقرئ", "راسخ", "من أهل القرآن", "من أهل الله وخاصّته"];
export const titleOf = (lvl: number) => TITLES[Math.min(TITLES.length - 1, Math.floor((lvl - 1) / 2))];

export const BADGES: { id: string; name: string; icon: string; desc: string; check: (s: AppState) => boolean }[] = [
  { id: "first", name: "الخطوة الأولى", icon: "🌱", desc: "احفظ أول آية", check: (s) => memorizedCount(s) >= 1 },
  { id: "m50", name: "خمسون آية", icon: "📗", desc: "حفظ ٥٠ آية", check: (s) => memorizedCount(s) >= 50 },
  { id: "m300", name: "ثلاثمائة آية", icon: "📘", desc: "حفظ ٣٠٠ آية", check: (s) => memorizedCount(s) >= 300 },
  { id: "m1000", name: "ألف آية", icon: "🏅", desc: "حفظ ١٠٠٠ آية", check: (s) => memorizedCount(s) >= 1000 },
  { id: "m3000", name: "نصف الطريق", icon: "🏔️", desc: "حفظ ٣٠٠٠ آية", check: (s) => memorizedCount(s) >= 3000 },
  { id: "khatim", name: "خاتم القرآن", icon: "👑", desc: "حفظ المصحف كاملاً", check: (s) => memorizedCount(s) >= 6236 },
  { id: "str3", name: "ثلاثة أيام متواصلة", icon: "🔥", desc: "سلسلة ٣ أيام", check: (s) => computeStreak(s.act) >= 3 },
  { id: "str7", name: "أسبوع من الثبات", icon: "⚡", desc: "سلسلة ٧ أيام", check: (s) => computeStreak(s.act) >= 7 },
  { id: "str30", name: "شهر من الالتزام", icon: "🌙", desc: "سلسلة ٣٠ يوماً", check: (s) => computeStreak(s.act) >= 30 },
  { id: "quiz1", name: "أول مسابقة", icon: "🎯", desc: "أكمل مسابقة", check: (s) => s.stats.quizzes >= 1 },
  { id: "perfect", name: "العلامة الكاملة", icon: "💯", desc: "مسابقة بدون أخطاء", check: (s) => s.stats.perfect >= 1 },
  { id: "rev10", name: "مراجِع مثابر", icon: "🔁", desc: "١٠ مراجعات", check: (s) => s.stats.reviews >= 10 },
  { id: "had5", name: "طالب حديث", icon: "📜", desc: "تعلّم ٥ أحاديث", check: (s) => Object.values(s.hadith).filter((h) => h.lvl >= 3).length >= 5 },
  { id: "had30", name: "حافظ الأحاديث", icon: "📚", desc: "تعلّم ٣٠ حديثاً", check: (s) => Object.values(s.hadith).filter((h) => h.lvl >= 3).length >= 30 },
  { id: "meth5", name: "جرّاب الطرق", icon: "🧭", desc: "جرّب ٥ طرق حفظ مختلفة", check: (s) => s.stats.methods.length >= 5 },
  { id: "xp1000", name: "ألف نقطة", icon: "⭐", desc: "اجمع ١٠٠٠ نقطة خبرة", check: (s) => s.xp >= 1000 },
];

export const SRS_INTERVALS = [1, 3, 7, 14, 30, 60, 120];
