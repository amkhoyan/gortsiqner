/**
 * Descriptive statistics for a list of numbers pasted as text.
 */

/**
 * Pull numbers out of free text: one per line, or separated by spaces, tabs,
 * semicolons or commas. A comma between digits is read as a decimal mark
 * ("3,5") when the list is already split by something else (lines, spaces,
 * semicolons); in a plain comma list ("1,2,3") commas separate values.
 * Returns the numbers and the tokens that were not numbers.
 */
export function parseNumbers(text: string): { values: number[]; rejected: string[] } {
  const trimmed = text.trim();
  if (!trimmed) return { values: [], rejected: [] };
  const otherSeparators = /[\s;]/.test(trimmed);
  const tokens = otherSeparators ? trimmed.split(/[\s;]+/) : trimmed.split(",");
  const values: number[] = [];
  const rejected: string[] = [];
  for (const raw of tokens) {
    let tok = raw.trim();
    if (!tok) continue;
    if (otherSeparators) {
      // "3,5" → 3.5; a trailing comma ("4,") is just a separator.
      tok = tok.replace(/,+$/, "");
      if (/^[-+]?\d+,\d+$/.test(tok)) tok = tok.replace(",", ".");
      else if (tok.includes(",")) {
        for (const part of tok.split(",")) pushToken(part, values, rejected);
        continue;
      }
    }
    pushToken(tok, values, rejected);
  }
  return { values, rejected };
}

function pushToken(tok: string, values: number[], rejected: string[]) {
  const t = tok.trim().replace(/−/g, "-");
  if (!t) return;
  if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) values.push(Number(t));
  else rejected.push(tok);
}

/** Percentile with linear interpolation between ranks (same as Excel PERCENTILE.INC). */
export function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return NaN;
  const pos = (sorted.length - 1) * Math.min(1, Math.max(0, p / 100));
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export interface Stats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  modeCount: number;
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  sampleVariance: number;
  sampleSD: number;
  populationVariance: number;
  populationSD: number;
  standardError: number;
  /** Sample SD / mean, as a percentage; NaN when the mean is 0. */
  cv: number;
  /** NaN unless every value is positive. */
  geometricMean: number;
  /** NaN unless every value is positive. */
  harmonicMean: number;
  sorted: number[];
  /** Values outside [Q1 − 1.5·IQR, Q3 + 1.5·IQR]. */
  outliers: number[];
}

export function describe(values: number[]): Stats | null {
  const n = values.length;
  if (!n) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((s, v) => s + v, 0);
  const mean = sum / n;
  const sq = sorted.reduce((s, v) => s + (v - mean) ** 2, 0);
  const populationVariance = sq / n;
  const sampleVariance = n > 1 ? sq / (n - 1) : NaN;

  const freq = new Map<number, number>();
  for (const v of sorted) freq.set(v, (freq.get(v) ?? 0) + 1);
  const modeCount = Math.max(...freq.values());
  // Every value appearing once means there is no mode.
  const modes = modeCount > 1 ? [...freq].filter(([, c]) => c === modeCount).map(([v]) => v) : [];

  const q1 = percentile(sorted, 25);
  const q3 = percentile(sorted, 75);
  const iqr = q3 - q1;
  const allPositive = sorted[0] > 0;
  const sampleSD = Math.sqrt(sampleVariance);

  return {
    count: n,
    sum,
    mean,
    median: percentile(sorted, 50),
    modes,
    modeCount,
    min: sorted[0],
    max: sorted[n - 1],
    range: sorted[n - 1] - sorted[0],
    q1,
    q3,
    iqr,
    sampleVariance,
    sampleSD,
    populationVariance,
    populationSD: Math.sqrt(populationVariance),
    standardError: n > 1 ? sampleSD / Math.sqrt(n) : NaN,
    cv: mean !== 0 && n > 1 ? (sampleSD / Math.abs(mean)) * 100 : NaN,
    geometricMean: allPositive ? Math.exp(sorted.reduce((s, v) => s + Math.log(v), 0) / n) : NaN,
    harmonicMean: allPositive ? n / sorted.reduce((s, v) => s + 1 / v, 0) : NaN,
    sorted,
    outliers: sorted.filter((v) => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr),
  };
}

/** Equal-width histogram bins (Sturges' rule for the bin count). */
export function histogram(sorted: number[], bins?: number): { from: number; to: number; count: number }[] {
  if (!sorted.length) return [];
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const k = Math.max(1, bins ?? Math.min(20, Math.ceil(Math.log2(sorted.length) + 1)));
  if (min === max) return [{ from: min, to: max, count: sorted.length }];
  const width = (max - min) / k;
  const out = Array.from({ length: k }, (_, i) => ({ from: min + i * width, to: min + (i + 1) * width, count: 0 }));
  for (const v of sorted) out[Math.min(k - 1, Math.floor((v - min) / width))].count++;
  return out;
}

/** Round for display without trailing zeros: 3.10000001 → "3.1". */
export function fmtStat(v: number, digits = 6): string {
  if (!Number.isFinite(v)) return "—";
  return String(Number(v.toFixed(digits)));
}
