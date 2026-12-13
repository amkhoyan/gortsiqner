/** Dice, coin and decision wheel helpers. */

export const STORAGE_KEY = "bt_games_dice_kit";
export const SIDES = [4, 6, 8, 10, 12, 20, 100] as const;
export type Sides = (typeof SIDES)[number];

/** Uniform integer in [0, n) from crypto when available. */
export function randInt(n: number): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / n) * n;
    let x: number;
    do {
      crypto.getRandomValues(buf);
      x = buf[0];
    } while (x >= limit);
    return x % n;
  }
  return Math.floor(Math.random() * n);
}

export function roll(count: number, sides: number, rnd: (n: number) => number = randInt): number[] {
  return Array.from({ length: count }, () => 1 + rnd(sides));
}

export interface RollRecord {
  dice: number[];
  sides: number;
  modifier: number;
  total: number;
  at: number;
}

export function makeRecord(dice: number[], sides: number, modifier: number, at = Date.now()): RollRecord {
  return { dice, sides, modifier, total: dice.reduce((a, b) => a + b, 0) + modifier, at };
}

/** "3d6+2" style label. */
export function notation(count: number, sides: number, modifier: number): string {
  return `${count}d${sides}${modifier > 0 ? `+${modifier}` : modifier < 0 ? `${modifier}` : ""}`;
}

export type CoinSide = "heads" | "tails";

export function flip(rnd: (n: number) => number = randInt): CoinSide {
  return rnd(2) === 0 ? "heads" : "tails";
}

export interface CoinStats {
  heads: number;
  tails: number;
  last: CoinSide[];
}

export function addFlip(s: CoinStats, side: CoinSide): CoinStats {
  return { heads: s.heads + (side === "heads" ? 1 : 0), tails: s.tails + (side === "tails" ? 1 : 0), last: [side, ...s.last].slice(0, 20) };
}

/** Length of the run of identical results at the start of `last`. */
export function streak(last: CoinSide[]): number {
  if (!last.length) return 0;
  let n = 1;
  while (n < last.length && last[n] === last[0]) n++;
  return n;
}

export function parseOptions(raw: string): string[] {
  return raw
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 40);
}

export interface DiceKitData {
  wheelText: string | null;
  history: RollRecord[];
  coin: CoinStats;
}

export function loadData(): DiceKitData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const d = raw ? JSON.parse(raw) : null;
    if (d && typeof d === "object") {
      return {
        wheelText: typeof d.wheelText === "string" ? d.wheelText : null,
        history: Array.isArray(d.history) ? d.history.slice(0, 20) : [],
        coin: d.coin && typeof d.coin.heads === "number" ? d.coin : { heads: 0, tails: 0, last: [] },
      };
    }
  } catch {
    /* ignore */
  }
  return { wheelText: null, history: [], coin: { heads: 0, tails: 0, last: [] } };
}

export function saveData(d: DiceKitData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    /* ignore */
  }
}
