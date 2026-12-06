import { describe, it, expect } from "vitest";
import { addCalendar, addWorkingDays, armeniaHolidays, dayOfYear, diffDates, holidaySetFor, isoWeek, parseISO } from "@/lib/calc/date-calc";

const noHolidays = { weekend: [0, 6], holidays: new Set<string>() };

describe("parseISO", () => {
  it("rejects impossible dates", () => {
    expect(parseISO("2026-02-30")).toBeNull();
    expect(parseISO("2026-13-01")).toBeNull();
    expect(parseISO("2028-02-29")).not.toBeNull();
  });
});

describe("diffDates", () => {
  it("counts days and calendar units", () => {
    const d = diffDates("2026-01-15", "2027-03-20", noHolidays)!;
    expect(d.years).toBe(1);
    expect(d.months).toBe(2);
    expect(d.days).toBe(5);
    expect(d.totalDays).toBe(429);
  });
  it("handles month borrow and sign", () => {
    const d = diffDates("2026-03-31", "2026-01-30", noHolidays)!;
    expect(d.totalDays).toBe(-60);
    expect(d.months).toBe(2);
    expect(d.days).toBe(1);
  });
  it("counts working days inclusive", () => {
    // Mon 2026-12-07 .. Fri 2026-12-11
    const d = diffDates("2026-12-07", "2026-12-11", noHolidays, true)!;
    expect(d.workingDays).toBe(5);
    expect(d.totalDays).toBe(5);
    expect(d.days).toBe(5);
  });
  it("skips Armenian holidays", () => {
    const holidays = holidaySetFor("2026-01-01", "2026-01-31");
    const d = diffDates("2026-01-01", "2026-01-31", { weekend: [0, 6], holidays }, true)!;
    // Jan 2026: 22 weekdays; holidays on weekdays: 1 (Thu), 2 (Fri), 6 (Tue), 27 (Tue), 28 (Wed).
    expect(d.holidayDays).toBe(5);
    expect(d.workingDays).toBe(17);
  });
});

describe("addWorkingDays / addCalendar", () => {
  it("moves over weekends and holidays", () => {
    expect(addWorkingDays("2026-12-11", 1, noHolidays)).toBe("2026-12-14");
    expect(addWorkingDays("2026-12-14", -1, noHolidays)).toBe("2026-12-11");
    const holidays = holidaySetFor("2026-01-01", "2026-12-31");
    // Wed 2026-12-30 + 1 working day: Dec 31 is a holiday, Jan 1-2 too → next year's set needed
    expect(addWorkingDays("2026-12-30", 1, { weekend: [0, 6], holidays: holidaySetFor("2026-12-01", "2027-01-31") })).toBe("2027-01-04");
    expect(addWorkingDays("2026-05-27", 1, { weekend: [0, 6], holidays })).toBe("2026-05-29");
  });
  it("clamps month ends", () => {
    expect(addCalendar("2026-01-31", 0, 1, 0)).toBe("2026-02-28");
    expect(addCalendar("2028-02-29", 1, 0, 0)).toBe("2029-02-28");
    expect(addCalendar("2026-12-06", 0, 0, -10)).toBe("2026-11-26");
  });
});

describe("holidays and helpers", () => {
  it("adds the new January 27 day from 2026", () => {
    expect(armeniaHolidays(2025).some((h) => h.date === "2025-01-27")).toBe(false);
    expect(armeniaHolidays(2026).some((h) => h.date === "2026-01-27")).toBe(true);
    expect(armeniaHolidays(2026)).toHaveLength(13);
  });
  it("ISO week and day of year", () => {
    expect(isoWeek("2026-01-01")).toBe(1);
    expect(isoWeek("2027-01-01")).toBe(53);
    expect(isoWeek("2026-12-06")).toBe(49);
    expect(dayOfYear("2026-12-31")).toBe(365);
    expect(dayOfYear("2028-12-31")).toBe(366);
  });
});
