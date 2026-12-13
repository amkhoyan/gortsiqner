/**
 * Nardi (backgammon) score keeper: pure data helpers, localStorage only.
 * Long nardi counts oyn (plain win, 1) and mars (2). Short nardi adds
 * koks (3), the backgammon-style triple win.
 */

export const STORAGE_KEY = "bt_games_nardi";

export type Variant = "long" | "short";
export type WinKind = "oyn" | "mars" | "koks";

export const KIND_POINTS: Record<WinKind, number> = { oyn: 1, mars: 2, koks: 3 };
export const KINDS_FOR: Record<Variant, WinKind[]> = { long: ["oyn", "mars"], short: ["oyn", "mars", "koks"] };
export const TARGETS = [0, 3, 5, 7, 11] as const;

export interface NardiGame {
  winner: 0 | 1;
  kind: WinKind;
  at: number;
}

export interface NardiMatch {
  id: string;
  players: [string, string];
  variant: Variant;
  /** Points needed to win the match; 0 = open-ended series. */
  target: number;
  games: NardiGame[];
  createdAt: number;
  finishedAt: number | null;
}

export interface NardiData {
  matches: NardiMatch[];
  activeId: string | null;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function newMatch(players: [string, string], variant: Variant, target: number, now = Date.now()): NardiMatch {
  return { id: uid(), players, variant, target, games: [], createdAt: now, finishedAt: null };
}

export function score(m: NardiMatch): [number, number] {
  const s: [number, number] = [0, 0];
  for (const g of m.games) s[g.winner] += KIND_POINTS[g.kind];
  return s;
}

export function matchWinner(m: NardiMatch): 0 | 1 | null {
  const [a, b] = score(m);
  if (m.target > 0) {
    if (a >= m.target) return 0;
    if (b >= m.target) return 1;
    return null;
  }
  if (!m.finishedAt || a === b) return null;
  return a > b ? 0 : 1;
}

export function addGame(m: NardiMatch, winner: 0 | 1, kind: WinKind, now = Date.now()): NardiMatch {
  if (m.finishedAt) return m;
  const next = { ...m, games: [...m.games, { winner, kind, at: now }] };
  if (next.target > 0 && matchWinner(next) !== null) next.finishedAt = now;
  return next;
}

export function undoGame(m: NardiMatch): NardiMatch {
  if (m.games.length === 0) return m;
  return { ...m, games: m.games.slice(0, -1), finishedAt: null };
}

/** Lowercased, trimmed name used to group matches by player. */
export function nameKey(n: string): string {
  return n.trim().toLocaleLowerCase();
}

export interface HeadToHead {
  players: [string, string];
  matches: [number, number];
  games: [number, number];
  mars: [number, number];
}

/** Totals for every pair of players across finished and running matches. */
export function headToHead(matches: NardiMatch[]): HeadToHead[] {
  const map = new Map<string, HeadToHead>();
  for (const m of matches) {
    const keys = m.players.map(nameKey);
    const flip = keys[0] > keys[1];
    const pair: [string, string] = flip ? [m.players[1], m.players[0]] : [m.players[0], m.players[1]];
    const k = flip ? `${keys[1]}|${keys[0]}` : `${keys[0]}|${keys[1]}`;
    const h = map.get(k) ?? { players: pair, matches: [0, 0], games: [0, 0], mars: [0, 0] };
    for (const g of m.games) {
      const side = (flip ? 1 - g.winner : g.winner) as 0 | 1;
      h.games[side]++;
      if (g.kind !== "oyn") h.mars[side]++;
    }
    const w = matchWinner(m);
    if (w !== null) h.matches[(flip ? 1 - w : w) as 0 | 1]++;
    map.set(k, h);
  }
  return Array.from(map.values()).sort((a, b) => b.games[0] + b.games[1] - (a.games[0] + a.games[1]));
}

export function rollDice(rnd: () => number = Math.random): [number, number] {
  return [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)];
}

export function loadData(): NardiData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const d = raw ? JSON.parse(raw) : null;
    if (d && Array.isArray(d.matches)) return { matches: d.matches, activeId: d.activeId ?? null };
  } catch {
    /* ignore */
  }
  return { matches: [], activeId: null };
}

export function saveData(d: NardiData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    /* ignore */
  }
}
