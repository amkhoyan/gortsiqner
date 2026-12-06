/**
 * GIF Collage: layouts, animation planning and frame drawing. Pure planning
 * (which photo sits in which cell at a given moment) is separate from the
 * canvas drawing so it can be unit tested.
 */

export type CollageAnimation = "cycle" | "reveal" | "pulse" | "shuffle";
export type CollageLayoutId = "grid-2x2" | "grid-3x3" | "grid-2x3" | "strip-h" | "strip-v" | "mosaic" | "big-top";

export interface Cell {
  c: number;
  r: number;
  cs: number;
  rs: number;
}

export interface CollageLayout {
  id: CollageLayoutId;
  cols: number;
  rows: number;
  cells: Cell[];
}

const grid = (cols: number, rows: number): Cell[] =>
  Array.from({ length: cols * rows }, (_, i) => ({ c: i % cols, r: Math.floor(i / cols), cs: 1, rs: 1 }));

export const COLLAGE_LAYOUTS: CollageLayout[] = [
  { id: "grid-2x2", cols: 2, rows: 2, cells: grid(2, 2) },
  { id: "grid-2x3", cols: 3, rows: 2, cells: grid(3, 2) },
  { id: "grid-3x3", cols: 3, rows: 3, cells: grid(3, 3) },
  { id: "strip-h", cols: 3, rows: 1, cells: grid(3, 1) },
  { id: "strip-v", cols: 1, rows: 3, cells: grid(1, 3) },
  {
    id: "mosaic",
    cols: 3,
    rows: 2,
    cells: [
      { c: 0, r: 0, cs: 2, rs: 2 },
      { c: 2, r: 0, cs: 1, rs: 1 },
      { c: 2, r: 1, cs: 1, rs: 1 },
    ],
  },
  {
    id: "big-top",
    cols: 3,
    rows: 3,
    cells: [
      { c: 0, r: 0, cs: 3, rs: 2 },
      { c: 0, r: 2, cs: 1, rs: 1 },
      { c: 1, r: 2, cs: 1, rs: 1 },
      { c: 2, r: 2, cs: 1, rs: 1 },
    ],
  },
];

export function layoutById(id: CollageLayoutId): CollageLayout {
  return COLLAGE_LAYOUTS.find((l) => l.id === id) ?? COLLAGE_LAYOUTS[0];
}

/** Number of animation steps before the loop repeats seamlessly. */
export function stepCount(animation: CollageAnimation, photos: number, cells: number): number {
  if (photos <= 0) return 1;
  switch (animation) {
    case "cycle":
      return Math.max(2, photos);
    case "reveal":
      return cells + 2; // one step per cell appearing, then hold for two
    case "pulse":
      return cells;
    case "shuffle":
      return 6;
  }
}

/** Small deterministic PRNG so previews and exports shuffle identically. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(n: number, seed: number): number[] {
  const rand = mulberry32(seed);
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Photo index shown in each cell at a given step. */
export function assignment(animation: CollageAnimation, step: number, photos: number, cells: number): number[] {
  if (photos <= 0) return Array(cells).fill(-1);
  if (animation === "cycle") {
    return Array.from({ length: cells }, (_, i) => (i + step) % photos);
  }
  if (animation === "shuffle") {
    // Step 0 is the plain order; later steps are fixed shuffles of it.
    const base = Array.from({ length: Math.max(cells, photos) }, (_, i) => i % photos);
    if (step === 0) return base.slice(0, cells);
    const order = shuffled(base.length, 1000 + step);
    return order.slice(0, cells).map((i) => base[i]);
  }
  return Array.from({ length: cells }, (_, i) => i % photos);
}

export interface CellState {
  photo: number;
  /** Photo fading out underneath during a transition, or -1. */
  prevPhoto: number;
  /** 0..1 progress of the transition into `photo`. */
  mix: number;
  /** Cell opacity (reveal). */
  alpha: number;
  /** Cell scale (reveal, pulse). */
  scale: number;
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * State of every cell at `step` + `phase` (0..1 within the step). The first
 * `transition` share of each step animates; the rest holds still.
 */
export function cellStates(
  animation: CollageAnimation,
  step: number,
  phase: number,
  photos: number,
  cells: number,
  transition = 0.35,
): CellState[] {
  const steps = stepCount(animation, photos, cells);
  const s = ((step % steps) + steps) % steps;
  const prevStep = (s - 1 + steps) % steps;
  const k = transition > 0 ? Math.min(1, phase / transition) : 1;
  const now = assignment(animation, s, photos, cells);
  const before = assignment(animation, prevStep, photos, cells);

  return now.map((photo, i) => {
    const st: CellState = { photo, prevPhoto: -1, mix: 1, alpha: 1, scale: 1 };
    if (animation === "cycle" || animation === "shuffle") {
      if (before[i] !== photo) {
        st.prevPhoto = before[i];
        st.mix = easeOut(k);
      }
    } else if (animation === "reveal") {
      // Steps 0..cells-1 reveal cell `step`; afterwards all cells hold.
      if (s < cells) {
        if (i > s) st.alpha = 0;
        else if (i === s) {
          st.alpha = easeOut(k);
          st.scale = 0.6 + 0.4 * easeOut(k);
        }
      }
    } else if (animation === "pulse") {
      if (i === s) st.scale = 1 + 0.08 * Math.sin(Math.PI * Math.min(1, phase / 0.6));
    }
    return st;
  });
}
