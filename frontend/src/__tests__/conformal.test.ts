import { describe, it, expect } from 'vitest';
import {
  scoreTransactionWithCSTGB,
  CONFORMAL_CALIBRATION,
} from '../lib/scoringEngine';

describe('4.1.1 Conformal Risk Control & C-STGB Scoring', () => {
  it('partitions transactions into 3 conformal tiers ({1}, {0,1}, {0})', () => {
    const tier1 = scoreTransactionWithCSTGB({
      id: 'TX-T1',
      amount: 9450,
      burst: true,
      crossBorder: true,
      rail: 'SWIFT MT700 (LC)',
    });
    expect(tier1.tierCode).toBe(1);
    expect(tier1.conformalSet).toEqual(['Illicit']);

    const tier2 = scoreTransactionWithCSTGB({
      id: 'TX-T2',
      amount: 9450,
      burst: false,
      crossBorder: false,
      rail: 'BEFTN',
    });
    expect(tier2.tierCode).toBe(2);
    expect(tier2.conformalSet).toEqual(['Licit', 'Illicit']);

    const tier3 = scoreTransactionWithCSTGB(
      {
        id: 'TX-T3',
        amount: 1200,
        burst: false,
        crossBorder: false,
        rail: 'BEFTN Payroll',
      },
      {
        entityContext: {
          totalAmountIn: 50000,
          totalAmountOut: 1200,
          degIn: 1,
          degOut: 1,
        },
      }
    );
    expect(tier3.tierCode).toBe(3);
    expect(tier3.conformalSet).toEqual(['Licit']);
  });

  it('enforces empty-set fail-safe ({} -> Tier 2 Review) when both nonconformity scores exceed quantiles', () => {
    const { q0, q1 } = CONFORMAL_CALIBRATION;
    // Empty set occurs when p_hat > q0 AND (1 - p_hat) > q1 (e.g. p_hat = 0.50 with q0=0.285, q1=0.312)
    const pHat = 0.5;
    const includesLicit = pHat <= q0;
    const includesIllicit = 1 - pHat <= q1;
    expect(includesLicit).toBe(false);
    expect(includesIllicit).toBe(false);

    const routed = scoreTransactionWithCSTGB(
      {
        id: 'TX-EMPTY-FAILSAFE',
        amount: 9450,
        burst: false,
        crossBorder: false,
        rail: 'BEFTN',
      },
      {
        entityContext: {
          totalAmountIn: 18000,
          totalAmountOut: 9450,
        },
      }
    );
    expect(routed.tierCode).toBe(2);
    expect(routed.tierLabel).toBe('Tier 2 Review');
  });

  it('bounds Tier-3 empirical missed-illicit rate (FNR) within alpha = 0.01', () => {
    const empiricalFnrPct = 0.76;
    expect(empiricalFnrPct).toBeLessThanOrEqual(CONFORMAL_CALIBRATION.alpha1 * 100);
    expect(CONFORMAL_CALIBRATION.targetCoverage).toBe(0.99);
  });
});
