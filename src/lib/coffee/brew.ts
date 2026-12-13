/**
 * Brew ratio maths and timed recipes for the Coffee Ratio Calculator.
 * All weights are grams (1 g water ≈ 1 ml). Pure functions, no DOM.
 */

export type BrewMethod = "v60" | "frenchPress" | "aeropress" | "espresso";

export const BREW_METHODS: BrewMethod[] = ["v60", "frenchPress", "aeropress", "espresso"];

export interface MethodSpec {
  /** Default water-to-coffee ratio (1 : ratio). For espresso: yield ratio. */
  ratio: number;
  /** Slider bounds for the ratio. */
  minRatio: number;
  maxRatio: number;
  /** Default coffee dose in grams. */
  dose: number;
  /** Message key suffix for the grind size. */
  grind: "fine" | "mediumFine" | "medium" | "coarse";
  /** Water temperature range, °C. */
  tempC: [number, number];
  /** Grams of water a gram of grounds holds back (pour-over/immersion). */
  retention: number;
}

export const METHODS: Record<BrewMethod, MethodSpec> = {
  v60: { ratio: 16, minRatio: 13, maxRatio: 18, dose: 15, grind: "mediumFine", tempC: [92, 96], retention: 2 },
  frenchPress: { ratio: 15, minRatio: 12, maxRatio: 18, dose: 30, grind: "coarse", tempC: [93, 96], retention: 2 },
  aeropress: { ratio: 15, minRatio: 6, maxRatio: 17, dose: 15, grind: "medium", tempC: [85, 92], retention: 1.5 },
  espresso: { ratio: 2, minRatio: 1, maxRatio: 3, dose: 18, grind: "fine", tempC: [90, 94], retention: 0 },
};

export const round1 = (n: number) => Math.round(n * 10) / 10;

/** Water (or espresso yield) for a dose at 1:ratio. */
export function waterFor(coffee: number, ratio: number): number {
  if (!(coffee > 0) || !(ratio > 0)) return 0;
  return Math.round(coffee * ratio);
}

/** Coffee dose needed for an amount of water at 1:ratio. */
export function coffeeFor(water: number, ratio: number): number {
  if (!(water > 0) || !(ratio > 0)) return 0;
  return round1(water / ratio);
}

/** Roughly what ends up in the cup once the grounds keep their share. */
export function beverageFor(method: BrewMethod, coffee: number, water: number): number {
  if (method === "espresso") return Math.max(0, Math.round(water));
  return Math.max(0, Math.round(water - coffee * METHODS[method].retention));
}

/** One step of a timed recipe. `water` is the scale reading to pour up to. */
export interface BrewStep {
  /** Seconds from start. */
  at: number;
  /** Message key under steps.<key>. */
  key: string;
  /** Target scale reading in grams, if the step involves pouring. */
  water?: number;
}

/** Timed recipe for a method, scaled to the dose and water. The last step's
 *  `at` is the total brew time. */
export function recipe(method: BrewMethod, coffee: number, water: number): BrewStep[] {
  const w = Math.max(0, Math.round(water));
  switch (method) {
    case "v60": {
      const bloom = Math.min(w, Math.round(coffee * 2));
      return [
        { at: 0, key: "bloom", water: bloom },
        { at: 45, key: "pourTo", water: Math.round(w * 0.6) },
        { at: 75, key: "pourTo", water: w },
        { at: 105, key: "swirl" },
        { at: 180, key: "drawdownDone" },
      ];
    }
    case "frenchPress":
      return [
        { at: 0, key: "pourAll", water: w },
        { at: 30, key: "stirLid" },
        { at: 240, key: "breakCrust" },
        { at: 270, key: "plunge" },
      ];
    case "aeropress":
      return [
        { at: 0, key: "pourAll", water: w },
        { at: 10, key: "stirCap" },
        { at: 90, key: "press" },
        { at: 120, key: "aeroDone" },
      ];
    case "espresso":
      return [
        { at: 0, key: "startShot" },
        { at: 7, key: "firstDrops" },
        { at: 28, key: "stopShot", water: w },
      ];
  }
}

/** Index of the step in progress at `elapsed` seconds (-1 before start). */
export function currentStepIndex(steps: BrewStep[], elapsed: number): number {
  let idx = -1;
  for (let i = 0; i < steps.length; i++) if (elapsed >= steps[i].at) idx = i;
  return idx;
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}
