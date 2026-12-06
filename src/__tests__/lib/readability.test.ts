import { describe, it, expect } from "vitest";
import { readability, countSyllables } from "@/lib/readability";

describe("readability", () => {
  it("counts syllables roughly", () => {
    expect(countSyllables("cat")).toBe(1);
    expect(countSyllables("table")).toBe(2);
    expect(countSyllables("readability")).toBeGreaterThanOrEqual(4);
  });

  it("scores simple English as easy and dense English as hard", () => {
    const easy = readability("The cat sat on the mat. It was a good day. We had fun.")!;
    const hard = readability(
      "Notwithstanding considerable institutional reluctance, comprehensive organizational restructuring necessitates multidimensional stakeholder consultation.",
    )!;
    expect(easy.flesch!).toBeGreaterThan(80);
    expect(hard.flesch!).toBeLessThan(30);
    expect(hard.level).toBe("veryHard");
  });

  it("gives no Flesch score for non-English scripts but still counts sentence length", () => {
    const r = readability("Բարեւ ձեզ։ Ինչպե՞ս եք։")!;
    expect(r.flesch).toBeNull();
    expect(r.wordsPerSentence).toBe(2);
  });

  it("returns null for empty text", () => {
    expect(readability("   ")).toBeNull();
  });
});
