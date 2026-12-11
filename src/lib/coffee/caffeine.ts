/**
 * Caffeine tracker model. Each drink is absorbed linearly over
 * ABSORB_MIN minutes, then caffeine decays with a configurable half-life.
 * Estimates only; real half-life ranges from ~2 to 10 hours.
 */

export const STORAGE_KEY = "bt_coffee_caffeine";
export const ABSORB_MIN = 45;
export const DAILY_LIMIT_MG = 400;
const MIN = 60_000;
const HOUR = 3_600_000;
const KEEP_DAYS = 14;

export type DrinkId =
  | "espresso"
  | "doubleEspresso"
  | "armenianCoffee"
  | "filter"
  | "americano"
  | "cappuccino"
  | "instant"
  | "coldBrew"
  | "blackTea"
  | "greenTea"
  | "cola"
  | "energyDrink"
  | "custom";

/** Typical caffeine per serving, mg (published averages; beans vary a lot). */
export const DRINKS: { id: Exclude<DrinkId, "custom">; mg: number }[] = [
  { id: "armenianCoffee", mg: 60 },
  { id: "espresso", mg: 63 },
  { id: "doubleEspresso", mg: 126 },
  { id: "americano", mg: 126 },
  { id: "cappuccino", mg: 63 },
  { id: "filter", mg: 95 },
  { id: "instant", mg: 62 },
  { id: "coldBrew", mg: 155 },
  { id: "blackTea", mg: 47 },
  { id: "greenTea", mg: 28 },
  { id: "cola", mg: 34 },
  { id: "energyDrink", mg: 80 },
];

export interface CaffeineEntry {
  id: string;
  /** Epoch ms when the drink was finished. */
  t: number;
  mg: number;
  drink: DrinkId;
}

export interface CaffeineSettings {
  halfLifeH: number;
  /** Minutes after midnight. */
  bedtime: number;
  /** mg level considered fine for sleep. */
  sleepMg: number;
}

export interface CaffeineData {
  v: 1;
  entries: CaffeineEntry[];
  settings: CaffeineSettings;
}

export const DEFAULT_SETTINGS: CaffeineSettings = { halfLifeH: 5, bedtime: 23 * 60, sleepMg: 50 };

export const emptyData = (): CaffeineData => ({ v: 1, entries: [], settings: { ...DEFAULT_SETTINGS } });

/** Caffeine (mg) still in the body at time `t` from one entry. */
export function remainingFrom(e: CaffeineEntry, t: number, halfLifeH: number): number {
  const dt = t - e.t;
  if (dt <= 0) return 0;
  const absorbMs = ABSORB_MIN * MIN;
  const k = Math.LN2 / (halfLifeH * HOUR);
  if (dt < absorbMs) {
    // Linear uptake; decay of what's already absorbed is small enough to ignore here
    // but we apply it to the mid-point so the curve joins smoothly.
    const frac = dt / absorbMs;
    return e.mg * frac * Math.exp(-k * (dt / 2));
  }
  return e.mg * Math.exp(-k * (dt - absorbMs / 2));
}

export function levelAt(entries: CaffeineEntry[], t: number, halfLifeH: number): number {
  let sum = 0;
  for (const e of entries) sum += remainingFrom(e, t, halfLifeH);
  return sum;
}

/** Start of the local day containing `t`. */
export function dayStart(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** The next bedtime after `now`. */
export function nextBedtime(now: number, bedtimeMin: number): number {
  const start = dayStart(now) + bedtimeMin * MIN;
  for (const d of [-1, 0, 1, 2]) {
    const t = start + d * 24 * HOUR;
    if (t > now) return t;
  }
  return start + 24 * HOUR;
}

export function totalForDay(entries: CaffeineEntry[], t: number): number {
  const s = dayStart(t);
  const e = s + 24 * HOUR;
  return entries.filter((x) => x.t >= s && x.t < e).reduce((a, x) => a + x.mg, 0);
}

/** First time at/after `from` when the level drops to `mg` or below (searches 48 h). */
export function timeBelow(entries: CaffeineEntry[], from: number, mg: number, halfLifeH: number): number | null {
  const step = 5 * MIN;
  for (let t = from; t <= from + 48 * HOUR; t += step) {
    if (levelAt(entries, t, halfLifeH) <= mg) {
      // Don't report a time while a recent drink is still being absorbed upwards.
      const rising = levelAt(entries, t + step, halfLifeH) > levelAt(entries, t, halfLifeH) + 0.01;
      if (!rising) return t;
    }
  }
  return null;
}

/** Latest time today for one more drink of `mg` so bedtime stays at or under the sleep level. */
export function lastCupTime(
  entries: CaffeineEntry[],
  now: number,
  mg: number,
  s: CaffeineSettings,
): number | null {
  const bed = nextBedtime(now, s.bedtime);
  const ok = (t: number) =>
    levelAt([...entries, { id: "_", t, mg, drink: "custom" }], bed, s.halfLifeH) <= s.sleepMg;
  // A drink needs to be fully absorbed by bedtime to count honestly.
  let hi = bed - ABSORB_MIN * MIN;
  if (hi <= now || !ok(now)) return null;
  let lo = now;
  if (ok(hi)) return hi;
  while (hi - lo > MIN) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return Math.floor(lo / MIN) * MIN;
}

export function pruneOld(entries: CaffeineEntry[], now: number): CaffeineEntry[] {
  const cutoff = dayStart(now) - KEEP_DAYS * 24 * HOUR;
  return entries.filter((e) => e.t >= cutoff).sort((a, b) => a.t - b.t);
}

export function parseData(raw: string | null): CaffeineData {
  if (!raw) return emptyData();
  try {
    const d = JSON.parse(raw);
    const s = d?.settings ?? {};
    const num = (v: unknown, def: number, lo: number, hi: number) =>
      typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : def;
    return {
      v: 1,
      entries: Array.isArray(d?.entries)
        ? d.entries
            .filter((e: CaffeineEntry) => typeof e?.t === "number" && typeof e?.mg === "number" && e.mg > 0)
            .map((e: CaffeineEntry) => ({ id: String(e.id ?? e.t), t: e.t, mg: e.mg, drink: e.drink ?? "custom" }))
        : [],
      settings: {
        halfLifeH: num(s.halfLifeH, DEFAULT_SETTINGS.halfLifeH, 1, 12),
        bedtime: num(s.bedtime, DEFAULT_SETTINGS.bedtime, 0, 24 * 60 - 1),
        sleepMg: num(s.sleepMg, DEFAULT_SETTINGS.sleepMg, 0, 400),
      },
    };
  } catch {
    return emptyData();
  }
}

/** "HH:MM" in local time, 24-hour (Intl prints English for hy in Chromium). */
export function hhmm(t: number): string {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function minutesToHHMM(m: number): string {
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function hhmmToMinutes(s: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const h = +m[1];
  const mi = +m[2];
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}
