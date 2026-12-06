import { describe, expect, it } from "vitest";
import {
  coverCrop,
  listItems,
  moveItem,
  normalizeDeck,
  panoramaCrop,
  parseRuns,
  sampleDeck,
  slideFileName,
  wrapText,
} from "@/lib/carousel/carousel";

const SAMPLE = {
  kicker: "Guide",
  title: "Title",
  subtitle: "Sub",
  tipTitle: "Tip",
  tipBody: "Body",
  listTitle: "List",
  listBody: "a\nb",
  quote: "Q",
  quoteAuthor: "A",
  ctaTitle: "C",
  ctaBody: "D",
};

// Every character is 10px wide, a space too.
const measure = (s: string) => s.length * 10;

describe("parseRuns", () => {
  it("marks *starred* words as accent", () => {
    expect(parseRuns("5 tips for *better* posts")).toEqual([
      { text: "5 tips for ", accent: false },
      { text: "better", accent: true },
      { text: " posts", accent: false },
    ]);
  });
  it("keeps an unmatched star as text", () => {
    expect(parseRuns("5 * 3")).toEqual([{ text: "5 * 3", accent: false }]);
  });
  it("works with Armenian", () => {
    expect(parseRuns("*Օգտակա՞ր* էր").map((r) => r.accent)).toEqual([true, false]);
  });
});

describe("wrapText", () => {
  it("wraps at word boundaries", () => {
    const lines = wrapText("aaa bbb ccc", 75, measure);
    expect(lines.map((l) => l.map((w) => w.text).join(" "))).toEqual(["aaa bbb", "ccc"]);
    expect(lines[1][0].space).toBe(false);
  });
  it("keeps hard line breaks and blank lines", () => {
    expect(wrapText("a\n\nb", 1000, measure)).toHaveLength(3);
  });
  it("puts an over-long word on its own line", () => {
    const lines = wrapText("hi supercalifragilistic yo", 60, measure);
    expect(lines.map((l) => l.map((w) => w.text).join(" "))).toEqual(["hi", "supercalifragilistic", "yo"]);
  });
  it("does not split an accent run glued to punctuation", () => {
    const lines = wrapText("*Hi*, there", 1000, measure);
    expect(lines[0].map((w) => [w.text, w.space])).toEqual([
      ["Hi", false],
      [",", false],
      ["there", true],
    ]);
  });
});

describe("listItems", () => {
  it("strips bullets and numbers but keeps accent stars", () => {
    expect(listItems("- one\n2. two\n\n* three\n*Bold* four")).toEqual(["one", "two", "three", "*Bold* four"]);
  });
});

describe("panoramaCrop", () => {
  it("splits a 3:1.25 image into exact neighbouring windows", () => {
    const a = panoramaCrop(3240, 1350, 1080, 1350, 3, 0);
    const b = panoramaCrop(3240, 1350, 1080, 1350, 3, 1);
    expect(a).toEqual({ sx: 0, sy: 0, sw: 1080, sh: 1350 });
    expect(b.sx).toBe(a.sx + a.sw);
  });
  it("centre-crops when the image is taller than the strip", () => {
    const c = panoramaCrop(2000, 2000, 1080, 1350, 2, 0);
    expect(c.sw * 2).toBeCloseTo(2000);
    expect(c.sy).toBeGreaterThan(0);
  });
});

describe("coverCrop", () => {
  it("crops the sides of a wide image", () => {
    const c = coverCrop(2000, 1000, 1000, 1000);
    expect(c).toEqual({ sx: 500, sy: 0, sw: 1000, sh: 1000 });
  });
});

describe("deck helpers", () => {
  it("normalizes junk back to safe values", () => {
    const fb = sampleDeck(SAMPLE);
    const d = normalizeDeck(
      { format: "wide", theme: { bg: "red", font: "comic" }, slides: [{ layout: "nope", title: 5, overlay: 500 }], textScale: 999 },
      fb,
    );
    expect(d.format).toBe("portrait");
    expect(d.theme.bg).toBe(fb.theme.bg);
    expect(d.theme.font).toBe(fb.theme.font);
    expect(d.slides[0]).toMatchObject({ layout: "text", title: "", overlay: 80, imageId: null });
    expect(d.textScale).toBe(130);
    expect(normalizeDeck(null, fb)).toBe(fb);
  });
  it("moves items and names files in order", () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
    expect(slideFileName(0, 5)).toBe("carousel-01.png");
    expect(slideFileName(9, 120)).toBe("carousel-010.png");
  });
});
