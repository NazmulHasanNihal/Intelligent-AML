import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '@/store/aml-store';
import { useTwinStore } from '@/store/twin-store';
import { formatEnumLabel, formatSlaUrgency, getOpenAlertsCount } from '@/lib/compliance/labels';
import { formatNativeMoney, formatSignedMoneyDelta } from '@/lib/i18n/money';
import { RESEARCH_RESULTS } from '@/lib/research/results';

describe('Phase 7 Consistency, Formatters, Maker-Checker & Sync Verification', () => {
  beforeEach(() => {
    useAppStore.getState().switchBankerRole('INVESTIGATOR_L2');
    useAppStore.getState().resetWorkspaceData();
    useTwinStore.getState().resetDigitalTwin(20261206);
  });

  it('formats native money deltas with typographic Unicode minus and lakh/decimal rules', () => {
    expect(formatNativeMoney(-11020, 'USD', 'en')).toBe('−$11,020.00');
    expect(formatSignedMoneyDelta(-11020, 'USD', 'en')).toBe('−$11,020.00');
    expect(formatSignedMoneyDelta(4250, 'USD', 'en')).toBe('+$4,250.00');
    expect(formatNativeMoney(954000, 'BDT', 'en')).toBe('৳9,54,000');
  });

  it('maps raw enums and SLA urgency explicitly in human-readable words', () => {
    expect(formatEnumLabel('MFS_BKASH')).toBe('bKash MFS');
    expect(formatEnumLabel('ISO20022_PACS008')).toBe('ISO 20022 pacs.008');
    expect(formatEnumLabel('SWIFT_MT103')).toBe('SWIFT MT103');
    expect(formatEnumLabel('CORPORATE')).toBe('Corporate Account');
    expect(formatEnumLabel('CORRESPONDENT_NOSTRO')).toBe('Correspondent Nostro');
    expect(formatEnumLabel('FOREIGN_CURRENCY')).toBe('Foreign Currency Account');

    expect(formatSlaUrgency(1, 45)).toContain('Urgent: payment held');
    expect(formatSlaUrgency(1, -180)).toContain('Overdue by 3 h');
  });

  it('synchronizes initial seeded world alerts (non-zero in Time Machine) and injects end-to-end', () => {
    const twin = useTwinStore.getState();
    const seededFlagged = twin.transactions.filter(
      (t) => t.decisionTier === 1 || t.decisionTier === 2
    );
    expect(seededFlagged.length).toBeGreaterThanOrEqual(1);

    const beforeOpen = getOpenAlertsCount(useAppStore.getState().alerts);
    const res = twin.injectScenario('STRUCTURING');
    expect(res.transactions.length).toBeGreaterThanOrEqual(2);
    const afterOpen = getOpenAlertsCount(useAppStore.getState().alerts);
    expect(afterOpen).toBeGreaterThan(beforeOpen);
  });

  it('enforces Maker-Checker separation (creator cannot self-approve) and Auditor read-only in both stores', () => {
    const app = useAppStore.getState();
    // Switch to Supervisor (Farhana Ahmed) and escalate a case as maker
    app.switchBankerRole('SUPERVISOR');
    const created = useAppStore.getState().escalateToCase(useAppStore.getState().alerts[0]!.id);
    // Attempting to sign off own created case must fail even as Supervisor
    const selfSign = useAppStore.getState().signOffCase(created.id, 'CLOSED');
    expect(selfSign.ok).toBe(false);
    expect(selfSign.error).toContain('Maker-Checker Conflict');

    // Switch to CCO (different checker) -> succeeds
    useAppStore.getState().switchBankerRole('CCO_L3');
    const dualSign = useAppStore.getState().signOffCase(created.id, 'CLOSED');
    expect(dualSign.ok).toBe(true);

    // Switch to Auditor -> both stores block mutations
    useAppStore.getState().switchBankerRole('MODEL_AUDITOR');
    const twinPost = useTwinStore.getState().postManualTransfer({
      sourceAccountId: 'SUR-0115-77124410',
      destinationAccountId: 'MTC-0208-99123341',
      amount: 1000,
      currency: 'BDT',
      channel: 'INTERNET',
      rail: 'BEFTN',
      purpose: 'Auditor block test',
    });
    expect(twinPost.ok).toBe(false);
    expect(twinPost.error).toContain('Read-only Auditor');
  });

  it('produces Stress Lab bootstrap confidence intervals and PR curve baseline under 0.5% prevalence', () => {
    const res = useTwinStore.getState().executeStressExperiment({
      seed: 20261206,
      totalTransactions: 600,
      suspiciousPrevalencePct: 0.5,
      decisionThreshold: 0.6,
      selectedTypologies: ['STRUCTURING', 'SMURFING'],
    });
    expect(res.prevalenceBaseline).toBeGreaterThan(0);
    expect(res.prCurve.length).toBeGreaterThan(5);
    expect(res.confidenceIntervals.prAucCi95[1]).toBeGreaterThanOrEqual(res.confidenceIntervals.prAucCi95[0]);
  });

  it('loads verified 14-dataset empirical benchmark metrics from data/research-results.json', () => {
    expect(RESEARCH_RESULTS.datasets).toHaveLength(14);
    expect(RESEARCH_RESULTS.headlineMetrics.macroAverageF1Pct).toBe(68.05);
    expect(RESEARCH_RESULTS.headlineMetrics.macroAveragePrAuc).toBe(0.6974);
  });
});
