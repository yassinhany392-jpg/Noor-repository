import { normalize } from "./arabic";

export type SurahData = { i: number; n: string; e: string; t: string; a: string[] };

export type Quran = {
  surahs: SurahData[];
  juz: number[]; // global start index of each juz
  pages: number[]; // global start index of each page
  offsets: number[];
  total: number;
  flat: { s: number; a: number }[];
  norm: string[];
};

let cache: Promise<Quran> | null = null;

export function loadQuran(): Promise<Quran> {
  if (!cache) {
    cache = fetch("/data/quran.json")
      .then((r) => r.json())
      .then((raw: { s: SurahData[]; juz: [number, number][]; pages: [number, number][] }) => {
        const offsets: number[] = [];
        const flat: { s: number; a: number }[] = [];
        let total = 0;
        raw.s.forEach((s) => {
          offsets.push(total);
          s.a.forEach((_, i) => flat.push({ s: s.i, a: i + 1 }));
          total += s.a.length;
        });
        const g = (p: [number, number]) => offsets[p[0] - 1] + p[1] - 1;
        const norm = flat.map((f) => normalize(raw.s[f.s - 1].a[f.a - 1]));
        return {
          surahs: raw.s,
          juz: raw.juz.map(g),
          pages: raw.pages.map(g),
          offsets,
          total,
          flat,
          norm,
        } as Quran;
      })
      .catch((e) => {
        cache = null;
        throw e;
      });
  }
  return cache;
}

export const gOf = (q: Quran, s: number, a: number) => q.offsets[s - 1] + a - 1;

export function ayahAt(q: Quran, g: number) {
  const f = q.flat[g];
  return { g, s: f.s, a: f.a, text: q.surahs[f.s - 1].a[f.a - 1] };
}

function findIdx(starts: number[], g: number) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= g) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export const juzOfG = (q: Quran, g: number) => findIdx(q.juz, g) + 1;
export const pageOfG = (q: Quran, g: number) => findIdx(q.pages, g) + 1;

export function juzRange(q: Quran, j: number): [number, number] {
  return [q.juz[j - 1], (j < 30 ? q.juz[j] : q.total) - 1];
}
export function pageRange(q: Quran, p1: number, p2: number = p1): [number, number] {
  return [q.pages[p1 - 1], (p2 < 604 ? q.pages[p2] : q.total) - 1];
}
export function surahRange(q: Quran, s: number): [number, number] {
  return [q.offsets[s - 1], q.offsets[s - 1] + q.surahs[s - 1].a.length - 1];
}

export function ayahLabel(q: Quran, g: number) {
  const f = q.flat[g];
  return `${q.surahs[f.s - 1].n} : ${f.a}`;
}

export function rangeLabel(q: Quran, from: number, to: number) {
  const a = q.flat[from];
  const b = q.flat[to];
  const sa = q.surahs[a.s - 1].n;
  const sb = q.surahs[b.s - 1].n;
  if (a.s === b.s) return `سورة ${sa} (${a.a} - ${b.a})`;
  return `من ${sa} (${a.a}) إلى ${sb} (${b.a})`;
}

export const SURAH_JUZ_NOTE = "";
