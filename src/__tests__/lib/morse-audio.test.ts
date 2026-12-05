import { describe, it, expect } from "vitest";
import { morseTimeline } from "@/lib/morse-audio";

describe("morseTimeline", () => {
  it("uses standard dot/dash/gap lengths", () => {
    // "ET" = ". -" → dot(1) gap(3) dash(3) = 7 units; unit = 1.2/12 = 0.1 s
    const { beeps, total } = morseTimeline(". -", 12);
    expect(beeps).toHaveLength(2);
    expect(beeps[0]).toEqual({ start: 0, duration: expect.closeTo(0.1) });
    expect(beeps[1].start).toBeCloseTo(0.4);
    expect(beeps[1].duration).toBeCloseTo(0.3);
    expect(total).toBeCloseTo(0.7);
  });

  it("puts a 7-unit gap between words", () => {
    const { beeps } = morseTimeline(". / .", 12);
    expect(beeps[1].start).toBeCloseTo(0.8);
  });

  it("ignores junk and empty input", () => {
    expect(morseTimeline("").beeps).toHaveLength(0);
    expect(morseTimeline("?? x").beeps).toHaveLength(0);
  });
});
