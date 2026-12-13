/**
 * Home brewing vs. café spend. Pure functions.
 */
import type { LoanCurrency } from "@/lib/calc/loan";

export const STORAGE_KEY = "bt_coffee_cost";
export const WEEKS_PER_MONTH = 52 / 12;

export interface CostInputs {
  currency: LoanCurrency;
  cupsPerDay: number;
  daysPerWeek: number;
  cafePrice: number;
  bagPrice: number;
  bagGrams: number;
  gramsPerCup: number;
  /** Milk, sugar, filters… per home cup. */
  extrasPerCup: number;
  /** One-time equipment cost (grinder, machine…). */
  equipment: number;
}

export const DEFAULTS: Record<LoanCurrency, CostInputs> = {
  AMD: { currency: "AMD", cupsPerDay: 2, daysPerWeek: 5, cafePrice: 1200, bagPrice: 5000, bagGrams: 250, gramsPerCup: 15, extrasPerCup: 100, equipment: 30000 },
  USD: { currency: "USD", cupsPerDay: 2, daysPerWeek: 5, cafePrice: 5, bagPrice: 16, bagGrams: 340, gramsPerCup: 15, extrasPerCup: 0.3, equipment: 120 },
  EUR: { currency: "EUR", cupsPerDay: 2, daysPerWeek: 5, cafePrice: 3.5, bagPrice: 10, bagGrams: 250, gramsPerCup: 15, extrasPerCup: 0.25, equipment: 100 },
  RUB: { currency: "RUB", cupsPerDay: 2, daysPerWeek: 5, cafePrice: 250, bagPrice: 900, bagGrams: 250, gramsPerCup: 15, extrasPerCup: 20, equipment: 8000 },
};

export interface CostResult {
  homePerCup: number;
  cupsPerMonth: number;
  cafeMonth: number;
  cafeYear: number;
  homeMonth: number;
  homeYear: number;
  saveMonth: number;
  /** First-year saving after paying for the equipment. */
  saveYearNet: number;
  /** Cups until the equipment pays for itself; null if home isn't cheaper. */
  breakEvenCups: number | null;
  /** Days (calendar) until break-even at the given habit. */
  breakEvenDays: number | null;
}

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function computeCost(i: CostInputs): CostResult {
  const homePerCup = (i.bagGrams > 0 ? (pos(i.bagPrice) / i.bagGrams) * pos(i.gramsPerCup) : 0) + pos(i.extrasPerCup);
  const cupsPerWeek = pos(i.cupsPerDay) * Math.min(7, pos(i.daysPerWeek));
  const cupsPerMonth = cupsPerWeek * WEEKS_PER_MONTH;
  const cafeMonth = cupsPerMonth * pos(i.cafePrice);
  const homeMonth = cupsPerMonth * homePerCup;
  const perCupSaving = pos(i.cafePrice) - homePerCup;
  const breakEvenCups = perCupSaving > 0 ? Math.ceil(pos(i.equipment) / perCupSaving) : null;
  const breakEvenDays =
    breakEvenCups != null && cupsPerWeek > 0 ? Math.ceil((breakEvenCups / cupsPerWeek) * 7) : null;
  return {
    homePerCup,
    cupsPerMonth,
    cafeMonth,
    cafeYear: cafeMonth * 12,
    homeMonth,
    homeYear: homeMonth * 12,
    saveMonth: cafeMonth - homeMonth,
    saveYearNet: (cafeMonth - homeMonth) * 12 - pos(i.equipment),
    breakEvenCups,
    breakEvenDays,
  };
}
