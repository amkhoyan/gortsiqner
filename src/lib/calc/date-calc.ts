/**
 * Date arithmetic on plain calendar dates ("YYYY-MM-DD"), done in UTC so
 * daylight-saving changes never shift a day.
 *
 * Working days skip the chosen weekend days and a list of holidays. The
 * built-in holiday list is Armenia's non-working days (Labour Code, art. 182,
 * and the Law on Holidays and Memorial Days, as amended in January 2026).
 * Armenia does not move a holiday that falls on a weekend, so neither do we.
 */

export type ISODate = string;

const DAY_MS = 86_400_000;

export function parseISO(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
  return d;
}

export function toISO(d: Date): ISODate {
  return d.toISOString().slice(0, 10);
}

export function todayISO(now = new Date()): ISODate {
  // The user's local calendar day, not the UTC one.
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addUTCDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * DAY_MS);
}

function daysInMonth(y: number, m0: number): number {
  return new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();
}

/** Add calendar years/months/days, clamping to the month's last day (Jan 31 + 1 month = Feb 28/29). */
export function addCalendar(date: ISODate, years: number, months: number, days: number): ISODate | null {
  const d = parseISO(date);
  if (!d) return null;
  const totalMonths = d.getUTCFullYear() * 12 + d.getUTCMonth() + years * 12 + months;
  const y = Math.floor(totalMonths / 12);
  const m0 = totalMonths - y * 12;
  const day = Math.min(d.getUTCDate(), daysInMonth(y, m0));
  return toISO(addUTCDays(new Date(Date.UTC(y, m0, day)), days));
}

export interface Holiday {
  date: ISODate;
  /** Key into the tool's translations (Tools.DateCalculator.holidays.*). */
  key: string;
}

/** Armenia's non-working public holidays for a year (fixed dates). */
export function armeniaHolidays(year: number): Holiday[] {
  const list: [string, string][] = [
    ["01-01", "newYear"],
    ["01-02", "newYear"],
    ["01-06", "christmas"],
    ["01-28", "army"],
    ["03-08", "women"],
    ["04-24", "genocide"],
    ["05-01", "labour"],
    ["05-09", "victory"],
    ["05-28", "republic"],
    ["07-05", "constitution"],
    ["09-21", "independence"],
    ["12-31", "newYearEve"],
  ];
  // Added by the law of 20 January 2026.
  if (year >= 2026) list.splice(3, 0, ["01-27", "fallenDefenders"]);
  return list.map(([md, key]) => ({ date: `${year}-${md}`, key }));
}

export interface WorkOptions {
  /** Weekend days as JS weekday numbers (0 = Sunday … 6 = Saturday). */
  weekend: number[];
  holidays: Set<ISODate>;
}

export function isWorkingDay(d: Date, opts: WorkOptions): boolean {
  return !opts.weekend.includes(d.getUTCDay()) && !opts.holidays.has(toISO(d));
}

export interface DateDiff {
  /** Signed number of days from start to end (end − start). */
  totalDays: number;
  years: number;
  months: number;
  days: number;
  weeks: number;
  weekRemainder: number;
  /** Working days in the span, counting both ends when `inclusive`. */
  workingDays: number;
  weekendDays: number;
  holidayDays: number;
}

/**
 * Difference between two dates. `inclusive` counts the end date too
 * (e.g. a leave from Monday to Friday is 5 days, not 4).
 * Y/M/D are calendar units, computed from the earlier date to the later one.
 */
export function diffDates(start: ISODate, end: ISODate, opts: WorkOptions, inclusive = false): DateDiff | null {
  const a0 = parseISO(start);
  const b0 = parseISO(end);
  if (!a0 || !b0) return null;
  const sign = b0 >= a0 ? 1 : -1;
  const [a, b] = sign === 1 ? [a0, b0] : [b0, a0];
  const span = Math.round((b.getTime() - a.getTime()) / DAY_MS) + (inclusive ? 1 : 0);

  // Calendar Y/M/D (an inclusive span ends the day after the end date).
  const e = inclusive ? addUTCDays(b, 1) : b;
  let years = e.getUTCFullYear() - a.getUTCFullYear();
  let months = e.getUTCMonth() - a.getUTCMonth();
  let days = e.getUTCDate() - a.getUTCDate();
  if (days < 0) {
    months -= 1;
    const pm = (e.getUTCMonth() + 11) % 12;
    const py = pm === 11 ? e.getUTCFullYear() - 1 : e.getUTCFullYear();
    days += daysInMonth(py, pm);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  let workingDays = 0;
  let weekendDays = 0;
  let holidayDays = 0;
  for (let i = 0; i < span; i++) {
    const d = addUTCDays(a, i);
    if (opts.weekend.includes(d.getUTCDay())) weekendDays++;
    else if (opts.holidays.has(toISO(d))) holidayDays++;
    else workingDays++;
  }

  return {
    totalDays: sign * span,
    years,
    months,
    days,
    weeks: Math.floor(span / 7),
    weekRemainder: span % 7,
    workingDays,
    weekendDays,
    holidayDays,
  };
}

/**
 * Move `n` working days from `date` (negative goes back). The start date
 * itself is not counted: 1 working day after Friday is Monday.
 */
export function addWorkingDays(date: ISODate, n: number, opts: WorkOptions): ISODate | null {
  let d = parseISO(date);
  if (!d) return null;
  if (opts.weekend.length >= 7) return null;
  const step = n >= 0 ? 1 : -1;
  let left = Math.abs(n);
  let guard = 0;
  while (left > 0) {
    d = addUTCDays(d, step);
    if (isWorkingDay(d, opts)) left--;
    if (++guard > 100_000) return null;
  }
  return toISO(d);
}

/** ISO 8601 week number (weeks start Monday; week 1 holds the first Thursday). */
export function isoWeek(date: ISODate): number | null {
  const d = parseISO(date);
  if (!d) return null;
  // Shift to the Thursday of the same week; its year owns the week.
  const t = addUTCDays(d, 3 - ((d.getUTCDay() + 6) % 7));
  const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
  return Math.floor((t.getTime() - yearStart) / DAY_MS / 7) + 1;
}

/** Day of the year, 1-based. */
export function dayOfYear(date: ISODate): number | null {
  const d = parseISO(date);
  if (!d) return null;
  return Math.round((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY_MS) + 1;
}

/** Holidays for every year a span touches, as a Set of dates. */
export function holidaySetFor(start: ISODate, end: ISODate, extra: ISODate[] = [], useArmenia = true): Set<ISODate> {
  const set = new Set<ISODate>(extra.filter((d) => parseISO(d)));
  if (!useArmenia) return set;
  const a = parseISO(start);
  const b = parseISO(end);
  if (!a || !b) return set;
  const y1 = Math.min(a.getUTCFullYear(), b.getUTCFullYear());
  const y2 = Math.max(a.getUTCFullYear(), b.getUTCFullYear());
  for (let y = y1; y <= y2 && y - y1 < 200; y++) for (const h of armeniaHolidays(y)) set.add(h.date);
  return set;
}
