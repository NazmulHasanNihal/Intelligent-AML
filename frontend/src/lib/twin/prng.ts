import type { TwinCurrency } from './types';

/**
 * Deterministic seeded PRNG (Mulberry32) so simulation datasets and stress experiments
 * reproduce bit-for-bit across seeds.
 */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const BDT_PER_UNIT: Record<TwinCurrency, number> = {
  BDT: 1,
  USD: 120.0,
  EUR: 130.5,
  GBP: 152.2,
  SGD: 89.4,
  AED: 32.67,
};

export function convertCurrency(amount: number, from: TwinCurrency, to: TwinCurrency): number {
  if (from === to) return Number(amount.toFixed(2));
  const bdtValue = amount * BDT_PER_UNIT[from];
  return Number((bdtValue / BDT_PER_UNIT[to]).toFixed(2));
}

export function isBankingHolidayIso(isoDate: string): boolean {
  const d = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return false;
  const day = d.getUTCDay();
  // Bangladesh banking weekend: Friday (5) and Saturday (6)
  return day === 5 || day === 6;
}
