/**
 * Armenian coffee (սուրճ) in a jazzve: amounts and the foam-rise timeline.
 * Pure functions, no DOM.
 */

export type CupSize = "small" | "standard" | "large";
export type Sweetness = "none" | "little" | "medium" | "sweet";
export type Strength = "mild" | "regular" | "strong";

/** Cup volume in ml (a demitasse holds 60–90 ml). */
export const CUP_ML: Record<CupSize, number> = { small: 60, standard: 75, large: 90 };

/** Grams of finely ground coffee per 75 ml cup. A heaped teaspoon is ~7 g. */
export const COFFEE_PER_STD_CUP: Record<Strength, number> = { mild: 6, regular: 7, strong: 9 };

/** Teaspoons of sugar per cup. */
export const SUGAR_TSP: Record<Sweetness, number> = { none: 0, little: 0.5, medium: 1, sweet: 2 };

export const GRAMS_PER_TSP_COFFEE = 7; // heaped teaspoon of very fine grounds
export const MAX_CUPS = 8;

export interface SurjAmounts {
  waterMl: number;
  coffeeG: number;
  /** Coffee in heaped teaspoons, rounded to halves. */
  coffeeTsp: number;
  sugarTsp: number;
  /** Smallest sensible jazzve: liquid should fill at most ~2/3 to leave room for foam. */
  minJazzveMl: number;
}

const half = (n: number) => Math.round(n * 2) / 2;

export function surjAmounts(cups: number, size: CupSize, strength: Strength, sweetness: Sweetness): SurjAmounts {
  const n = Math.min(MAX_CUPS, Math.max(1, Math.round(cups)));
  const cup = CUP_ML[size];
  // A little extra water per cup: the grounds and foam keep some back.
  const waterMl = Math.round(n * (cup + 5));
  const coffeeG = Math.round(n * COFFEE_PER_STD_CUP[strength] * (cup / 75) * 10) / 10;
  return {
    waterMl,
    coffeeG,
    coffeeTsp: half(coffeeG / GRAMS_PER_TSP_COFFEE),
    sugarTsp: half(n * SUGAR_TSP[sweetness]),
    minJazzveMl: Math.ceil((waterMl * 1.5) / 50) * 50,
  };
}

/** How many times to let the foam rise. Two is the common home way;
 *  three gives a thicker body. */
export const DEFAULT_RISES = 2;

/** Rough window (seconds) for the first rise on low heat, by liquid amount. */
export function firstRiseWindow(waterMl: number): [number, number] {
  const base = 120 + Math.max(0, waterMl - 75) * 0.6;
  return [Math.round(base), Math.round(base + 120)];
}

/** Seconds to let the grounds settle in the cup before drinking. */
export const SETTLE_SECONDS = 60;
