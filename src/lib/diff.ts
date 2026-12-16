import { normalize } from "./arabic";

export type DiffTok = { w: string; status: "ok" | "missing" };

export function diffWords(target: string, attempt: string) {
  const t = target.split(/\s+/).filter(Boolean);
  const a = attempt.split(/\s+/).filter(Boolean);
  const tn = t.map(normalize);
  const an = a.map(normalize);
  const n = tn.length;
  const m = an.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = tn[i] === an[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const toks: DiffTok[] = [];
  const extra: string[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (tn[i] === an[j]) {
      toks.push({ w: t[i], status: "ok" });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      toks.push({ w: t[i], status: "missing" });
      i++;
    } else {
      extra.push(a[j]);
      j++;
    }
  }
  while (i < n) toks.push({ w: t[i++], status: "missing" });
  while (j < m) extra.push(a[j++]);
  const matched = toks.filter((x) => x.status === "ok").length;
  const accuracy = n === 0 ? 0 : Math.round((matched / Math.max(n, m)) * 100);
  return { toks, extra, accuracy };
}
