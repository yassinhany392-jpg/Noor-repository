import fs from "node:fs";
import path from "node:path";
import { normalize, matn } from "./arabic";
import { COLLECTIONS, TOPICS } from "./hadith-topics";
import { CURATED } from "./curated-hadith";

export type HItem = {
  id: string;
  col: string;
  n: number;
  text: string;
  norm: string;
  ml: number;
  topics: string[];
  pri: number;
};

type Index = {
  items: HItem[];
  byId: Map<string, HItem>;
  topicCounts: Record<string, number>;
  colCounts: Record<string, number>;
};

const g = globalThis as typeof globalThis & { __hadithIdx?: Index };

function build(): Index {
  const regs = TOPICS.map((t) => ({ id: t.id, re: new RegExp(normalize(t.pattern)) }));
  const items: HItem[] = [];

  CURATED.forEach((c, i) => {
    items.push({ id: `curated:${i + 1}`, col: "curated", n: i + 1, text: c.t + "||" + c.src, norm: normalize(c.t), ml: c.t.length, topics: c.topics, pri: 0 });
  });

  const dir = path.join(process.cwd(), "data", "hadith");
  for (const col of ["nawawi", "qudsi", "bukhari", "muslim", "malik"]) {
    const file = path.join(dir, `${col}.json`);
    if (!fs.existsSync(file)) continue;
    const arr: [number, string, number][] = JSON.parse(fs.readFileSync(file, "utf8"));
    const pri = col === "nawawi" || col === "qudsi" ? 1 : 2;
    for (const [n, text] of arr) {
      const m = matn(text);
      const norm = normalize(text);
      const nm = m.length < text.length ? normalize(m) : norm;
      const topics: string[] = [];
      for (const r of regs) if (r.re.test(nm)) topics.push(r.id);
      items.push({ id: `${col}:${n}`, col, n, text, norm, ml: m.length, topics, pri });
    }
  }

  const byId = new Map(items.map((i) => [i.id, i]));
  const topicCounts: Record<string, number> = {};
  const colCounts: Record<string, number> = {};
  for (const it of items) {
    colCounts[it.col] = (colCounts[it.col] || 0) + 1;
    for (const t of it.topics) topicCounts[t] = (topicCounts[t] || 0) + 1;
  }
  return { items, byId, topicCounts, colCounts };
}

export function getIndex(): Index {
  if (!g.__hadithIdx) g.__hadithIdx = build();
  return g.__hadithIdx;
}

export function toDto(it: HItem) {
  let text = it.text;
  let src = COLLECTIONS[it.col] + (it.col === "curated" ? "" : ` — رقم ${it.n}`);
  if (it.col === "curated") {
    const [t, s] = it.text.split("||");
    text = t;
    src = s;
  }
  return { id: it.id, col: it.col, colName: COLLECTIONS[it.col], n: it.n, text, src, topics: it.topics };
}

export function searchHadith(opts: { q?: string; topic?: string; col?: string; sort?: string; page?: number; size?: number }) {
  const { items } = getIndex();
  const nq = normalize(opts.q || "");
  const words = nq
    .split(" ")
    .filter(Boolean)
    .map((w) => (w.length > 4 && w.startsWith("ال") ? w.slice(2) : w));
  // إذا طابق البحث اسم موضوع (مثل «دخول البيت») نضمّ أحاديث الموضوع للنتائج
  const matched = nq.length >= 4 ? TOPICS.filter((t) => normalize(t.name).includes(nq) || normalize(t.desc).includes(nq) || nq.includes(normalize(t.name))).map((t) => t.id) : [];
  let list = items.filter((it) => {
    if (opts.topic && !it.topics.includes(opts.topic)) return false;
    if (opts.col && it.col !== opts.col) return false;
    if (matched.length && it.topics.some((t) => matched.includes(t))) return true;
    for (const w of words) if (!it.norm.includes(w)) return false;
    return true;
  });
  if (opts.sort === "short") list = list.filter((i) => i.ml >= 25).sort((a, b) => a.pri - b.pri || a.ml - b.ml);
  else list = list.sort((a, b) => a.pri - b.pri || Math.abs(a.ml - 230) - Math.abs(b.ml - 230));
  const size = opts.size || 20;
  const page = Math.max(1, opts.page || 1);
  return { total: list.length, page, items: list.slice((page - 1) * size, page * size).map(toDto) };
}
