/**
 * Result formatting for the Percentage Calculator.
 *
 * Values of 1 and up keep up to 4 decimals. Smaller values keep 6 significant
 * digits instead, so 0.05% of 0.05 shows 0.000025 rather than rounding to 0.
 * Never uses exponent notation.
 */
export function formatPercentResult(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (Number.isInteger(n)) return n.toString();
  const abs = Math.abs(n);
  if (abs >= 1) return n.toFixed(4).replace(/\.?0+$/, "");
  const rounded = Number(n.toPrecision(6));
  if (rounded === 0) return "0";
  return rounded.toLocaleString("en-US", { maximumFractionDigits: 20, useGrouping: false });
}
