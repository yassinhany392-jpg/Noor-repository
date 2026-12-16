import { pageOfG, type Quran } from "./quran";

export type Sched = [number, number, string][][];

export function evenSplit(from: number, to: number, days: number, label = "ورد اليوم"): Sched {
  const total = to - from + 1;
  const out: Sched = [];
  for (let d = 0; d < days; d++) {
    const a = from + Math.floor((total * d) / days);
    const b = from + Math.floor((total * (d + 1)) / days) - 1;
    if (b >= a) out.push([[a, b, label]]);
    else out.push([]);
  }
  return out;
}

// منازل الصحابة: حِزب القرآن إلى سبع
const MANAZIL: [number, number, string][] = [
  [1, 4, "ثلاث: البقرة – النساء"],
  [5, 9, "خمس: المائدة – التوبة"],
  [10, 16, "سبع: يونس – النحل"],
  [17, 25, "تسع: الإسراء – الفرقان"],
  [26, 36, "إحدى عشرة: الشعراء – يس"],
  [37, 49, "ثلاث عشرة: الصافات – الحجرات"],
  [50, 114, "حزب المفصّل: ق – الناس"],
];

export function manazil(q: Quran): Sched {
  return MANAZIL.map(([s1, s2, label]) => {
    const p1 = pageOfG(q, q.offsets[s1 - 1]);
    const p2 = pageOfG(q, q.offsets[s2] ? q.offsets[s2] - 1 : q.total - 1);
    return [[p1, p2, label]];
  });
}

export function nearFar(nearFrom: number, nearTo: number, farFrom: number, farTo: number, days: number): Sched {
  const far = evenSplit(farFrom, farTo, days, "المراجعة البعيدة");
  return far.map((d) => [[nearFrom, nearTo, "المراجعة القريبة (كل يوم)"], ...d]);
}

export type PlanPreset = {
  id: string;
  name: string;
  icon: string;
  desc: string;
  best: string;
  perDay: string;
};

export const PRESETS: PlanPreset[] = [
  { id: "week", name: "ختمة أسبوعية", icon: "⚡", desc: "تختم المصحف كله كل ٧ أيام (نحو ٤ أجزاء يومياً) — للمتقنين المتفرّغين.", best: "حفّاظ متقنون ووقتهم واسع", perDay: "~٨٦ صفحة" },
  { id: "ten", name: "ختمة كل ١٠ أيام", icon: "🚀", desc: "ثلاثة أجزاء يومياً، توازن بين القوة والاستمرار.", best: "الحافظ المنتظم", perDay: "~٦٠ صفحة" },
  { id: "month", name: "ختمة شهرية (جزء/يوم)", icon: "🌙", desc: "جزء واحد كل يوم، الأشهر والأسهل التزاماً، وتصلح لرمضان.", best: "أغلب الحفّاظ", perDay: "٢٠ صفحة" },
  { id: "manazil", name: "منازل الصحابة (السبع)", icon: "🕌", desc: "تقسيم الصحابة للقرآن لسبعة أحزاب: ٣-٥-٧-٩-١١-١٣-والمفصّل، حزب لكل يوم.", best: "من يحب السنّة والتقسيم الأثري", perDay: "حزب" },
  { id: "nearfar", name: "القريب والبعيد", icon: "🎯", desc: "راجع كل يوم ما حفظته حديثاً (القريب) + جزءاً دورياً من القديم (البعيد). أقوى طرق تثبيت الحفظ.", best: "من يحفظ ويراجع معاً", perDay: "قريب + بعيد" },
  { id: "custom", name: "خطة مخصّصة", icon: "🛠️", desc: "حدد صفحات ما حفظته وعدد الأيام وسنجهّز لك الجدول.", best: "من حفظ جزءاً من القرآن فقط", perDay: "حسب اختيارك" },
];
