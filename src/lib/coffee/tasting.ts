/**
 * Cupping / tasting notes: flavor wheel data and saved notes.
 */

export const STORAGE_KEY = "bt_coffee_tasting";

/** Flavor families and their notes (message keys under flavors.<family>.<note>). */
export const FLAVOR_WHEEL: { family: string; color: string; notes: string[] }[] = [
  { family: "fruity", color: "#d1495b", notes: ["berry", "citrus", "stoneFruit", "tropical", "driedFruit"] },
  { family: "floral", color: "#c77dba", notes: ["jasmine", "rose", "chamomile", "blackTea"] },
  { family: "sweet", color: "#e0a030", notes: ["honey", "caramel", "brownSugar", "vanilla"] },
  { family: "nutty", color: "#9c6644", notes: ["almond", "hazelnut", "peanut", "milkChocolate", "darkChocolate"] },
  { family: "spice", color: "#b5651d", notes: ["cinnamon", "clove", "cardamom", "pepper"] },
  { family: "roasted", color: "#5c4033", notes: ["toast", "cereal", "smoky", "tobacco"] },
  { family: "green", color: "#6a994e", notes: ["herbal", "hay", "vegetal", "oliveOil"] },
  { family: "fermented", color: "#8e3b5f", notes: ["winey", "sourish", "boozy", "fermented"] },
  { family: "other", color: "#7d8597", notes: ["earthy", "woody", "papery", "medicinal"] },
];

export const SCORE_KEYS = ["aroma", "flavor", "acidity", "body", "sweetness", "aftertaste", "balance"] as const;
export type ScoreKey = (typeof SCORE_KEYS)[number];

export const PROCESSES = ["washed", "natural", "honey", "anaerobic", "other"] as const;
export const ROASTS = ["light", "medium", "mediumDark", "dark"] as const;
export const TASTE_METHODS = ["cupping", "v60", "frenchPress", "aeropress", "espresso", "armenian", "other"] as const;

export interface TastingNote {
  id: string;
  name: string;
  roaster: string;
  origin: string;
  process: (typeof PROCESSES)[number];
  roast: (typeof ROASTS)[number];
  method: (typeof TASTE_METHODS)[number];
  /** YYYY-MM-DD */
  date: string;
  scores: Record<ScoreKey, number>;
  /** "family.note" ids. */
  flavors: string[];
  notes: string;
  createdAt: number;
}

export interface TastingData {
  v: 1;
  notes: TastingNote[];
}

export const todayStr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function blankNote(): TastingNote {
  return {
    id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
    name: "",
    roaster: "",
    origin: "",
    process: "washed",
    roast: "light",
    method: "cupping",
    date: todayStr(),
    scores: { aroma: 7, flavor: 7, acidity: 7, body: 7, sweetness: 7, aftertaste: 7, balance: 7 },
    flavors: [],
    notes: "",
    createdAt: Date.now(),
  };
}

export function overall(n: Pick<TastingNote, "scores">): number {
  const vals = SCORE_KEYS.map((k) => n.scores[k] ?? 0);
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}

const VALID_FLAVORS = new Set(FLAVOR_WHEEL.flatMap((f) => f.notes.map((n) => `${f.family}.${n}`)));

function oneOf<T extends readonly string[]>(list: T, v: unknown, def: T[number]): T[number] {
  return (list as readonly string[]).includes(v as string) ? (v as T[number]) : def;
}

function cleanNote(raw: unknown): TastingNote | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const base = blankNote();
  const scores = { ...base.scores };
  const rs = (r.scores ?? {}) as Record<string, unknown>;
  for (const k of SCORE_KEYS) {
    const v = rs[k];
    if (typeof v === "number" && v >= 0 && v <= 10) scores[k] = v;
  }
  const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
  return {
    id: str(r.id, 40) || base.id,
    name: str(r.name),
    roaster: str(r.roaster),
    origin: str(r.origin),
    process: oneOf(PROCESSES, r.process, "other"),
    roast: oneOf(ROASTS, r.roast, "medium"),
    method: oneOf(TASTE_METHODS, r.method, "other"),
    date: typeof r.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : base.date,
    scores,
    flavors: Array.isArray(r.flavors) ? r.flavors.filter((f): f is string => VALID_FLAVORS.has(f as string)) : [],
    notes: str(r.notes, 4000),
    createdAt: typeof r.createdAt === "number" ? r.createdAt : Date.now(),
  };
}

export function parseData(raw: string | null): TastingData {
  if (!raw) return { v: 1, notes: [] };
  try {
    const d = JSON.parse(raw);
    const list = Array.isArray(d) ? d : d?.notes;
    return { v: 1, notes: Array.isArray(list) ? list.map(cleanNote).filter((n): n is TastingNote => !!n) : [] };
  } catch {
    return { v: 1, notes: [] };
  }
}

/** Merge imported notes; same id keeps the imported copy. Returns [data, added]. */
export function mergeNotes(cur: TastingData, incoming: TastingData): [TastingData, number] {
  const byId = new Map(cur.notes.map((n) => [n.id, n]));
  let added = 0;
  for (const n of incoming.notes) {
    if (!byId.has(n.id)) added++;
    byId.set(n.id, n);
  }
  const notes = [...byId.values()].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
  return [{ v: 1, notes }, added];
}
