import { describe, it, expect } from "vitest";
import { CITIES, DEFAULT_CITY_IDS, CITY_BY_ID } from "@/lib/world-clock/cities";
import {
  dayDelta, flagOf, formatOffset, hourBand, isValidZone, minutesUntilHour,
  normalize, offsetMinutes, placeFromId, zonedParts, zoneLabel,
} from "@/lib/world-clock/time";

// 2026-12-06 18:30:00 UTC, a Sunday
const AT = Date.UTC(2026, 11, 6, 18, 30, 0);

describe("city list", () => {
  it("has unique ids and valid zones", () => {
    const ids = new Set(CITIES.map((c) => c.id));
    expect(ids.size).toBe(CITIES.length);
    for (const c of CITIES) expect(isValidZone(c.tz), c.tz).toBe(true);
  });
  it("defaults start with Yerevan and exist", () => {
    expect(DEFAULT_CITY_IDS[0]).toBe("yerevan");
    for (const id of DEFAULT_CITY_IDS) expect(CITY_BY_ID[id]).toBeDefined();
  });
});

describe("zone math", () => {
  it("reads wall time and offsets", () => {
    expect(zonedParts("Asia/Yerevan", AT)).toMatchObject({ hour: 22, minute: 30, day: 6, weekday: 0 });
    expect(offsetMinutes("Asia/Yerevan", AT)).toBe(240);
    expect(offsetMinutes("Asia/Kathmandu", AT)).toBe(345);
    expect(offsetMinutes("America/Los_Angeles", AT)).toBe(-480);
    // DST: Los Angeles in July is UTC-7
    expect(offsetMinutes("America/Los_Angeles", Date.UTC(2026, 6, 1))).toBe(-420);
  });
  it("formats offsets", () => {
    expect(formatOffset(240)).toBe("UTC+4");
    expect(formatOffset(345)).toBe("UTC+5:45");
    expect(formatOffset(-210)).toBe("UTC-3:30");
    expect(formatOffset(0)).toBe("UTC");
  });
  it("knows when another city is on a different day", () => {
    expect(dayDelta("Asia/Tokyo", "Asia/Yerevan", AT)).toBe(1); // 03:30 Monday
    expect(dayDelta("America/Los_Angeles", "Asia/Yerevan", AT)).toBe(0);
    expect(dayDelta("Pacific/Honolulu", "Asia/Tokyo", AT)).toBe(-1);
  });
  it("finds the next time a city shows an hour", () => {
    expect(minutesUntilHour("Asia/Yerevan", AT, 23)).toBe(30);
    expect(minutesUntilHour("Asia/Yerevan", AT, 9)).toBe(10 * 60 + 30);
    expect(minutesUntilHour("Asia/Yerevan", Date.UTC(2026, 11, 6, 5, 0), 9)).toBe(0);
  });
  it("bands hours like the legend", () => {
    expect(hourBand(3, 1)).toBe("night");
    expect(hourBand(10, 1)).toBe("business");
    expect(hourBand(10, 6)).toBe("day");
    expect(hourBand(19, 2)).toBe("day");
    expect(hourBand(20, 2)).toBe("night");
  });
});

describe("helpers", () => {
  it("resolves saved ids", () => {
    expect(placeFromId("yerevan")?.tz).toBe("Asia/Yerevan");
    expect(placeFromId("tz:Europe/Andorra")?.tz).toBe("Europe/Andorra");
    expect(placeFromId("tz:Mars/Olympus")).toBeNull();
    expect(placeFromId("atlantis")).toBeNull();
  });
  it("labels, normalizes, flags", () => {
    expect(zoneLabel("America/Argentina/Buenos_Aires")).toBe("Buenos Aires");
    expect(normalize("São Paulo")).toBe("sao paulo");
    expect(flagOf("AM")).toBe("🇦🇲");
    expect(flagOf("")).toBe("🌐");
  });
});

describe("Armenian names", () => {
  it("covers every city's country and formats dates", async () => {
    const { HY_COUNTRIES, hyDate } = await import("@/lib/world-clock/hy");
    for (const c of CITIES) if (c.cc) expect(HY_COUNTRIES[c.cc], c.cc).toBeTruthy();
    expect(hyDate(zonedParts("Asia/Tokyo", AT))).toBe("երկուշաբթի, 7 դեկտեմբերի");
  });
});
