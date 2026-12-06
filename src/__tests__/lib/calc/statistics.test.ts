import { describe, it, expect } from "vitest";
import { describe as stats, parseNumbers, percentile, histogram, fmtStat } from "@/lib/calc/statistics";

describe("parseNumbers", () => {
  it("splits lists", () => {
    expect(parseNumbers("1,2,3").values).toEqual([1, 2, 3]);
    expect(parseNumbers("1 2\n3;4").values).toEqual([1, 2, 3, 4]);
    expect(parseNumbers("3,5\n4,25").values).toEqual([3.5, 4.25]);
    expect(parseNumbers("1, 2, 3").values).toEqual([1, 2, 3]);
    expect(parseNumbers("-1.5 1e3").values).toEqual([-1.5, 1000]);
  });
  it("reports junk", () => {
    expect(parseNumbers("1 x 2").rejected).toEqual(["x"]);
  });
});

describe("describe", () => {
  it("computes a known sample", () => {
    const s = stats([2, 4, 4, 4, 5, 5, 7, 9])!;
    expect(s.mean).toBe(5);
    expect(s.median).toBe(4.5);
    expect(s.modes).toEqual([4]);
    expect(s.populationSD).toBe(2);
    expect(s.sampleSD).toBeCloseTo(2.13809, 4);
    expect(s.range).toBe(7);
    expect(s.q1).toBe(4);
    expect(s.q3).toBe(5.5);
  });
  it("finds outliers and no-mode", () => {
    const s = stats([1, 2, 3, 4, 100])!;
    expect(s.outliers).toEqual([100]);
    expect(s.modes).toEqual([]);
    expect(s.geometricMean).toBeCloseTo(4.7, 1);
  });
  it("percentile matches PERCENTILE.INC", () => {
    expect(percentile([1, 2, 3, 4], 90)).toBeCloseTo(3.7);
  });
  it("histogram covers all values", () => {
    const h = histogram([1, 2, 2, 3, 9]);
    expect(h.reduce((a, b) => a + b.count, 0)).toBe(5);
  });
  it("formats", () => {
    expect(fmtStat(0.1 + 0.2)).toBe("0.3");
    expect(fmtStat(NaN)).toBe("—");
  });
});
