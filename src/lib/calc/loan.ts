/**
 * Loan maths for the Loan Calculator. The term is always a number of months
 * here; the UI converts years to months before calling, so the two units can
 * never be mixed up again (the old version labelled the field "months" but
 * multiplied it by 12).
 */

export type LoanMethod = "annuity" | "differentiated";
export type TermUnit = "months" | "years";
export type LoanCurrency = "AMD" | "USD" | "EUR" | "RUB";

export const LOAN_CURRENCIES: LoanCurrency[] = ["AMD", "USD", "EUR", "RUB"];

export interface AmortizationRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface LoanResult {
  /** First month's payment (equal to every payment for annuity loans). */
  firstPayment: number;
  /** Last month's payment (smaller than the first for differentiated loans). */
  lastPayment: number;
  totalPayment: number;
  totalInterest: number;
  schedule: AmortizationRow[];
}

/** Whole months for a term typed in the given unit; 0 if invalid. */
export function termToMonths(value: number, unit: TermUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(unit === "years" ? value * 12 : value);
}

/** Terms from 1 to 600 months (50 years) are accepted. */
export function calculateLoan(
  principal: number,
  annualRatePct: number,
  months: number,
  method: LoanMethod = "annuity",
): LoanResult | null {
  if (!(principal > 0) || !(annualRatePct >= 0) || !(months >= 1) || months > 600) return null;
  const n = Math.round(months);
  const r = annualRatePct / 100 / 12;
  const schedule: AmortizationRow[] = [];
  let balance = principal;

  if (method === "differentiated") {
    const fixedPrincipal = principal / n;
    for (let i = 1; i <= n; i++) {
      const interest = balance * r;
      const prin = i === n ? balance : fixedPrincipal;
      balance -= prin;
      schedule.push({ month: i, payment: prin + interest, principal: prin, interest, balance: Math.max(0, balance) });
    }
  } else {
    const payment = r === 0 ? principal / n : (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    for (let i = 1; i <= n; i++) {
      const interest = balance * r;
      // The last row clears any rounding remainder.
      const prin = i === n ? balance : Math.min(payment - interest, balance);
      balance -= prin;
      schedule.push({ month: i, payment: prin + interest, principal: prin, interest, balance: Math.max(0, balance) });
    }
  }

  const totalPayment = schedule.reduce((s, row) => s + row.payment, 0);
  return {
    firstPayment: schedule[0].payment,
    lastPayment: schedule[schedule.length - 1].payment,
    totalPayment,
    totalInterest: totalPayment - principal,
    schedule,
  };
}

/** Default currency for a UI locale: dram on the Armenian site. */
export function defaultCurrency(locale: string): LoanCurrency {
  if (locale.startsWith("hy")) return "AMD";
  if (locale === "ru") return "RUB";
  return "USD";
}

/**
 * Fixed money format ("888 489 ֏", "$888.49"). Not Intl, whose output
 * differs between the build server and browsers and breaks hydration.
 */
export function formatMoney(value: number, currency: LoanCurrency): string {
  const decimals = currency === "AMD" ? 0 : 2;
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, frac] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (frac ? "." + frac : "");
  const sign = value < 0 ? "-" : "";
  switch (currency) {
    case "AMD":
      return `${sign}${grouped} ֏`;
    case "RUB":
      return `${sign}${grouped} ₽`;
    case "EUR":
      return `${sign}€${grouped}`;
    default:
      return `${sign}$${grouped}`;
  }
}
