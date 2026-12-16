"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export const RECITERS = [
  { id: "Alafasy_128kbps", name: "مشاري العفاسي" },
  { id: "Husary_Muallim_128kbps", name: "الحصري (المعلّم - للحفظ)" },
  { id: "Husary_128kbps", name: "محمود خليل الحصري" },
  { id: "Minshawy_Teacher_128kbps", name: "المنشاوي (المعلّم)" },
  { id: "Minshawy_Murattal_128kbps", name: "محمد صديق المنشاوي" },
  { id: "Abdul_Basit_Murattal_192kbps", name: "عبد الباسط عبد الصمد" },
  { id: "MaherAlMuaiqly128kbps", name: "ماهر المعيقلي" },
  { id: "Abdurrahmaan_As-Sudais_192kbps", name: "عبد الرحمن السديس" },
  { id: "Saood_ash-Shuraym_128kbps", name: "سعود الشريم" },
  { id: "Abu_Bakr_Ash-Shaatree_128kbps", name: "أبو بكر الشاطري" },
  { id: "Hudhaify_128kbps", name: "علي الحذيفي" },
  { id: "Ghamadi_40kbps", name: "سعد الغامدي" },
];

export function ayahUrl(reciter: string, s: number, a: number) {
  const p = (n: number) => String(n).padStart(3, "0");
  return `https://everyayah.com/data/${reciter}/${p(s)}${p(a)}.mp3`;
}

export type QItem = { s: number; a: number };
export type PlayOpts = {
  repeat?: number; // times each ayah repeated
  loops?: number; // whole list loops (0 = infinite)
  gap?: number; // ms pause between plays
  onItem?: (it: QItem, idx: number, rep: number, loop: number) => void;
  onDone?: () => void;
};

export function usePlayer(reciter: string, rate: number) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const token = useRef(0);
  const rateRef = useRef(rate);
  const reciterRef = useRef(reciter);
  const [cur, setCur] = useState<QItem | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    rateRef.current = rate;
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }, [rate]);
  useEffect(() => {
    reciterRef.current = reciter;
  }, [reciter]);

  const stop = useCallback(() => {
    token.current++;
    audioRef.current?.pause();
    cancelRef.current?.();
    cancelRef.current = null;
    setPlaying(false);
    setCur(null);
  }, []);

  useEffect(() => () => stop(), [stop]);

  const playOne = useCallback(
    (it: QItem) =>
      new Promise<void>((resolve) => {
        if (!audioRef.current) audioRef.current = new Audio();
        const audio = audioRef.current;
        const done = () => {
          audio.removeEventListener("ended", done);
          audio.removeEventListener("error", done);
          cancelRef.current = null;
          resolve();
        };
        cancelRef.current = done;
        audio.addEventListener("ended", done);
        audio.addEventListener("error", done);
        audio.src = ayahUrl(reciterRef.current, it.s, it.a);
        audio.playbackRate = rateRef.current;
        audio.play().catch(done);
      }),
    [],
  );

  const play = useCallback(
    async (items: QItem[], opts: PlayOpts = {}) => {
      stop();
      const my = token.current;
      const repeat = opts.repeat ?? 1;
      const loops = opts.loops === 0 ? Infinity : (opts.loops ?? 1);
      const gap = opts.gap ?? 0;
      setPlaying(true);
      for (let l = 0; l < loops; l++) {
        for (let i = 0; i < items.length; i++) {
          for (let r = 0; r < repeat; r++) {
            if (my !== token.current) return;
            setCur(items[i]);
            opts.onItem?.(items[i], i, r, l);
            await playOne(items[i]);
            if (my !== token.current) return;
            if (gap) await new Promise((res) => setTimeout(res, gap));
          }
        }
      }
      if (my === token.current) {
        setPlaying(false);
        setCur(null);
        opts.onDone?.();
      }
    },
    [playOne, stop],
  );

  return { play, stop, playing, cur };
}
