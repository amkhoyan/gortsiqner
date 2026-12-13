/**
 * Sliding puzzle logic. A board is an array of tile numbers in reading order;
 * tile n belongs at index n, and the blank is the value size*size-1.
 */

export const STORAGE_KEY = "bt_games_sliding";

export function solved(size: number): number[] {
  return Array.from({ length: size * size }, (_, i) => i);
}

export function isSolved(board: number[]): boolean {
  return board.every((v, i) => v === i);
}

export function blankOf(board: number[]): number {
  return board.indexOf(board.length - 1);
}

export function neighbours(index: number, size: number): number[] {
  const r = Math.floor(index / size);
  const c = index % size;
  const out: number[] = [];
  if (r > 0) out.push(index - size);
  if (r < size - 1) out.push(index + size);
  if (c > 0) out.push(index - 1);
  if (c < size - 1) out.push(index + 1);
  return out;
}

/**
 * Slide the tile at `index` (and any tiles between it and the blank on the
 * same row/column) towards the blank. Returns the new board, or null if the
 * tile is not in line with the blank.
 */
export function slide(board: number[], index: number, size: number): number[] | null {
  const blank = blankOf(board);
  if (index === blank) return null;
  const br = Math.floor(blank / size);
  const bc = blank % size;
  const r = Math.floor(index / size);
  const c = index % size;
  if (r !== br && c !== bc) return null;
  const next = board.slice();
  const step = r === br ? (c < bc ? -1 : 1) : c === bc ? (r < br ? -size : size) : 0;
  let b = blank;
  while (b !== index) {
    const n = b + step;
    next[b] = next[n];
    b = n;
  }
  next[index] = board.length - 1;
  return next;
}

/** Shuffle by random legal moves, so the board is always solvable. */
export function shuffle(size: number, rnd: () => number = Math.random, moves = size * size * 40): number[] {
  let board = solved(size);
  let prev = -1;
  for (let i = 0; i < moves; i++) {
    const blank = blankOf(board);
    const opts = neighbours(blank, size).filter((n) => n !== prev);
    const pick = opts[Math.floor(rnd() * opts.length)];
    board = slide(board, pick, size)!;
    prev = blank;
  }
  if (isSolved(board)) return shuffle(size, rnd, moves);
  return board;
}

/** Inversion-parity check (for tests and imported boards). */
export function isSolvable(board: number[], size: number): boolean {
  const blankVal = board.length - 1;
  const tiles = board.filter((v) => v !== blankVal);
  let inv = 0;
  for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) if (tiles[i] > tiles[j]) inv++;
  if (size % 2 === 1) return inv % 2 === 0;
  const blankRowFromBottom = size - Math.floor(blankOf(board) / size);
  return (inv + blankRowFromBottom) % 2 === 1;
}

export interface SlidingBest {
  [size: string]: { moves: number; seconds: number } | undefined;
}

export function loadBest(): SlidingBest {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const d = raw ? JSON.parse(raw) : null;
    return d && typeof d === "object" ? d : {};
  } catch {
    return {};
  }
}

export function saveBest(b: SlidingBest): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(b));
  } catch {
    /* ignore */
  }
}

export function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
