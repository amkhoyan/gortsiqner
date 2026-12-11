/**
 * Playful coffee cup reading. Symbols, their places in the cup and a seeded
 * random picker. For fun only.
 */

export const SYMBOLS: { id: string; emoji: string }[] = [
  { id: "bird", emoji: "🐦" },
  { id: "fish", emoji: "🐟" },
  { id: "ring", emoji: "💍" },
  { id: "road", emoji: "🛤️" },
  { id: "key", emoji: "🔑" },
  { id: "heart", emoji: "❤️" },
  { id: "mountain", emoji: "⛰️" },
  { id: "tree", emoji: "🌳" },
  { id: "moon", emoji: "🌙" },
  { id: "sun", emoji: "☀️" },
  { id: "star", emoji: "⭐" },
  { id: "house", emoji: "🏠" },
  { id: "anchor", emoji: "⚓" },
  { id: "horse", emoji: "🐎" },
  { id: "dog", emoji: "🐕" },
  { id: "flower", emoji: "🌸" },
  { id: "snake", emoji: "🐍" },
  { id: "ladder", emoji: "🪜" },
  { id: "boat", emoji: "⛵" },
  { id: "letter", emoji: "✉️" },
  { id: "eye", emoji: "👁️" },
  { id: "crown", emoji: "👑" },
  { id: "grapes", emoji: "🍇" },
  { id: "butterfly", emoji: "🦋" },
];

export const TOPICS = ["general", "love", "work", "money", "travel"] as const;
export type Topic = (typeof TOPICS)[number];

/** Where in the cup a symbol sits: near the rim is soon, the bottom is far off. */
export const PLACES = ["rim", "middle", "bottom"] as const;
export type Place = (typeof PLACES)[number];

export const WISH_OUTCOMES = ["yes", "soon", "patience"] as const;
export const MOODS = ["bright", "calm", "busy", "surprising"] as const;

export interface Reading {
  symbols: { id: string; emoji: string; place: Place; x: number; y: number; rot: number }[];
  mood: (typeof MOODS)[number];
  wish: (typeof WISH_OUTCOMES)[number];
  luckyNumber: number;
  /** 0 = Monday … 6 = Sunday */
  luckyDay: number;
  /** Background grounds blobs, in a 0..100 box. */
  blobs: { x: number; y: number; r: number; o: number }[];
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Make a reading from a seed. Same seed, same cup. */
export function readCup(seed: number): Reading {
  const rnd = mulberry32(seed);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rnd() * list.length)];
  const pool = [...SYMBOLS];
  const symbols: Reading["symbols"] = [];
  PLACES.forEach((place, i) => {
    const idx = Math.floor(rnd() * pool.length);
    const s = pool.splice(idx, 1)[0];
    // Polar position: rim symbols far from the centre, bottom ones near it.
    const radius = [36, 24, 9][i] + rnd() * 5;
    const angle = rnd() * Math.PI * 2;
    symbols.push({
      ...s,
      place,
      x: 50 + Math.cos(angle) * radius,
      y: 50 + Math.sin(angle) * radius,
      rot: Math.round((rnd() - 0.5) * 50),
    });
  });
  const blobs: Reading["blobs"] = [];
  for (let i = 0; i < 70; i++) {
    const r = Math.sqrt(rnd()) * 42;
    const a = rnd() * Math.PI * 2;
    blobs.push({ x: 50 + Math.cos(a) * r, y: 50 + Math.sin(a) * r, r: 0.8 + rnd() * 3.5, o: 0.25 + rnd() * 0.55 });
  }
  return {
    symbols,
    mood: pick(MOODS),
    wish: pick(WISH_OUTCOMES),
    luckyNumber: 1 + Math.floor(rnd() * 99),
    luckyDay: Math.floor(rnd() * 7),
    blobs,
  };
}

/** A fresh seed for a new cup: name + topic + time, so every flip differs. */
export function newSeed(name: string, topic: Topic, now = Date.now()): number {
  return hashString(`${name.trim().toLowerCase()}|${topic}|${now}|${Math.random()}`);
}
