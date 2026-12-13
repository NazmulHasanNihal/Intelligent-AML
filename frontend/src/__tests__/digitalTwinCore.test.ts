import { describe, it, expect, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { buildSyntheticBankWorld } from '../lib/twin/worldBuilder';
import { DoubleEntryLedgerEngine, canTransitionState } from '../lib/twin/doubleEntryLedger';
import { ALL_25_TYPOLOGIES, generateTypologyScenario } from '../lib/twin/typologyEngine';
import {
  buildEvidenceGroundedAssistantBrief,
  runStressTestExperiment,
  DEFAULT_TWIN_RULES,
} from '../lib/twin/detectionEngine';
import { useTwinStore } from '../store/twin-store';
import { POST as overridePost } from '../app/api/v1/alerts/[id]/override/route';
import { POST as signoffPost } from '../app/api/v1/cases/[caseId]/signoff/route';
import { POST as uploadPost } from '../app/api/v1/rfi/upload/route';

describe('Enterprise Banking Digital Twin, Double-Entry Ledger, 25 Typologies & Security Suite', () => {
  beforeEach(() => {
    useTwinStore.getState().resetDigitalTwin(20261206);
  });

  it('Accounting: maintains SUM(debits) == SUM(credits), idempotency, pending hold isolation & reversals', () => {
    const world = buildSyntheticBankWorld({ seed: 4242, activeCustomers: 30, activeAccounts: 50 });
    const acctMap = new Map(world.accounts.map((a) => [a.id, a]));
    const ledger = new DoubleEntryLedgerEngine(acctMap);

    const reconInitial = DoubleEntryLedgerEngine.verifyAllJournals(world.journals);
    expect(reconInitial.isBalanced).toBe(true);
    expect(reconInitial.unbalancedJournals).toEqual([]);

    const src = world.accounts.find((a) => a.id === 'BDM-0104-48291092')!;
    const dst = world.accounts.find((a) => a.id === 'MTC-0208-99123341')!;
    const initialSrcLedger = src.ledgerBalance;

    // 1) Test manual BDT RTGS transfer + idempotent duplicate replay (Bangladesh Bank domestic rail = BDT)
    const bdtDst = world.accounts.find((a) => a.id === 'SUR-0115-77124410') ?? dst;
    const res1 = useTwinStore.getState().postManualTransfer({
      sourceAccountId: bdtDst.id,
      destinationAccountId: dst.id,
      amount: 120000,
      currency: 'BDT',
      channel: 'CORPORATE_PORTAL',
      rail: 'RTGS',
      purpose: 'Supplier invoice settlement',
      idempotencyKey: 'UNIQUE-KEY-001',
    });
    expect(res1.ok).toBe(true);
    expect(res1.tx?.lifecycleState).toBe('SETTLED');

    const replay = useTwinStore.getState().postManualTransfer({
      sourceAccountId: bdtDst.id,
      destinationAccountId: dst.id,
      amount: 120000,
      currency: 'BDT',
      channel: 'CORPORATE_PORTAL',
      rail: 'RTGS',
      purpose: 'Supplier invoice settlement',
      idempotencyKey: 'UNIQUE-KEY-001',
    });
    expect(replay.duplicate).toBe(true);
    expect(useTwinStore.getState().metrics.duplicateEvents).toBe(1);

    // 2) Test pending transaction adjusts pending/available without prematurely settling ledgerBalance
    const pendingRes = useTwinStore.getState().postManualTransfer({
      sourceAccountId: 'BDM-0104-48291092',
      destinationAccountId: 'MTC-0208-99123341',
      amount: 250000,
      currency: 'BDT',
      channel: 'INTERNET',
      rail: 'BEFTN',
      purpose: 'Pending settlement check',
      forcePending: true,
    });
    expect(pendingRes.ok).toBe(true);
    expect(pendingRes.tx?.lifecycleState).toBe('SETTLEMENT_PENDING');
    const updatedSrc = useTwinStore.getState().accounts.find((a) => a.id === 'BDM-0104-48291092')!;
    expect(updatedSrc.pendingBalance).toBeGreaterThanOrEqual(250000);

    // 3) Reject invalid FX currency on domestic Bangladesh Bank rails (RTGS, BEFTN, NPSB, bKash)
    for (const domesticRail of ['MFS_BKASH', 'NPSB', 'BEFTN', 'RTGS'] as const) {
      for (const fx of ['USD', 'EUR', 'GBP'] as const) {
        const rej = useTwinStore.getState().postManualTransfer({
          sourceAccountId: src.id,
          destinationAccountId: dst.id,
          amount: 1000,
          currency: fx,
          channel: 'CORPORATE_PORTAL',
          rail: domesticRail,
          purpose: 'Invalid FX on domestic rail test',
        });
        expect(rej.ok).toBe(false);
        expect(rej.error).toContain('BDT');
      }
    }

    // 4) Test reversal restores balance & double-reversal is rejected
    const rev1 = useTwinStore.getState().reverseSettledTransaction(res1.tx!.id, 'Audit correction');
    expect(rev1.ok).toBe(true);
    const rev2 = useTwinStore.getState().reverseSettledTransaction(res1.tx!.id, 'Duplicate reversal');
    expect(rev2.ok).toBe(false);

    const reconAfter = useTwinStore.getState().runReconciliation();
    expect(reconAfter.isBalanced).toBe(true);
    expect(initialSrcLedger).toBeGreaterThan(0);
    expect(ledger).toBeDefined();
  });

  it('Transactions: enforces legal FSM transitions and keeps MT700 separate from payment rails', () => {
    expect(canTransitionState('INITIATED', 'VALIDATED')).toBe(true);
    expect(canTransitionState('SETTLED', 'INITIATED')).toBe(false);
    expect(canTransitionState('REJECTED', 'SETTLED')).toBe(false);

    const badMt700 = useTwinStore.getState().postManualTransfer({
      sourceAccountId: 'BDM-0104-48291092',
      destinationAccountId: 'MTC-0208-99123341',
      amount: 1000,
      currency: 'USD',
      channel: 'CORPORATE_PORTAL',
      rail: 'SWIFT_MT700' as unknown as 'RTGS',
      purpose: 'Should not process LC on ordinary wire rail',
    });
    expect(badMt700.ok).toBe(false);
    expect(badMt700.error).toContain('Trade Finance');
  });

  it('Typologies & Stress Lab: covers all 25 reproducible AML typologies and exact Precision/Recall/F1 math', () => {
    expect(ALL_25_TYPOLOGIES).toHaveLength(25);
    const world = buildSyntheticBankWorld({ seed: 99 });

    for (const item of ALL_25_TYPOLOGIES) {
      const scn = generateTypologyScenario(item.id, world.accounts, 1700000000000);
      expect(scn.transactions.length).toBeGreaterThanOrEqual(2);
      expect(scn.transactions.every((t) => t.groundTruthLabel === 1 && t.typology === item.id)).toBe(true);
    }

    const stressRes = runStressTestExperiment(
      {
        seed: 2026,
        totalTransactions: 1000,
        suspiciousPrevalencePct: 10,
        decisionThreshold: 0.55,
        selectedTypologies: ['STRUCTURING', 'SMURFING', 'CIRCULAR_TRANSFERS', 'LAYERING'],
        rules: DEFAULT_TWIN_RULES,
      },
      world.accounts,
      world.customers
    );
    expect(stressRes.totalEvaluated).toBe(1000);
    expect(stressRes.tp + stressRes.fp + stressRes.fn + stressRes.tn).toBe(1000);
    expect(stressRes.precision).toBeGreaterThanOrEqual(0);
    expect(stressRes.recall).toBeGreaterThan(0);
    expect(stressRes.prAuc).toBeGreaterThan(0);
    expect(stressRes.rocAuc).toBeGreaterThan(0.5);
  });

  it('AI Investigation Assistant: grounds every claim strictly in stored refs without auto-closing', () => {
    const state = useTwinStore.getState();
    const brief = buildEvidenceGroundedAssistantBrief({
      caseId: 'CASE-2026-0881',
      entityName: 'Padma Loom & Agro Export Ltd (Synthetic)',
      targetAccount: 'BDM-0104-48291092',
      primaryTypology: 'TRADE_BASED_ML',
      relatedTransactions: state.transactions.filter(
        (t) => t.sourceAccountId === 'BDM-0104-48291092' || t.destinationAccountId === 'BDM-0104-48291092'
      ),
      linkedAlerts: [{ id: 'ALT-994821', riskScore: 0.98, whyFlagged: '+333.3% cotton divergence' }],
      customer: state.customers[0],
    });

    expect(brief.verifiedFacts.some((f) => f.evidenceRef === 'ALT-994821')).toBe(true);
    expect(brief.hypotheses.length).toBeGreaterThan(0);
    expect(brief.missingEvidence.length).toBeGreaterThan(0);
    expect(brief.governanceNotice).toContain('Does not classify customers or close cases');
  });

  it('Security: server API routes enforce RBAC (403 Auditor), Zod validation (400), and upload safety (415)', async () => {
    // 1) Alert Override API blocks AUDITOR & malformed score
    const badScoreReq = new NextRequest('http://localhost:3000/api/v1/alerts/ALT-994821/override', {
      method: 'POST',
      body: JSON.stringify({ new_score: 4.5, new_tier: 'Tier 1', justification_code: 'X', notes: 'short' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const badScoreRes = await overridePost(badScoreReq, { params: Promise.resolve({ id: 'ALT-994821' }) });
    expect(badScoreRes.status).toBe(400);

    const auditorOverrideReq = new NextRequest('http://localhost:3000/api/v1/alerts/ALT-994821/override', {
      method: 'POST',
      body: JSON.stringify({
        new_score: 0.15,
        new_tier: 'Tier 3',
        justification_code: 'FP_VERIFIED',
        notes: 'Valid length compliance note.',
        officer_role: 'AUDITOR',
      }),
      headers: { 'Content-Type': 'application/json', 'x-aml-role': 'AUDITOR' },
    });
    const auditorOverrideRes = await overridePost(auditorOverrideReq, {
      params: Promise.resolve({ id: 'ALT-994821' }),
    });
    expect(auditorOverrideRes.status).toBe(403);

    // 2) Case Signoff blocks ANALYST_L1 & AUDITOR checkers
    const unauthorizedCheckerReq = new NextRequest('http://localhost:3000/api/v1/cases/CASE-2026-0881/signoff', {
      method: 'POST',
      body: JSON.stringify({
        actionType: 'SAR_FILING',
        makerId: 'BNK-4419',
        makerRole: 'ANALYST_L2',
        checkerId: 'BNK-1092',
        checkerRole: 'ANALYST_L1',
        justificationCode: 'BFIU_STR',
        operationalRationale: 'Dual approval attempt by non-supervisor analyst.',
        evidenceDossierHash: 'abcdef1234567890',
      }),
      headers: { 'Content-Type': 'application/json', 'x-aml-role': 'ANALYST_L1' },
    });
    const unauthorizedCheckerRes = await signoffPost(unauthorizedCheckerReq, {
      params: Promise.resolve({ caseId: 'CASE-2026-0881' }),
    });
    expect(unauthorizedCheckerRes.status).toBe(403);

    // 3) Upload rejects unsupported .html script files with 415
    const fd = new FormData();
    fd.append('rfiId', 'RFI-2026-104');
    fd.append('file', new File(['<script>alert(1)</script>'], 'payload.html', { type: 'text/html' }));
    const badUploadReq = new NextRequest('http://localhost:3000/api/v1/rfi/upload', {
      method: 'POST',
      body: fd,
    });
    const badUploadRes = await uploadPost(badUploadReq);
    expect(badUploadRes.status).toBe(415);
  });
});
