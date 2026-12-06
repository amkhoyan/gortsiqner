import { describe, it, expect } from "vitest";
import { formatPercentResult } from "@/lib/calc/percentage-format";

describe("formatPercentResult", () => {
  it("keeps small results instead of rounding them to 0", () => {
    expect(formatPercentResult((0.05 / 100) * 0.05)).toBe("0.000025");
    expect(formatPercentResult(0.000000123456789)).toBe("0.000000123457");
    expect(formatPercentResult(-0.0005)).toBe("-0.0005");
  });

  it("keeps the old shape for normal values", () => {
    expect(formatPercentResult(50)).toBe("50");
    expect(formatPercentResult(33.333333)).toBe("33.3333");
    expect(formatPercentResult(0.1 + 0.2)).toBe("0.3");
    expect(formatPercentResult(12.5)).toBe("12.5");
    expect(formatPercentResult(Infinity)).toBe("—");
  });
});
