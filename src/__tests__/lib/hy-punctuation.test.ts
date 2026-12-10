import { describe, expect, it } from "vitest";
import { fixArmenianPunctuation as fix } from "@/lib/hy-punctuation";

describe("fixArmenianPunctuation", () => {
  it("puts ՞ on the question word and ends with ։", () => {
    expect(fix("Բարև! Որտեղ է մոտակա դեղատունը?")).toBe("Բարև՜։ Որտե՞ղ է մոտակա դեղատունը։");
  });

  it("handles ու, single-syllable and inflected question words", () => {
    expect(fix("Ինչու ես ուշացել?")).toBe("Ինչո՞ւ ես ուշացել։");
    expect(fix("Ով է նա?")).toBe("Ո՞վ է նա։");
    expect(fix("Ում հետ ես?")).toBe("Ո՞ւմ հետ ես։");
    expect(fix("Որտեղից եք?")).toBe("Որտեղի՞ց եք։");
    expect(fix("Ինչ է սա?")).toBe("Ի՞նչ է սա։");
  });

  it("marks the word before a trailing auxiliary in yes/no questions", () => {
    expect(fix("Դու գալիս ես?")).toBe("Դու գալի՞ս ես։");
  });

  it("skips a final article when finding the stressed vowel", () => {
    expect(fix("Սա դեղատունը?")).toBe("Սա դեղատո՞ւնը։");
  });

  it("turns Latin . and : into ։", () => {
    expect(fix("Բարև: Ես այստեղ եմ.")).toBe("Բարև։ Ես այստեղ եմ։");
  });

  it("leaves correct text, decimals and non-Armenian text alone", () => {
    expect(fix("Որտե՞ղ է։")).toBe("Որտե՞ղ է։");
    expect(fix("Գինը 3.5 դրամ է.")).toBe("Գինը 3.5 դրամ է։");
    expect(fix("Hello! Where?")).toBe("Hello! Where?");
  });
});
