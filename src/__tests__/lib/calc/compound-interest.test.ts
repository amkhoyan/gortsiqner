import { describe, it, expect } from "vitest";
import { simulate, effectiveRate, contributionForGoal, type CompoundInput } from "@/lib/calc/compound-interest";

const base: CompoundInput = {
  principal: 1000,
  annualRate: 12,
  months: 12,
  compounding: 12,
  contribution: 0,
  contributionFrequency: "none",
  contributeAtStart: false,
  taxRate: 0,
};

describe("simulate", () => {
  it("matches the closed formula for monthly compounding", () => {
    const r = simulate(base);
    expect(r.finalBalance).toBeCloseTo(1000 * 1.01 ** 12, 6);
  });
  it("yearly compounding is simple interest within a year", () => {
    expect(simulate({ ...base, compounding: 1 }).finalBalance).toBeCloseTo(1120, 6);
    expect(simulate({ ...base, compounding: 1, months: 24 }).finalBalance).toBeCloseTo(1254.4, 6);
  });
  it("withholds tax on interest", () => {
    const r = simulate({ ...base, compounding: 1, taxRate: 10 });
    expect(r.totalTax).toBeCloseTo(12, 6);
    expect(r.finalBalance).toBeCloseTo(1108, 6);
  });
  it("adds contributions and builds yearly rows", () => {
    const r = simulate({ ...base, principal: 0, annualRate: 0, months: 30, contribution: 100, contributionFrequency: "monthly" });
    expect(r.finalBalance).toBe(3000);
    expect(r.rows).toHaveLength(3);
    expect(r.rows[2].months).toBe(6);
  });
  it("start-of-period top-ups earn more", () => {
    const end = simulate({ ...base, contribution: 100, contributionFrequency: "monthly" }).finalBalance;
    const start = simulate({ ...base, contribution: 100, contributionFrequency: "monthly", contributeAtStart: true }).finalBalance;
    expect(start).toBeGreaterThan(end);
  });
});

describe("helpers", () => {
  it("effective rate", () => {
    expect(effectiveRate(12, 12)).toBeCloseTo(12.6825, 3);
    expect(effectiveRate(10, 1)).toBeCloseTo(10, 9);
  });
  it("finds the monthly top-up for a goal", () => {
    const c = contributionForGoal(1200, { ...base, principal: 0, annualRate: 0, contributeAtStart: false, taxRate: 0 })!;
    expect(c).toBeCloseTo(100, 4);
  });
});
