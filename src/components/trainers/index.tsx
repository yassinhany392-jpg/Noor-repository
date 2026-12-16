"use client";
import { useState, type ComponentType } from "react";
import { ChainTrainer, ListenTrainer, RepeatTrainer } from "./AudioTrainers";
import { FadeTrainer, FillTrainer, OrderTrainer } from "./VisualTrainers";
import { ReciteTrainer, TypeTrainer } from "./RecallTrainers";
import type { TrainerProps } from "./common";

const STEPS: { id: string; name: string; icon: string; tip: string; C: ComponentType<TrainerProps> }[] = [
  { id: "listen", name: "استمع", icon: "🎧", tip: "استمع للمقطع كاملاً وانظر في المصحف مع القارئ", C: ListenTrainer },
  { id: "repeat", name: "كرّر", icon: "🔂", tip: "كرّر كل آية حتى تلين على لسانك", C: RepeatTrainer },
  { id: "chain", name: "اربط", icon: "⛓️", tip: "اربط الآيات ببعضها تراكمياً", C: ChainTrainer },
  { id: "fade", name: "أخفِ", icon: "🌫️", tip: "ارفع مستوى الإخفاء حتى ١٠٠٪", C: FadeTrainer },
  { id: "order", name: "رتّب", icon: "🔀", tip: "ثبّت نظم الآيات بترتيب كلماتها", C: OrderTrainer },
  { id: "recite", name: "سمّع", icon: "🎙️", tip: "سمّع من حفظك وقيّم نفسك", C: ReciteTrainer },
];

function SmartTrainer(props: TrainerProps) {
  const [step, setStep] = useState(0);
  const S = STEPS[step];
  const C = S.C;
  const next = () => (step < STEPS.length - 1 ? setStep(step + 1) : props.onDone?.());
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {STEPS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setStep(i)}
            className={`chip cursor-pointer ${i === step ? "chip-active" : i < step ? "!bg-emerald-100 dark:!bg-emerald-900/40" : ""}`}
          >
            {i < step ? "✓" : s.icon} {s.name}
          </button>
        ))}
      </div>
      <div className="soft p-3 text-sm font-semibold">
        الخطوة {step + 1} من {STEPS.length}: {S.icon} {S.tip}
      </div>
      <C key={S.id} {...props} onDone={next} />
      <div className="flex justify-between border-t border-[var(--border)] pt-3">
        <button className="btn btn-ghost btn-sm" disabled={step === 0} onClick={() => setStep(step - 1)}>
          → الخطوة السابقة
        </button>
        <button className="btn btn-gold btn-sm" onClick={next}>
          {step < STEPS.length - 1 ? "الخطوة التالية ←" : "إنهاء الجلسة ✅"}
        </button>
      </div>
    </div>
  );
}

export const TRAINERS: Record<string, ComponentType<TrainerProps>> = {
  smart: SmartTrainer,
  repeat: RepeatTrainer,
  chain: ChainTrainer,
  fade: FadeTrainer,
  listen: ListenTrainer,
  fill: FillTrainer,
  order: OrderTrainer,
  type: TypeTrainer,
  recite: ReciteTrainer,
};
