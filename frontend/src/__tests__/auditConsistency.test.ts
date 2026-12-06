import { describe, it, expect, beforeEach } from 'vitest';
import {
  getKycExpiryInfo,
  formatEnumLabel,
  maskSensitiveIdentifier,
  getOpenAlertsCount,
  CHANNEL_LATENCY_SERIES,
  getGlobalLatencySummary,
  getRelativeDateIso,
} from '../lib/compliance/labels';
import { formatCurrencyAmount, formatDualCurrency } from '../lib/i18n/formatters';
import {
  INITIAL_ALERTS,
  INITIAL_CUSTOMERS,
  INITIAL_SCREENING_RECORDS,
  generateFullAlertQueue,
} from '../lib/data/commercialSeed';
import { BANKER_PERSONAS } from '../lib/auth/session';
import { useAppStore } from '../store/aml-store';

describe('Real-World Bank Workstation Audit Consistency Suite', () => {
  beforeEach(() => {
    useAppStore.getState().switchBankerRole('INVESTIGATOR_L2');
    useAppStore.getState().resetWorkspaceData();
  });

  it('formats USD strictly with 2 decimals and BDT with South Asian lakh/crore grouping', () => {
    expect(formatCurrencyAmount(1134000, 'USD', 'en')).toBe('$9,450.00');
    expect(formatCurrencyAmount(954000, 'BDT', 'en')).toBe('৳9,54,000');

    const dual = formatDualCurrency(21840000, 'en');
    expect(dual.primary).toBe('৳2,18,40,000');
    expect(dual.secondary).toBe('$182,000.00');
  });

  it('computes KYC expiry states cleanly without past-date 0d clamping bugs', () => {
    const now = new Date('2026-12-06T12:00:00Z');
    const valid = getKycExpiryInfo('2027-08-08', now);
    expect(valid.state).toBe('Valid');
    expect(valid.daysRemaining).toBeGreaterThan(200);

    const expiring = getKycExpiryInfo('2026-12-20', now);
    expect(expiring.state).toBe('Expiring');
    expect(expiring.daysRemaining).toBe(14);
    expect(expiring.detail).toContain('14d left');

    const expired = getKycExpiryInfo('2026-11-24', now);
    expect(expired.state).toBe('Expired');
    expect(expired.detail).toBe('Expired (12d overdue)');
  });

  it('uses single masking token format and eliminates raw enum tokens', () => {
    expect(maskSensitiveIdentifier('TIN 884210048991', 'id')).toBe('***-**-8991');
    expect(maskSensitiveIdentifier('TIN 884210048991', 'id')).not.toContain('--');
    expect(maskSensitiveIdentifier('BDM-0104-48291092', 'account')).toBe('BDM-0104-****-1092');

    expect(formatEnumLabel('PENDING_TRIAGE')).toBe('Pending Review');
    expect(formatEnumLabel('CONFIRMED_TRUE_HIT')).toBe('Confirmed Match');
    expect(formatEnumLabel('ESCALATED_RFI')).toBe('Escalated');
    expect(formatEnumLabel('MODEL_AUDITOR')).toBe('Auditor (Read-Only)');
  });

  it('keeps TBML unit-price math, screening dispositions, and latency P99 <= Peak consistent', () => {
    const tbmlAlert = INITIAL_ALERTS.find((a) => a.id === 'ALT-994821')!;
    const declared = 9.1;
    const benchmark = 2.1;
    const qtyKg = 20000;
    const expectedPct = Number((((declared - benchmark) / benchmark) * 100).toFixed(1));

    expect(tbmlAlert.tbmlData!.declaredPrice).toContain('$9.10');
    expect(tbmlAlert.tbmlData!.benchmarkPrice).toContain('$2.10');
    expect(declared * qtyKg).toBe(182000);
    expect(benchmark * qtyKg).toBe(42000);
    expect(tbmlAlert.tbmlData!.priceDeviationPct).toBe(expectedPct);
    expect(expectedPct).toBe(333.3);

    const confirmed = INITIAL_SCREENING_RECORDS.filter((r) => r.disposition === 'CONFIRMED_TRUE_HIT').length;
    const escalated = INITIAL_SCREENING_RECORDS.filter((r) => r.disposition === 'ESCALATED_RFI').length;
    const dismissed = INITIAL_SCREENING_RECORDS.filter((r) => r.disposition === 'DISMISSED_FALSE_POSITIVE').length;
    const pending = INITIAL_SCREENING_RECORDS.filter((r) => r.disposition === 'PENDING_REVIEW').length;
    expect(confirmed).toBeGreaterThan(0);
    expect(escalated).toBeGreaterThan(0);
    expect(dismissed).toBeGreaterThan(0);
    expect(pending).toBeGreaterThan(0);
    expect(confirmed + escalated + dismissed + pending).toBe(INITIAL_SCREENING_RECORDS.length);

    const { maxP99, peakMs } = getGlobalLatencySummary();
    expect(peakMs).toBeGreaterThanOrEqual(maxP99);
    expect(CHANNEL_LATENCY_SERIES.every((c) => c.peakLatencyMs >= c.p99LatencyMs)).toBe(true);
  });

  it('maintains identical open alert counts and exposes all 5 commercial roles including Supervisor', () => {
    const queue = generateFullAlertQueue();
    expect(getOpenAlertsCount(queue)).toBe(2028);

    expect(BANKER_PERSONAS.ANALYST_L1).toBeDefined();
    expect(BANKER_PERSONAS.INVESTIGATOR_L2).toBeDefined();
    expect(BANKER_PERSONAS.SUPERVISOR).toBeDefined();
    expect(BANKER_PERSONAS.SUPERVISOR.role).toBe('SUPERVISOR');
    expect(BANKER_PERSONAS.CCO_L3).toBeDefined();
    expect(BANKER_PERSONAS.MODEL_AUDITOR).toBeDefined();

    expect(INITIAL_CUSTOMERS.every((c) => c.nextReviewDate >= getRelativeDateIso(-30))).toBe(true);
  });

  it('enforces read-only Auditor blocks across store mutators and requires non-empty dismissal reasons', async () => {
    const store = useAppStore.getState();

    // Non-empty dismissal reason requirement
    const alertId = store.alerts[0]!.id;
    store.dismissAlert(alertId, '   ');
    expect(useAppStore.getState().alerts.find((a) => a.id === alertId)!.status).not.toBe(
      'FALSE_POSITIVE_DISMISSED'
    );

    // Switch to read-only Auditor
    useAppStore.getState().switchBankerRole('MODEL_AUDITOR');
    const prevCaseCount = useAppStore.getState().cases.length;
    const prevScrCount = useAppStore.getState().screeningRecords.length;
    const targetAcc = useAppStore.getState().customers[0]!.accountNumber;
    const origStatus = useAppStore.getState().customers[0]!.accountStatus;

    await useAppStore.getState().freezeAccount(targetAcc, 'Auditor attempt');
    expect(useAppStore.getState().customers[0]!.accountStatus).toBe(origStatus);

    useAppStore.getState().dismissAlert(alertId, 'Valid reason');
    expect(useAppStore.getState().alerts.find((a) => a.id === alertId)!.status).not.toBe(
      'FALSE_POSITIVE_DISMISSED'
    );

    useAppStore.getState().createCase({ title: 'Blocked Auditor Case' });
    expect(useAppStore.getState().cases.length).toBe(prevCaseCount);

    useAppStore.getState().escalateToCase(alertId);
    expect(useAppStore.getState().cases.length).toBe(prevCaseCount);

    const scrId = useAppStore.getState().screeningRecords[0]!.id;
    const origDisp = useAppStore.getState().screeningRecords[0]!.disposition;
    useAppStore.getState().dispositionScreening(scrId, 'DISMISSED_FALSE_POSITIVE');
    expect(useAppStore.getState().screeningRecords.length).toBe(prevScrCount);
    expect(useAppStore.getState().screeningRecords[0]!.disposition).toBe(origDisp);
  });
});
