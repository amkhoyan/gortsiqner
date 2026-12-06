import { describe, expect, it } from "vitest";
import { calculateLoan, defaultCurrency, formatMoney, termToMonths } from "@/lib/calc/loan";

describe("loan calculator", () => {
  it("12 months at 12% on 10 000 pays about 888.49 a month (bug report)", () => {
    const r = calculateLoan(10000, 12, termToMonths(12, "months"))!;
    expect(r.firstPayment).toBeCloseTo(888.49, 2);
    expect(r.schedule).toHaveLength(12);
    expect(r.schedule[11].balance).toBeCloseTo(0, 6);
    expect(r.totalInterest).toBeCloseTo(661.85, 1);
  });

  it("treats a term in years as 12 months each", () => {
    expect(termToMonths(3, "years")).toBe(36);
    expect(termToMonths(1.5, "years")).toBe(18);
    expect(termToMonths(36, "months")).toBe(36);
    expect(termToMonths(0, "months")).toBe(0);
    const r = calculateLoan(10000, 12, termToMonths(12, "years"))!;
    expect(r.firstPayment).toBeCloseTo(131.34, 2);
  });

  it("handles a zero rate", () => {
    const r = calculateLoan(1200, 0, 12)!;
    expect(r.firstPayment).toBe(100);
    expect(r.totalInterest).toBeCloseTo(0, 9);
  });

  it("differentiated: equal principal, falling payments, less interest", () => {
    const d = calculateLoan(12000, 12, 12, "differentiated")!;
    const a = calculateLoan(12000, 12, 12, "annuity")!;
    expect(d.schedule[0].principal).toBeCloseTo(1000, 9);
    expect(d.firstPayment).toBeCloseTo(1120, 6);
    expect(d.lastPayment).toBeCloseTo(1010, 6);
    expect(d.totalInterest).toBeCloseTo(780, 6);
    expect(d.totalInterest).toBeLessThan(a.totalInterest);
  });

  it("rejects bad input", () => {
    expect(calculateLoan(0, 5, 12)).toBeNull();
    expect(calculateLoan(1000, -1, 12)).toBeNull();
    expect(calculateLoan(1000, 5, 0)).toBeNull();
    expect(calculateLoan(1000, 5, 601)).toBeNull();
  });

  it("formats money per currency", () => {
    expect(formatMoney(888488.5, "AMD")).toBe("888 489 ֏");
    expect(formatMoney(888.488, "USD")).toBe("$888.49");
    expect(formatMoney(1234567.5, "EUR")).toBe("€1 234 567.50");
    expect(formatMoney(10, "RUB")).toBe("10.00 ₽");
    expect(defaultCurrency("hy")).toBe("AMD");
    expect(defaultCurrency("hy-x-armglish")).toBe("AMD");
    expect(defaultCurrency("en")).toBe("USD");
  });
});
