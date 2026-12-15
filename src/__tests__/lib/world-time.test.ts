import { describe, it, expect } from "vitest";
import { CITIES } from "@/lib/world-time/cities";
import {
  alignedHours,
  dayDelta,
  flagEmoji,
  formatDiff,
  formatOffset,
  isValidTimeZone,
  offsetMinutes,
  placeKeyForZone,
  resolvePlace,
  searchPlaces,
  startOfZonedDay,
  zonedParts,
} from "@/lib/world-time/time";

const WINTER = new Date("2026-01-15T12:00:00Z");
const SUMMER = new Date("2026-07-15T12:00:00Z");

describe("offsets", () => {
  it("knows fixed and DST zones", () => {
    expect(offsetMinutes("Asia/Yerevan", WINTER)).toBe(240);
    expect(offsetMinutes("Asia/Yerevan", SUMMER)).toBe(240);
    expect(offsetMinutes("America/New_York", WINTER)).toBe(-300);
    expect(offsetMinutes("America/New_York", SUMMER)).toBe(-240);
    expect(offsetMinutes("Asia/Kathmandu", WINTER)).toBe(345);
    expect(offsetMinutes("UTC", WINTER)).toBe(0);
  });

  it("formats offsets and differences", () => {
    expect(formatOffset(240)).toBe("UTC+4");
    expect(formatOffset(345)).toBe("UTC+5:45");
    expect(formatOffset(-210)).toBe("UTC-3:30");
    expect(formatOffset(0)).toBe("UTC");
    expect(formatDiff(-540)).toBe("-9");
    expect(formatDiff(90)).toBe("+1:30");
    expect(formatDiff(0)).toBe("0");
  });
});

describe("zonedParts / dayDelta", () => {
  it("reads wall-clock time in a zone", () => {
    const p = zonedParts("Asia/Yerevan", new Date("2026-03-01T22:30:00Z"));
    expect(p).toMatchObject({ year: 2026, month: 3, day: 2, hour: 2, minute: 30 });
  });

  it("says when another city is a day ahead or behind", () => {
    const late = new Date("2026-03-01T22:30:00Z"); // 02:30 Mar 2 in Yerevan
    expect(dayDelta("Asia/Yerevan", "America/Los_Angeles", late)).toBe(1);
    expect(dayDelta("America/Los_Angeles", "Asia/Yerevan", late)).toBe(-1);
    expect(dayDelta("Europe/Paris", "Europe/Berlin", late)).toBe(0);
  });
});

describe("startOfZonedDay / alignedHours", () => {
  it("finds local midnight, also on a DST day", () => {
    expect(startOfZonedDay("Asia/Yerevan", WINTER).toISOString()).toBe("2026-01-14T20:00:00.000Z");
    // US DST starts 2026-03-08 at 02:00; midnight is still UTC-5.
    expect(startOfZonedDay("America/New_York", new Date("2026-03-08T18:00:00Z")).toISOString()).toBe(
      "2026-03-08T05:00:00.000Z",
    );
  });

  it("lines up another city's hours against the reference day", () => {
    const cells = alignedHours("America/New_York", "Asia/Yerevan", WINTER);
    expect(cells).toHaveLength(24);
    expect(cells[0].hour).toBe(15); // Yerevan 00:00 = New York 15:00 the day before
    expect(cells[9].hour).toBe(0);
    expect(cells[9].newDay).toBe(true);
    expect(cells[18].kind).toBe("work"); // 09:00 in New York
    const kat = alignedHours("Asia/Kathmandu", "Asia/Yerevan", WINTER);
    expect(kat[0]).toMatchObject({ hour: 1, minute: 45 });
  });
});

describe("places", () => {
  it("has valid, unique curated cities", () => {
    const ids = new Set<string>();
    for (const c of CITIES) {
      expect(isValidTimeZone(c.tz), c.tz).toBe(true);
      expect(ids.has(c.id), c.id).toBe(false);
      ids.add(c.id);
      expect(c.cc).toMatch(/^[A-Z]{2}$/);
    }
  });

  it("resolves curated ids and raw zones, rejects junk", () => {
    expect(resolvePlace("yerevan")?.tz).toBe("Asia/Yerevan");
    expect(resolvePlace("tz:Asia/Kabul")?.tz).toBe("Asia/Kabul");
    expect(resolvePlace("tz:Mars/Olympus")).toBeNull();
    expect(resolvePlace("atlantis")).toBeNull();
    expect(placeKeyForZone("Asia/Yerevan")).toBe("yerevan");
    expect(placeKeyForZone("Asia/Kabul")).toBe("tz:Asia/Kabul");
  });

  it("searches in English, Russian and Armenian, then raw zones", () => {
    const zones = ["Asia/Yerevan", "Asia/Kabul", "America/Argentina/Cordoba"];
    expect(searchPlaces("yer", zones)[0].key).toBe("yerevan");
    expect(searchPlaces("Ерев", zones)[0].key).toBe("yerevan");
    expect(searchPlaces("Երև", zones)[0].key).toBe("yerevan");
    expect(searchPlaces("glend", zones)[0].key).toBe("glendale");
    expect(searchPlaces("sao paulo", zones)[0].key).toBe("sao-paulo");
    expect(searchPlaces("kabul", zones).map((h) => h.key)).toEqual(["tz:Asia/Kabul"]);
    expect(searchPlaces("cordoba", zones)[0].key).toBe("tz:America/Argentina/Cordoba");
    expect(searchPlaces("   ", zones)).toEqual([]);
  });

  it("makes flags", () => {
    expect(flagEmoji("AM")).toBe("🇦🇲");
  });
});

describe("Armenian fallback", () => {
  it("formats short dates and relative days without ICU data", async () => {
    const { hyShortDate, hyRelativeDay, HY_COUNTRIES } = await import("@/lib/world-time/hy");
    expect(hyShortDate("Asia/Yerevan", new Date("2026-12-06T10:00:00Z"))).toBe("դեկ 6, կիր");
    expect(hyRelativeDay(1)).toBe("վաղը");
    expect(hyRelativeDay(-1)).toBe("երեկ");
    for (const c of CITIES) expect(HY_COUNTRIES[c.cc], c.cc).toBeTruthy();
  });
});
