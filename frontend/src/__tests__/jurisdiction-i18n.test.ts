import { describe, it, expect } from 'vitest';
import { JURISDICTIONS } from '../lib/compliance/jurisdictions';
import { TRANSLATIONS } from '../lib/i18n/translations';

describe('4.1.6 Jurisdiction Isolation & EN/BN i18n Parity', () => {
  it('isolates BD_BFIU profile with zero US FRE 902(11) or CFPB leakage', () => {
    const bd = JURISDICTIONS.BD_BFIU;
    const serialized = JSON.stringify(bd);

    expect(bd.currency).toBe('BDT');
    expect(bd.ctrThresholdNative).toBe(1000000);
    expect(bd.statutoryAct).toContain('Money Laundering Prevention Act, 2012');
    expect(bd.evidenceRule).toContain('Evidence Act, 1872');
    expect(serialized).not.toContain('FRE 902');
    expect(serialized).not.toContain('CFPB');
    expect(serialized).not.toContain('FinCEN');
  });

  it('configures US_FINCEN and EU_AMLA thresholds cleanly', () => {
    expect(JURISDICTIONS.US_FINCEN.ctrThresholdNative).toBe(10000);
    expect(JURISDICTIONS.US_FINCEN.evidenceRule).toContain('902(11)');
    expect(JURISDICTIONS.EU_AMLA.currency).toBe('EUR');
    expect(JURISDICTIONS.EU_AMLA.ctrThresholdNative).toBe(10000);
  });

  it('maintains 100% key parity between en and bn dictionaries', () => {
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    const bnKeys = Object.keys(TRANSLATIONS.bn).sort();
    expect(enKeys).toEqual(bnKeys);
  });
});
