/**
 * Pure time-zone helpers for the World Clock. Everything goes through
 * Intl.DateTimeFormat, so it works offline with the browser's own tz data.
 */
import { CITIES, CITY_BY_ID, ZONE_PREFIX, type City } from "./cities";

export interface ZonedParts {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number; // 0-23
  minute: number;
  second: number;
  weekday: number; // 0 = Sunday
}

const partsFormatters = new Map<string, Intl.DateTimeFormat>();
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function partsFormatter(tz: string): Intl.DateTimeFormat {
  let f = partsFormatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      weekday: "short",
    });
    partsFormatters.set(tz, f);
  }
  return f;
}

export function zonedParts(tz: string, at: number): ZonedParts {
  const out: Record<string, string> = {};
  for (const p of partsFormatter(tz).formatToParts(at)) out[p.type] = p.value;
  const hour = Number(out.hour) % 24;
  return {
    year: Number(out.year),
    month: Number(out.month),
    day: Number(out.day),
    hour,
    minute: Number(out.minute),
    second: Number(out.second),
    weekday: WEEKDAYS.indexOf(out.weekday),
  };
}

/** Minutes the zone is ahead of UTC at that instant (Yerevan: 240). */
export function offsetMinutes(tz: string, at: number): number {
  const p = zonedParts(tz, at);
  const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUTC - Math.floor(at / 1000) * 1000) / 60000);
}

/** "UTC+4", "UTC+5:45", "UTC-3", "UTC". */
export function formatOffset(minutes: number): string {
  if (minutes === 0) return "UTC";
  const sign = minutes > 0 ? "+" : "-";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}

/** Calendar-day difference of the zone's date vs another zone's date: -1, 0 or 1. */
export function dayDelta(tz: string, otherTz: string, at: number): number {
  const a = zonedParts(tz, at);
  const b = zonedParts(otherTz, at);
  return Math.round((Date.UTC(a.year, a.month - 1, a.day) - Date.UTC(b.year, b.month - 1, b.day)) / 86400000);
}

export type HourBand = "night" | "day" | "business";

/** Matches the legend: day 6:00–20:00, business 8:00–18:00 on weekdays. */
export function hourBand(hour: number, weekday: number): HourBand {
  if (hour < 6 || hour >= 20) return "night";
  const weekend = weekday === 0 || weekday === 6;
  return !weekend && hour >= 8 && hour < 18 ? "business" : "day";
}

/**
 * Minutes from `base` until the zone next shows hour:00 (0 when it is
 * exactly that time now). Used when someone taps an hour on a city's strip.
 */
export function minutesUntilHour(tz: string, base: number, hour: number): number {
  const p = zonedParts(tz, base);
  const now = p.hour * 60 + p.minute;
  return (((hour * 60 - now) % 1440) + 1440) % 1440;
}

export function isValidZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** All zones the browser knows, or just the city zones on old browsers. */
export function allZones(): string[] {
  const intl = Intl as unknown as { supportedValuesOf?: (k: string) => string[] };
  try {
    const list = intl.supportedValuesOf?.("timeZone");
    if (list?.length) return list;
  } catch {}
  return Array.from(new Set(CITIES.map((c) => c.tz)));
}

/** "America/Argentina/Buenos_Aires" -> "Buenos Aires". */
export function zoneLabel(tz: string): string {
  return (tz.split("/").pop() ?? tz).replace(/_/g, " ");
}

export interface Place {
  id: string;
  tz: string;
  city?: City;
}

/** Resolve a saved id ("yerevan" or "tz:Europe/Andorra") to a place, or null. */
export function placeFromId(id: string): Place | null {
  if (id.startsWith(ZONE_PREFIX)) {
    const tz = id.slice(ZONE_PREFIX.length);
    return isValidZone(tz) ? { id, tz } : null;
  }
  const city = CITY_BY_ID[id];
  return city && isValidZone(city.tz) ? { id, tz: city.tz, city } : null;
}

/** Lowercase, accents stripped, so "sao" finds "São Paulo". */
export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Flag emoji from an ISO country code, "" for none. */
export function flagOf(cc: string): string {
  if (cc.length !== 2) return "🌐";
  return String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
