/** Memory match: deck building and best scores. */

export const STORAGE_KEY = "bt_games_memory";

export const GRIDS = {
  "4x3": { cols: 4, rows: 3 },
  "4x4": { cols: 4, rows: 4 },
  "6x4": { cols: 6, rows: 4 },
  "6x5": { cols: 6, rows: 5 },
} as const;
export type GridKey = keyof typeof GRIDS;

export const EMOJI_FACES = [
  "🍇", "🍑", "🍎", "🍉", "🥐", "🧀", "☕", "🎲", "⛰️", "🌻", "🦉", "🐈",
  "🐕", "🦋", "🐢", "🐝", "🎻", "🎈", "🚲", "⚽", "🌙", "⭐", "🔑", "🎁",
];

export interface MemoryCard {
  id: number;
  /** Index into the faces array; two cards share each value. */
  face: number;
}

export function pairsFor(grid: GridKey): number {
  const g = GRIDS[grid];
  return (g.cols * g.rows) / 2;
}

export function buildDeck(pairs: number, rnd: () => number = Math.random): MemoryCard[] {
  const cards: MemoryCard[] = [];
  for (let f = 0; f < pairs; f++) cards.push({ id: f * 2, face: f }, { id: f * 2 + 1, face: f });
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

/**
 * How to cut `photoCount` photos into at least `pairs` distinct faces: each
 * photo is split into an n x n grid, with n as small as possible.
 */
export function tilesPerPhoto(photoCount: number, pairs: number): number {
  if (photoCount <= 0) return 0;
  let n = 1;
  while (photoCount * n * n < pairs) n++;
  return n;
}

export interface MemoryBest {
  [grid: string]: { moves: number; seconds: number } | undefined;
}

export function loadBest(): MemoryBest {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const d = raw ? JSON.parse(raw) : null;
    return d && typeof d === "object" ? d : {};
  } catch {
    return {};
  }
}

export function saveBest(b: MemoryBest): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(b));
  } catch {
    /* ignore */
  }
}
