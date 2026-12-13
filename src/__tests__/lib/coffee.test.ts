import { describe, it, expect } from "vitest";
import { coffeeFor, waterFor, beverageFor, recipe, currentStepIndex, formatClock } from "@/lib/coffee/brew";
import { surjAmounts, firstRiseWindow } from "@/lib/coffee/surj";
import {
  levelAt,
  remainingFrom,
  nextBedtime,
  timeBelow,
  lastCupTime,
  parseData as parseCaffeine,
  totalForDay,
  hhmmToMinutes,
  DEFAULT_SETTINGS,
  type CaffeineEntry,
} from "@/lib/coffee/caffeine";
import { computeCost, DEFAULTS } from "@/lib/coffee/cost";
import { blankNote, overall, parseData as parseTasting, mergeNotes } from "@/lib/coffee/tasting";
import { readCup, hashString } from "@/lib/coffee/fortune";

const H = 3_600_000;

describe("brew ratio", () => {
  it("converts both ways", () => {
    expect(waterFor(15, 16)).toBe(240);
    expect(coffeeFor(500, 15)).toBe(33.3);
    expect(waterFor(0, 16)).toBe(0);
  });
  it("estimates the cup after grounds retention", () => {
    expect(beverageFor("v60", 15, 250)).toBe(220);
    expect(beverageFor("espresso", 18, 36)).toBe(36);
  });
  it("scales the V60 recipe and finds the current step", () => {
    const steps = recipe("v60", 15, 250);
    expect(steps[0]).toMatchObject({ key: "bloom", water: 30 });
    expect(steps[2].water).toBe(250);
    expect(currentStepIndex(steps, 0)).toBe(0);
    expect(currentStepIndex(steps, 50)).toBe(1);
    expect(currentStepIndex(steps, 999)).toBe(steps.length - 1);
    expect(formatClock(185)).toBe("3:05");
  });
});

describe("surj", () => {
  it("scales with cups and strength", () => {
    const a = surjAmounts(2, "standard", "regular", "medium");
    expect(a.coffeeG).toBe(14);
    expect(a.waterMl).toBe(160);
    expect(a.sugarTsp).toBe(2);
    expect(a.minJazzveMl).toBeGreaterThanOrEqual(240);
    expect(surjAmounts(1, "standard", "regular", "none").sugarTsp).toBe(0);
    expect(surjAmounts(99, "small", "mild", "none").waterMl).toBe(8 * 65);
  });
  it("gives a later rise window for more water", () => {
    expect(firstRiseWindow(300)[0]).toBeGreaterThan(firstRiseWindow(75)[0]);
  });
});

describe("caffeine", () => {
  const t0 = new Date(2026, 11, 11, 9, 0).getTime();
  const cup: CaffeineEntry = { id: "a", t: t0, mg: 100, drink: "filter" };
  it("rises during absorption then halves every half-life", () => {
    expect(remainingFrom(cup, t0, 5)).toBe(0);
    const peak = remainingFrom(cup, t0 + 0.75 * H, 5);
    expect(peak).toBeGreaterThan(90);
    const later = remainingFrom(cup, t0 + 0.75 * H + 5 * H, 5);
    expect(later / peak).toBeCloseTo(0.5, 2);
  });
  it("sums entries", () => {
    expect(levelAt([cup, { ...cup, id: "b" }], t0 + 2 * H, 5)).toBeCloseTo(2 * remainingFrom(cup, t0 + 2 * H, 5));
    expect(totalForDay([cup], t0)).toBe(100);
  });
  it("finds the next bedtime", () => {
    const noon = new Date(2026, 11, 11, 12, 0).getTime();
    expect(new Date(nextBedtime(noon, 23 * 60)).getHours()).toBe(23);
    const late = new Date(2026, 11, 11, 23, 30).getTime();
    expect(nextBedtime(late, 23 * 60) - late).toBeGreaterThan(20 * H);
    const n = nextBedtime(noon, 30);
    expect(new Date(n).getDate()).toBe(12);
  });
  it("finds when the level drops below a threshold", () => {
    const t = timeBelow([cup], t0, 50, 5)!;
    expect(t).toBeGreaterThan(t0 + 5 * H);
    expect(t).toBeLessThan(t0 + 6.5 * H);
  });
  it("suggests a last cup time", () => {
    const noon = new Date(2026, 11, 11, 12, 0).getTime();
    const last = lastCupTime([], noon, 95, DEFAULT_SETTINGS)!;
    expect(last).toBeGreaterThan(noon);
    expect(last).toBeLessThan(nextBedtime(noon, DEFAULT_SETTINGS.bedtime));
    expect(lastCupTime([], noon, 2000, DEFAULT_SETTINGS)).toBeNull();
  });
  it("parses stored data defensively", () => {
    expect(parseCaffeine("not json").entries).toEqual([]);
    const d = parseCaffeine(JSON.stringify({ entries: [{ t: 1, mg: 5 }, { t: 2, mg: -1 }], settings: { halfLifeH: 99 } }));
    expect(d.entries).toHaveLength(1);
    expect(d.settings.halfLifeH).toBe(5);
    expect(hhmmToMinutes("23:15")).toBe(1395);
    expect(hhmmToMinutes("25:00")).toBeNull();
  });
});

describe("cost", () => {
  it("compares café and home", () => {
    const r = computeCost({ ...DEFAULTS.AMD, cupsPerDay: 1, daysPerWeek: 7 });
    expect(r.homePerCup).toBeCloseTo((5000 / 250) * 15 + 100);
    expect(r.cupsPerMonth).toBeCloseTo(365 / 12, 0);
    expect(r.saveMonth).toBeGreaterThan(0);
    expect(r.breakEvenCups).toBe(Math.ceil(30000 / (1200 - 400)));
  });
  it("has no break-even when home costs more", () => {
    expect(computeCost({ ...DEFAULTS.USD, cafePrice: 0.1 }).breakEvenCups).toBeNull();
  });
});

describe("tasting", () => {
  it("averages scores and round-trips notes", () => {
    const n = { ...blankNote(), name: "Yirgacheffe", flavors: ["fruity.citrus", "bogus.x"] };
    expect(overall(n)).toBe(7);
    const parsed = parseTasting(JSON.stringify({ notes: [n] }));
    expect(parsed.notes[0].flavors).toEqual(["fruity.citrus"]);
    const [merged, added] = mergeNotes({ v: 1, notes: [] }, parsed);
    expect(added).toBe(1);
    expect(mergeNotes(merged, parsed)[1]).toBe(0);
  });
});

describe("fortune", () => {
  it("is deterministic per seed with three distinct symbols", () => {
    const a = readCup(hashString("Aram"));
    const b = readCup(hashString("Aram"));
    expect(a).toEqual(b);
    expect(new Set(a.symbols.map((s) => s.id)).size).toBe(3);
    expect(a.symbols.map((s) => s.place)).toEqual(["rim", "middle", "bottom"]);
  });
});
