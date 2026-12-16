"use client";
import { useMemo } from "react";
import { ayahAt, type Quran } from "@/lib/quran";
import { AyahMark } from "../ui";

export type TrainerProps = {
  q: Quran;
  range: [number, number];
  reciter: string;
  rate: number;
  onDone?: () => void;
};

export type AyahItem = { g: number; s: number; a: number; text: string };

export function useAyahs(q: Quran, range: [number, number]): AyahItem[] {
  return useMemo(() => {
    const out: AyahItem[] = [];
    for (let g = range[0]; g <= range[1]; g++) out.push(ayahAt(q, g));
    return out;
  }, [q, range]);
}

export function AyahBlock({ item, size = 30, active }: { item: AyahItem; size?: number; active?: boolean }) {
  return (
    <span className={`quran ${active ? "playing-ayah" : ""}`} style={{ fontSize: size }}>
      {item.text}
      <AyahMark n={item.a} />{" "}
    </span>
  );
}

export function ProgressBar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-2.5 w-full rounded-full bg-[var(--soft)] overflow-hidden border border-[var(--border)]">
      <div className="h-full bg-gradient-to-l from-amber-400 to-emerald-600 transition-all" style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} />
    </div>
  );
}

export function seededHide(n: number, pct: number, seed: number): boolean[] {
  // deterministic pseudo-random subset of size pct
  const idx = Array.from({ length: n }, (_, i) => i);
  let x = seed + 7;
  const rnd = () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const hide = new Array(n).fill(false);
  const k = Math.round(n * pct);
  for (let i = 0; i < k; i++) hide[idx[i]] = true;
  return hide;
}
