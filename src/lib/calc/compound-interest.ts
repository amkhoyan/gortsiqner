/**
 * Savings / deposit growth with compound interest and regular top-ups.
 *
 * Simulated month by month, the way banks accrue deposits: interest accrues
 * on the balance each month and is added to the balance (capitalised) every
 * compounding period. "Daily" compounding uses the equivalent monthly rate.
 * An optional tax is withheld from each interest payment.
 */

export type Compounding = 1 | 2 | 4 | 12 | 365;
export type ContributionFrequency = "none" | "monthly" | "quarterly" | "yearly";

export interface CompoundInput {
  principal: number;
  /** Nominal annual rate, percent. */
  annualRate: number;
  /** Total length in months. */
  months: number;
  compounding: Compounding;
  contribution: number;
  contributionFrequency: ContributionFrequency;
  /** Top-ups at the start of each period (true) or at its end (false). */
  contributeAtStart: boolean;
  /** Tax withheld from interest, percent (0 for none). */
  taxRate: number;
}

export interface YearRow {
  year: number;
  /** Months covered (12 except possibly the last row). */
  months: number;
  contributions: number;
  interest: number;
  tax: number;
  endBalance: number;
}

export interface CompoundResult {
  finalBalance: number;
  totalContributions: number;
  /** Principal plus every top-up. */
  totalInvested: number;
  /** Interest after tax. */
  totalInterest: number;
  totalTax: number;
  /** Effective annual rate before tax, percent. */
  effectiveAnnualRate: number;
  rows: YearRow[];
}

const STEP: Record<Exclude<ContributionFrequency, "none">, number> = { monthly: 1, quarterly: 3, yearly: 12 };

export function effectiveRate(annualRate: number, compounding: Compounding): number {
  const r = annualRate / 100;
  return ((1 + r / compounding) ** compounding - 1) * 100;
}

export function simulate(input: CompoundInput): CompoundResult {
  const months = Math.max(0, Math.round(input.months));
  const r = input.annualRate / 100;
  const tax = Math.min(100, Math.max(0, input.taxRate)) / 100;
  const daily = input.compounding === 365;
  // Months between interest payments (daily: every month, at the equivalent rate).
  const creditEvery = daily ? 1 : 12 / input.compounding;
  const monthlyRate = daily ? (1 + r / 365) ** (365 / 12) - 1 : r / 12;
  const step = input.contributionFrequency === "none" ? 0 : STEP[input.contributionFrequency];

  let balance = input.principal;
  let accrued = 0;
  let totalContrib = 0;
  let totalInterest = 0;
  let totalTax = 0;
  const rows: YearRow[] = [];
  let row: YearRow = { year: 1, months: 0, contributions: 0, interest: 0, tax: 0, endBalance: balance };

  for (let m = 1; m <= months; m++) {
    const due = step > 0 && (input.contributeAtStart ? (m - 1) % step === 0 : m % step === 0);
    if (due && input.contributeAtStart) {
      balance += input.contribution;
      totalContrib += input.contribution;
      row.contributions += input.contribution;
    }
    accrued += balance * monthlyRate;
    if (m % creditEvery === 0 || m === months) {
      const t = accrued * tax;
      balance += accrued - t;
      totalInterest += accrued - t;
      totalTax += t;
      row.interest += accrued - t;
      row.tax += t;
      accrued = 0;
    }
    if (due && !input.contributeAtStart) {
      balance += input.contribution;
      totalContrib += input.contribution;
      row.contributions += input.contribution;
    }
    row.months++;
    if (m % 12 === 0 || m === months) {
      row.endBalance = balance;
      rows.push(row);
      row = { year: row.year + 1, months: 0, contributions: 0, interest: 0, tax: 0, endBalance: balance };
    }
  }

  return {
    finalBalance: balance,
    totalContributions: totalContrib,
    totalInvested: input.principal + totalContrib,
    totalInterest,
    totalTax,
    effectiveAnnualRate: effectiveRate(input.annualRate, input.compounding),
    rows,
  };
}

/** Monthly top-up needed to reach `target` (binary search on the simulation). */
export function contributionForGoal(target: number, base: Omit<CompoundInput, "contribution" | "contributionFrequency">): number | null {
  const at = (c: number) => simulate({ ...base, contribution: c, contributionFrequency: "monthly" }).finalBalance;
  if (base.months <= 0) return null;
  if (at(0) >= target) return 0;
  let lo = 0;
  let hi = Math.max(1, target);
  while (at(hi) < target) {
    hi *= 2;
    if (hi > 1e15) return null;
  }
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (at(mid) >= target) hi = mid;
    else lo = mid;
  }
  return hi;
}
