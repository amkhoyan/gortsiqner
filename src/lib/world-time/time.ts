// Pure time-zone helpers for the World Time tool. Everything goes through
// Intl, so there is no time-zone database to ship or keep up to date.

import { CITIES, CITY_BY_ID, type City } from "./cities";

export interface ZonedParts {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number; // 0-23
  minute: number;
  second: number;
}

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(tz: string): Intl.DateTimeFormat {
  let f = partsFormatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    });
    partsFormatters.set(tz, f);
  }
  return f;
}

export function isValidTimeZone(tz: string): boolean {
  try {
    partsFormatter(tz);
    return true;
  } catch {
    return false;
  }
}

export function zonedParts(tz: string, date: Date): ZonedParts {
  const out: Record<string, number> = {};
  for (const p of partsFormatter(tz).formatToParts(date)) {
    if (p.type !== "literal") out[p.type] = parseInt(p.value, 10);
  }
  return {
    year: out.year,
    month: out.month,
    day: out.day,
    hour: out.hour === 24 ? 0 : out.hour,
    minute: out.minute,
    second: out.second,
  };
}

/** Minutes east of UTC for `tz` at `date` (Yerevan: 240, New York in winter: -300). */
export function offsetMinutes(tz: string, date: Date): number {
  const p = zonedParts(tz, date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const whole = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((asUtc - whole) / 60000);
}

/** "UTC+4", "UTC-3:30", "UTC+5:45", "UTC". */
export function formatOffset(minutes: number): string {
  if (minutes === 0) return "UTC";
  const sign = minutes > 0 ? "+" : "-";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}

/** Difference to the visitor as "+3", "-9:30" (hours), or "0". */
export function formatDiff(minutes: number): string {
  if (minutes === 0) return "0";
  const sign = minutes > 0 ? "+" : "-";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}

/** Calendar-day difference of `tz` relative to `refTz` at `date`: -1, 0 or 1. */
export function dayDelta(tz: string, refTz: string, date: Date): number {
  const a = zonedParts(tz, date);
  const b = zonedParts(refTz, date);
  const da = Date.UTC(a.year, a.month - 1, a.day);
  const db = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((da - db) / 86400000);
}

/** The instant of local midnight in `tz` on the day that contains `date`. */
export function startOfZonedDay(tz: string, date: Date): Date {
  const p = zonedParts(tz, date);
  const guess = Date.UTC(p.year, p.month - 1, p.day) - offsetMinutes(tz, date) * 60000;
  // A DST change between midnight and `date` shifts the offset; correct once.
  const fix = offsetMinutes(tz, new Date(guess)) - offsetMinutes(tz, date);
  return new Date(guess - fix * 60000);
}

export type HourKind = "night" | "day" | "work";

export function hourKind(hour: number): HourKind {
  if (hour >= 9 && hour < 18) return "work";
  if (hour >= 7 && hour < 22) return "day";
  return "night";
}

export interface HourCell {
  hour: number;
  minute: number;
  kind: HourKind;
  /** True on the cell where the city's calendar day starts. */
  newDay: boolean;
}

/**
 * The 24 hours of the reference zone's day, as seen in `tz`. Rows for
 * different cities line up column by column, which shows overlaps at a glance.
 */
export function alignedHours(tz: string, refTz: string, date: Date): HourCell[] {
  const start = startOfZonedDay(refTz, date).getTime();
  const cells: HourCell[] = [];
  for (let i = 0; i < 24; i++) {
    const p = zonedParts(tz, new Date(start + i * 3600000));
    cells.push({ hour: p.hour, minute: p.minute, kind: hourKind(p.hour), newDay: p.hour === 0 && i > 0 });
  }
  return cells;
}

// ---------- selection entries ----------

/** A saved entry is a curated city id, or "tz:<IANA zone>" for any other zone. */
export interface Place {
  key: string;
  tz: string;
  city?: City;
}

export function zoneLabel(tz: string): string {
  const last = tz.split("/").pop() ?? tz;
  return last.replace(/_/g, " ");
}

export function resolvePlace(key: string): Place | null {
  if (key.startsWith("tz:")) {
    const tz = key.slice(3);
    return isValidTimeZone(tz) ? { key, tz } : null;
  }
  const city = CITY_BY_ID[key];
  return city ? { key, tz: city.tz, city } : null;
}

/** The curated city for the visitor's zone if there is one, else a raw zone entry. */
export function placeKeyForZone(tz: string): string {
  const city = CITIES.find((c) => c.tz === tz);
  return city ? city.id : `tz:${tz}`;
}

export function cityName(city: City, locale: string): string {
  if (locale.startsWith("hy")) return city.hy;
  if (locale.startsWith("ru")) return city.ru;
  return city.en;
}

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[-_/.,']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface SearchHit {
  key: string;
  tz: string;
  city?: City;
}

/**
 * Curated cities whose name matches in any of en/ru/hy, then any other IANA
 * zone whose city part matches. Prefix matches rank first.
 */
export function searchPlaces(query: string, allZones: readonly string[], limit = 12): SearchHit[] {
  const q = norm(query);
  if (!q) return [];
  const scored: { hit: SearchHit; score: number }[] = [];
  for (const c of CITIES) {
    const names = [c.en, c.ru, c.hy, c.id, zoneLabel(c.tz)].map(norm);
    const best = Math.min(...names.map((n) => (n.startsWith(q) ? 0 : n.includes(q) ? 1 : 9)));
    if (best < 9) scored.push({ hit: { key: c.id, tz: c.tz, city: c }, score: best });
  }
  const curatedZones = new Set(CITIES.map((c) => c.tz));
  for (const tz of allZones) {
    if (curatedZones.has(tz)) continue;
    const n = norm(zoneLabel(tz));
    const s = n.startsWith(q) ? 2 : n.includes(q) ? 3 : 9;
    if (s < 9) scored.push({ hit: { key: `tz:${tz}`, tz }, score: s });
  }
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, limit).map((s) => s.hit);
}

/** Every zone the browser knows, or an empty list on old engines. */
export function supportedZones(): string[] {
  const intl = Intl as unknown as { supportedValuesOf?: (k: string) => string[] };
  try {
    return intl.supportedValuesOf?.("timeZone") ?? [];
  } catch {
    return [];
  }
}

/** Regional-indicator flag for an ISO country code ("AM" -> 🇦🇲). */
export function flagEmoji(cc: string): string {
  return String.fromCodePoint(...[...cc.toUpperCase()].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}
