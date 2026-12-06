import { describe, it, expect } from 'vitest';
import {
  INITIAL_ALERTS,
  INITIAL_CTR_RECORDS,
  BASELINE_TIER3_CLEARED,
  generateFullAlertQueue,
} from '../lib/data/commercialSeed';
import { formatCurrencyAmount, formatDualCurrency } from '../lib/i18n/formatters';
import { REGULATORY_CONFIG } from '../lib/config/regulatory';

describe('4.1.2 BDT/USD Conversion, Structuring (< ৳1M), TBML (+333.3%) & CTR Aggregation', () => {
  it('converts BDT to USD at 120.00 BDT/USD and formats dual currency cleanly', () => {
    expect(REGULATORY_CONFIG.fxRatePolicy.usdToBdt).toBe(120);
    const dual = formatDualCurrency(5820000, 'en');
    expect(dual.primary).toBe('৳58,20,000');
    expect(dual.secondary).toBe('$48,500.00');
    expect(formatCurrencyAmount(954000, 'USD', 'en')).toBe('$7,950.00');
  });

  it('keeps ALT-994821 strictly TBML (+333.3% ASYCUDA) and ALT-994824 strictly sub-CTR structuring (< ৳1,000,000)', () => {
    const tbmlAlert = INITIAL_ALERTS.find((a) => a.id === 'ALT-994821')!;
    expect(tbmlAlert.amount).toBe(48500);
    expect(tbmlAlert.amountBdt).toBe(5820000);
    expect(tbmlAlert.tbmlData?.priceDeviationPct).toBe(333.3);
    expect(tbmlAlert.whyFlagged.toLowerCase()).not.toContain('under internal $10,000');

    const cashAlert = INITIAL_ALERTS.find((a) => a.id === 'ALT-994824')!;
    expect(cashAlert.amount).toBe(7950);
    expect(cashAlert.amountBdt).toBe(954000);
    expect(cashAlert.amountBdt).toBeLessThan(REGULATORY_CONFIG.ctrPolicy.thresholdBdt);
    expect(cashAlert.whyFlagged).toContain('৳9,54,000');
  });

  it('aggregates CTR records and seeds exactly 2,028 multi-rail alerts + 146,284 Tier-3 cleared', () => {
    const queue = generateFullAlertQueue();
    expect(queue).toHaveLength(2028);
    expect(queue.filter((a) => a.tierCode === 1)).toHaveLength(1280);
    expect(queue.filter((a) => a.tierCode === 2)).toHaveLength(748);
    expect(BASELINE_TIER3_CLEARED).toBe(146284);
    expect(INITIAL_CTR_RECORDS.length).toBeGreaterThan(0);
    expect(INITIAL_CTR_RECORDS.some((c) => c.isStructuringSuspect)).toBe(true);
  });
});
