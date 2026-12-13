import type { TwinCurrency } from '@/lib/twin/types';
import { toBengaliDigits } from './formatters';

const CURRENCY_SYMBOLS: Record<string, string> = {
  BDT: '৳',
  USD: '$',
  EUR: '€',
  GBP: '£',
  SGD: 'S$',
  AED: 'AED ',
};

/**
 * Formats a monetary value natively in its own currency (no FX conversion applied).
 * - Uses typographic Unicode minus (`\u2212`) strictly BEFORE the currency symbol (Rule / Audit Fix: −$11,020.00).
 * - Uses South Asian lakh/crore grouping for BDT and strict 2-decimal precision for FX currencies.
 */
export function formatNativeMoney(
  amount: number,
  currency: TwinCurrency | 'BDT' | 'USD' = 'USD',
  language: 'en' | 'bn' = 'en'
): string {
  const safeVal = Number.isFinite(amount) ? amount : 0;
  const isNegative = safeVal < -0.0001;
  const absVal = Math.abs(safeVal);
  const symbol = CURRENCY_SYMBOLS[currency] ?? `${currency}\u2009`;

  let numStr: string;
  if (currency === 'BDT') {
    const hasFraction = Math.abs(absVal - Math.round(absVal)) > 0.004;
    numStr = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(hasFraction ? Number(absVal.toFixed(2)) : Math.round(absVal));
  } else {
    numStr = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(absVal.toFixed(2)));
  }

  const localizedDigits = language === 'bn' ? toBengaliDigits(numStr) : numStr;
  const sign = isNegative ? '\u2212' : '';
  return `${sign}${symbol}${localizedDigits}`;
}

/**
 * Formats a signed cashflow delta (`+$4,250.00` or `−$11,020.00`).
 */
export function formatSignedMoneyDelta(
  delta: number,
  currency: TwinCurrency | 'BDT' | 'USD' = 'USD',
  language: 'en' | 'bn' = 'en'
): string {
  const safeVal = Number.isFinite(delta) ? delta : 0;
  if (safeVal > 0.004) {
    return `+${formatNativeMoney(safeVal, currency, language)}`;
  }
  if (safeVal < -0.004) {
    return formatNativeMoney(safeVal, currency, language);
  }
  return formatNativeMoney(0, currency, language);
}
