'use client';

import { create } from 'zustand';
import { createSeededRng, convertCurrency, BDT_PER_UNIT } from '@/lib/twin/prng';
import {
  DEFAULT_MFS_SINGLE_TX_LIMIT_BDT,
  DoubleEntryLedgerEngine,
  computeRailFee,
  validateRailCurrencyAndLimits,
  type ReconciliationSummary,
} from '@/lib/twin/doubleEntryLedger';
import {
  PURPOSE_CATALOG_BY_ACCOUNT_TYPE,
  buildSyntheticBankWorld,
  SIMULATION_PROFILES,
} from '@/lib/twin/worldBuilder';
import { generateTypologyScenario } from '@/lib/twin/typologyEngine';
import type { CommercialAlert } from '@/lib/data/commercialSeed';
import { twinTransactionToAlert } from '@/lib/telemetry/unifiedMetrics';
import { useAppStore } from './aml-store';
import {
  DEFAULT_TWIN_RULES,
  evaluateTransactionAml,
  runStressTestExperiment,
  type StressExperimentConfig,
  type StressExperimentResult,
} from '@/lib/twin/detectionEngine';
import type {
  AccountHold,
  AmlTypologyId,
  LedgerJournal,
  PaymentChannel,
  PaymentRail,
  SimulationConfig,
  SimulationProfileId,
  TradeFinanceInstrument,
  TwinAccount,
  TwinBeneficiary,
  TwinBranch,
  TwinCurrency,
  TwinCustomer,
  TwinMerchant,
  TwinRuleDefinition,
  TwinTransaction,
} from '@/lib/twin/types';

export interface TwinRuleAuditRecord {
  timestamp: string;
  ruleId: string;
  previousThreshold: number;
  newThreshold: number;
  version: string;
  changedBy: string;
  reason: string;
}

export interface TwinState {
  config: SimulationConfig;
  isSimulationRunning: boolean;
  simTickCounter: number;
  metrics: {
    generatedEvents: number;
    settledEvents: number;
    pendingEvents: number;
    failedEvents: number;
    duplicateEvents: number;
    reversedEvents: number;
    avgLatencyMs: number;
  };
  branches: TwinBranch[];
  customers: TwinCustomer[];
  accounts: TwinAccount[];
  beneficiaries: TwinBeneficiary[];
  merchants: TwinMerchant[];
  journals: LedgerJournal[];
  transactions: TwinTransaction[];
  holds: AccountHold[];
  tradeInstruments: TradeFinanceInstrument[];
  rules: TwinRuleDefinition[];
  ruleChangeHistory: TwinRuleAuditRecord[];
  lastReconciliation: ReconciliationSummary | null;
  lastStressResult: StressExperimentResult | null;
  savedStressRuns: Array<{ id: string; label: string; cfg: Omit<StressExperimentConfig, 'rules'>; result: StressExperimentResult }>;
  mfsSingleTxLimitBdt: number;
  lastScenarioId: string | null;
  setMfsSingleTxLimitBdt: (limitBdt: number) => void;

  configureProfile: (profileId: SimulationProfileId) => void;
  updateConfig: (partial: Partial<SimulationConfig>) => void;
  startSimulation: () => void;
  pauseSimulation: () => void;
  stopSimulation: () => void;
  resetDigitalTwin: (newSeed?: number) => void;
  stepSimulationBatch: () => TwinTransaction[];
  injectScenario: (typology: AmlTypologyId) => { scenarioId: string; transactions: TwinTransaction[] };
  postManualTransfer: (params: {
    sourceAccountId: string;
    destinationAccountId: string;
    amount: number;
    currency: TwinCurrency;
    channel: PaymentChannel;
    rail: PaymentRail;
    purpose: string;
    idempotencyKey?: string;
    forcePending?: boolean;
  }) => { ok: boolean; duplicate?: boolean; error?: string; tx?: TwinTransaction };
  reverseSettledTransaction: (txId: string, reason: string) => { ok: boolean; error?: string };
  runReconciliation: () => ReconciliationSummary;
  updateRuleDefinition: (ruleId: string, thresholdValue: number, enabled: boolean, actorName: string, reason: string) => void;
  executeStressExperiment: (cfg: Omit<StressExperimentConfig, 'rules'>) => StressExperimentResult;
}

let manualTxCounter = 0;

function createInitialTwinSlice(seedOrConfig?: Partial<SimulationConfig>) {
  const world = buildSyntheticBankWorld(seedOrConfig);
  return {
    config: world.config,
    isSimulationRunning: false,
    simTickCounter: 0,
    metrics: {
      generatedEvents: world.transactions.length,
      settledEvents: world.transactions.filter((t) => t.lifecycleState === 'SETTLED').length,
      pendingEvents: world.transactions.filter((t) => t.lifecycleState === 'SETTLEMENT_PENDING' || t.lifecycleState === 'ON_HOLD').length,
      failedEvents: 0,
      duplicateEvents: 0,
      reversedEvents: 0,
      avgLatencyMs: 0.82,
    },
    branches: world.branches,
    customers: world.customers,
    accounts: world.accounts,
    beneficiaries: world.beneficiaries,
    merchants: world.merchants,
    journals: world.journals,
    transactions: world.transactions,
    holds: [] as AccountHold[],
    tradeInstruments: world.tradeInstruments,
    rules: DEFAULT_TWIN_RULES.map((r) => ({ ...r })),
    ruleChangeHistory: [] as TwinRuleAuditRecord[],
    lastReconciliation: DoubleEntryLedgerEngine.verifyAllJournals(world.journals),
    lastStressResult: null as StressExperimentResult | null,
    savedStressRuns: [] as Array<{ id: string; label: string; cfg: Omit<StressExperimentConfig, 'rules'>; result: StressExperimentResult }>,
    mfsSingleTxLimitBdt: DEFAULT_MFS_SINGLE_TX_LIMIT_BDT,
    lastScenarioId: null as string | null,
  };
}

export const useTwinStore = create<TwinState>()((set, get) => ({
  ...createInitialTwinSlice(),

  setMfsSingleTxLimitBdt: (limitBdt) => {
    set({ mfsSingleTxLimitBdt: Math.max(10000, Math.round(limitBdt)) });
  },

  configureProfile: (profileId) => {
    const profile = SIMULATION_PROFILES[profileId];
    const next = createInitialTwinSlice({
      profile: profileId,
      activeCustomers: profile.activeCustomers,
      activeAccounts: profile.activeAccounts,
      batchSize: profile.batchSize,
      internationalRatioPct: profile.internationalRatioPct,
      suspiciousRatioPct: profile.suspiciousRatioPct,
    });
    set(next);
  },

  updateConfig: (partial) =>
    set((s) => ({
      config: { ...s.config, ...partial },
    })),

  startSimulation: () => set({ isSimulationRunning: true }),
  pauseSimulation: () => set({ isSimulationRunning: false }),
  stopSimulation: () => set({ isSimulationRunning: false }),

  resetDigitalTwin: (newSeed) => {
    const seed = newSeed ?? get().config.seed;
    const fresh = createInitialTwinSlice({ ...get().config, seed });
    set(fresh);
    const tier3Count = fresh.transactions.filter((t) => t.decisionTier === 3 && t.lifecycleState === 'SETTLED').length;
    const flaggedAlerts = fresh.transactions
      .filter((t) => t.decisionTier === 1 || t.decisionTier === 2)
      .map((t) => twinTransactionToAlert(t, fresh.customers));
    useAppStore.setState((s) => ({
      alerts: flaggedAlerts.length > 0 ? flaggedAlerts : s.alerts,
      baselineTier3Cleared: tier3Count,
    }));
  },

  stepSimulationBatch: () => {
    const state = get();
    const tick = state.simTickCounter + 1;
    const rng = createSeededRng(state.config.seed + tick * 7919);

    const accounts = state.accounts.map((a) => ({ ...a }));
    const acctMap = new Map(accounts.map((a) => [a.id, a]));
    const custMap = new Map(state.customers.map((c) => [c.id, c]));
    const journals = [...state.journals];
    const ledger = new DoubleEntryLedgerEngine(acctMap);

    const nonGl = accounts.filter((a) => a.type !== 'INTERNAL_GL' && a.status === 'ACTIVE');
    const createdTxs: TwinTransaction[] = [];
    const batchCount = Math.max(1, Math.min(25, state.config.batchSize));

    let settledDelta = 0;
    let pendingDelta = 0;
    let failedDelta = 0;

    // Decide whether to mix a realistic scenario event into this tick
    const shouldInjectSuspicious =
      state.config.mode === 'SUSPICIOUS_ONLY' ||
      (state.config.mode === 'MIXED' && rng() * 100 < state.config.suspiciousRatioPct * 1.8);

    if (shouldInjectSuspicious && state.config.enabledTypologies.length > 0) {
      const typIdx = Math.floor(rng() * state.config.enabledTypologies.length);
      const typ = state.config.enabledTypologies[typIdx]!;
      const bundle = generateTypologyScenario(typ, nonGl, Date.now() + tick * 1000);
      for (const stx of bundle.transactions) {
        const evalRes = evaluateTransactionAml(stx, state.transactions, acctMap, custMap, state.rules);
        stx.riskScore = evalRes.riskScore;
        stx.decisionTier = evalRes.decisionTier;
        stx.riskClassification = evalRes.riskClassification;
        stx.triggeredRules = evalRes.triggeredRules;
        stx.explanationSummary = evalRes.explanationSummary;

        if (evalRes.decisionTier === 1) {
          const auth = ledger.authorizeAndReserve(stx);
          if (auth.ok) {
            stx.lifecycleState = 'ON_HOLD';
            pendingDelta++;
          } else {
            failedDelta++;
          }
        } else {
          const res = ledger.settleTransaction(stx, journals);
          if (res.ok) settledDelta++;
          else failedDelta++;
        }
        createdTxs.push(stx);
      }
    }

    const domRails: PaymentRail[] = ['RTGS', 'BEFTN', 'NPSB', 'MFS_BKASH', 'MFS_NAGAD', 'INTERNAL'];
    const intlRails: PaymentRail[] = ['SWIFT_MT103', 'ISO20022_PACS008', 'SWIFT_MT202'];
    const channels: PaymentChannel[] = ['INTERNET', 'MOBILE_APP', 'POS', 'BRANCH', 'CORPORATE_PORTAL', 'QR'];

    const remaining = state.config.mode === 'SUSPICIOUS_ONLY' ? 0 : Math.max(1, batchCount - createdTxs.length);
    for (let i = 0; i < remaining; i++) {
      if (nonGl.length < 2) break;
      const src = nonGl[Math.floor(rng() * nonGl.length)]!;
      let dst = nonGl[Math.floor(rng() * nonGl.length)]!;
      if (dst.id === src.id) dst = nonGl[(nonGl.indexOf(src) + 1) % nonGl.length]!;

      const isIntl = rng() * 100 < state.config.internationalRatioPct;
      const rail = isIntl
        ? intlRails[Math.floor(rng() * intlRails.length)]!
        : domRails[Math.floor(rng() * domRails.length)]!;
      const channel = channels[Math.floor(rng() * channels.length)]!;
      const ccy: TwinCurrency = rail.startsWith('SWIFT') || rail.startsWith('ISO20022') ? 'USD' : 'BDT';

      const cust = custMap.get(src.customerId);
      const baseTicketUsd = cust ? Math.max(40, (cust.expectedMonthlyActivityUsd / 30) * (0.3 + rng() * 1.4)) : 450;
      const amount = Number(
        Math.min(
          Math.max(10, src.availableBalance * 0.12),
          convertCurrency(baseTicketUsd, 'USD', ccy)
        ).toFixed(2)
      );
      if (amount <= 1) continue;

      const fee = computeRailFee(amount, ccy, rail);
      const txId = `TX-SIM-${tick}-${i}-${Math.floor(rng() * 9000 + 1000)}`;
      const tx: TwinTransaction = {
        id: txId,
        originalRef: `SIMREF-${tick}-${i}`,
        idempotencyKey: `IDEM-${txId}`,
        customerId: src.customerId,
        sourceAccountId: src.id,
        destinationAccountId: dst.id,
        amount,
        currency: ccy,
        exchangeRateToBdt: BDT_PER_UNIT[ccy],
        convertedAmountBdt: Math.round(amount * BDT_PER_UNIT[ccy]),
        convertedAmountUsd: Number(((amount * BDT_PER_UNIT[ccy]) / 120).toFixed(2)),
        feeAmount: fee,
        timestamp: new Date().toISOString(),
        channel,
        rail,
        txType: isIntl ? 'CROSS_BORDER_WIRE' : 'DOMESTIC_TRANSFER',
        originCountry: 'BGD',
        destinationCountry: isIntl ? (rng() > 0.5 ? 'SGP' : 'GBR') : 'BGD',
        branchId: src.branchId,
        counterpartyBankBic: isIntl ? 'DBSSSGSG' : 'BDMKBDDH',
        paymentPurpose: (PURPOSE_CATALOG_BY_ACCOUNT_TYPE[src.type] ?? PURPOSE_CATALOG_BY_ACCOUNT_TYPE.CURRENT)[i % (PURPOSE_CATALOG_BY_ACCOUNT_TYPE[src.type]?.length || 1)]!,
        paymentReference: `PAY-${tick}${i}`,
        lifecycleState: 'INITIATED',
        riskClassification: 'LOW',
        riskScore: 0.05,
        decisionTier: 3,
        triggeredRules: [],
        explanationSummary: '',
        relatedTxIds: [],
        groundTruthLabel: 0,
        latencyMs: Number((0.22 + rng() * 0.22).toFixed(2)),
      };

      const evalRes = evaluateTransactionAml(tx, state.transactions, acctMap, custMap, state.rules);
      tx.riskScore = evalRes.riskScore;
      tx.decisionTier = evalRes.decisionTier;
      tx.riskClassification = evalRes.riskClassification;
      tx.triggeredRules = evalRes.triggeredRules;
      tx.explanationSummary = evalRes.explanationSummary;

      if (tx.decisionTier === 1) {
        const auth = ledger.authorizeAndReserve(tx, state.mfsSingleTxLimitBdt);
        if (auth.ok) {
          tx.lifecycleState = 'ON_HOLD';
          pendingDelta++;
        } else {
          failedDelta++;
        }
        createdTxs.push(tx);
      } else {
        const res = ledger.settleTransaction(tx, journals);
        if (res.ok) settledDelta++;
        else failedDelta++;
        createdTxs.push(res.transaction);
      }
    }

    const nextTxs = [...createdTxs.reverse(), ...state.transactions].slice(0, 600);
    const nextJournals = journals.slice(0, 600);

    set({
      simTickCounter: tick,
      accounts,
      journals: nextJournals,
      transactions: nextTxs,
      lastReconciliation: DoubleEntryLedgerEngine.verifyAllJournals(nextJournals),
      metrics: {
        ...state.metrics,
        generatedEvents: state.metrics.generatedEvents + createdTxs.length,
        settledEvents: state.metrics.settledEvents + settledDelta,
        pendingEvents: state.metrics.pendingEvents + pendingDelta,
        failedEvents: state.metrics.failedEvents + failedDelta,
        avgLatencyMs: Number((0.76 + rng() * 0.14).toFixed(2)),
      },
    });

    const batchAlerts = createdTxs
      .filter((t) => t.decisionTier === 1 || t.decisionTier === 2)
      .map((t) => twinTransactionToAlert(t, state.customers));
    const batchTier3 = createdTxs.filter((t) => t.decisionTier === 3).length;
    const batchVolUsd = createdTxs.reduce((acc, t) => acc + t.convertedAmountUsd, 0);
    useAppStore.setState((s) => {
      const existingIds = new Set(s.alerts.map((a) => a.id));
      const newOnes = batchAlerts.filter((a) => !existingIds.has(a.id));
      return {
        alerts: newOnes.length > 0 ? [...newOnes, ...s.alerts] : s.alerts,
        baselineTier3Cleared: s.baselineTier3Cleared + batchTier3,
        totalVolumeUsd24h: Number((s.totalVolumeUsd24h + batchVolUsd).toFixed(2)),
      };
    });

    return createdTxs;
  },

  injectScenario: (typology) => {
    const appState = useAppStore.getState();
    if (appState.currentBanker.role === 'AUDITOR' || appState.currentBanker.role === 'MODEL_AUDITOR') {
      appState.addToast('Read-Only Auditor Role', 'Auditors cannot inject synthetic scenarios.', 'critical');
      return { scenarioId: 'BLOCKED-AUDITOR', transactions: [] };
    }
    const state = get();
    const accounts = state.accounts.map((a) => ({ ...a }));
    const acctMap = new Map(accounts.map((a) => [a.id, a]));
    const custMap = new Map(state.customers.map((c) => [c.id, c]));
    const journals = [...state.journals];
    const ledger = new DoubleEntryLedgerEngine(acctMap);

    const bundle = generateTypologyScenario(typology, accounts, Date.now());
    let settledDelta = 0;
    let pendingDelta = 0;
    const syncedAlerts: CommercialAlert[] = [];

    for (const tx of bundle.transactions) {
      const evalRes = evaluateTransactionAml(tx, state.transactions, acctMap, custMap, state.rules);
      tx.riskScore = evalRes.riskScore;
      tx.decisionTier = evalRes.decisionTier;
      tx.riskClassification = evalRes.riskClassification;
      tx.triggeredRules = evalRes.triggeredRules;
      tx.explanationSummary = evalRes.explanationSummary;

      if (evalRes.decisionTier === 1) {
        const auth = ledger.authorizeAndReserve(tx, state.mfsSingleTxLimitBdt);
        if (auth.ok) {
          tx.lifecycleState = 'ON_HOLD';
          pendingDelta++;
        }
      } else {
        const postRes = ledger.settleTransaction(tx, journals);
        if (postRes.ok) settledDelta++;
      }

      if (tx.decisionTier === 1 || tx.decisionTier === 2) {
        syncedAlerts.push(twinTransactionToAlert(tx, state.customers));
      }
    }

    const nextTxs = [...bundle.transactions.slice().reverse(), ...state.transactions].slice(0, 600);
    const nextJournals = journals.slice(0, 600);

    set({
      accounts,
      journals: nextJournals,
      transactions: nextTxs,
      lastScenarioId: bundle.scenarioId,
      lastReconciliation: DoubleEntryLedgerEngine.verifyAllJournals(nextJournals),
      metrics: {
        ...state.metrics,
        generatedEvents: state.metrics.generatedEvents + bundle.transactions.length,
        settledEvents: state.metrics.settledEvents + settledDelta,
        pendingEvents: state.metrics.pendingEvents + pendingDelta,
      },
    });

    if (syncedAlerts.length > 0) {
      useAppStore.setState((s) => {
        const existing = new Set(s.alerts.map((a) => a.id));
        const uniqueNew = syncedAlerts.filter((a) => !existing.has(a.id));
        return {
          alerts: [...uniqueNew, ...s.alerts],
          totalVolumeUsd24h: Number(
            (s.totalVolumeUsd24h + bundle.transactions.reduce((acc, t) => acc + t.convertedAmountUsd, 0)).toFixed(2)
          ),
        };
      });
      void appState.logAuditAction(
        'SCENARIO_INJECTED',
        `Injected ${typology} (${bundle.scenarioId}) yielding ${syncedAlerts.length} synchronized alert(s).`,
        bundle.transactions[0]?.sourceAccountId || 'SIMULATION'
      );
    }

    return { scenarioId: bundle.scenarioId, transactions: bundle.transactions };
  },

  postManualTransfer: (params) => {
    const appState = useAppStore.getState();
    if (appState.currentBanker.role === 'AUDITOR' || appState.currentBanker.role === 'MODEL_AUDITOR') {
      return { ok: false, error: 'Read-only Auditor role cannot initiate ledger transfers.' };
    }
    const state = get();
    const idemKey = params.idempotencyKey?.trim() || `IDEM-MAN-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Check existing journal by idempotency key across current store journals
    const dupTx = state.transactions.find((t) => t.idempotencyKey === idemKey);
    if (dupTx) {
      set((s) => ({
        metrics: { ...s.metrics, duplicateEvents: s.metrics.duplicateEvents + 1 },
      }));
      return {
        ok: true,
        duplicate: true,
        tx: { ...dupTx, isDuplicateAttempt: true },
      };
    }

    const railCheck = validateRailCurrencyAndLimits(
      params.rail,
      params.currency,
      Math.round(params.amount * BDT_PER_UNIT[params.currency]),
      state.mfsSingleTxLimitBdt
    );
    if (!railCheck.ok) {
      return { ok: false, error: railCheck.error };
    }

    const accounts = state.accounts.map((a) => ({ ...a }));
    const acctMap = new Map(accounts.map((a) => [a.id, a]));
    const custMap = new Map(state.customers.map((c) => [c.id, c]));
    const journals = [...state.journals];
    const ledger = new DoubleEntryLedgerEngine(acctMap);

    const src = acctMap.get(params.sourceAccountId);
    if (!src) return { ok: false, error: 'Source account not found.' };

    const fee = computeRailFee(params.amount, params.currency, params.rail);
    manualTxCounter += 1;
    const txId = `TX-MAN-${Date.now().toString(36).toUpperCase()}-${manualTxCounter}`;
    const tx: TwinTransaction = {
      id: txId,
      originalRef: `MAN-${Date.now().toString().slice(-6)}`,
      idempotencyKey: idemKey,
      customerId: src.customerId,
      sourceAccountId: params.sourceAccountId,
      destinationAccountId: params.destinationAccountId,
      amount: params.amount,
      currency: params.currency,
      exchangeRateToBdt: BDT_PER_UNIT[params.currency],
      convertedAmountBdt: Math.round(params.amount * BDT_PER_UNIT[params.currency]),
      convertedAmountUsd: Number(((params.amount * BDT_PER_UNIT[params.currency]) / 120).toFixed(2)),
      feeAmount: fee,
      timestamp: new Date().toISOString(),
      channel: params.channel,
      rail: params.rail,
      txType: params.rail.startsWith('SWIFT') || params.rail.startsWith('ISO20022') ? 'CROSS_BORDER_WIRE' : 'DOMESTIC_TRANSFER',
      originCountry: 'BGD',
      destinationCountry: params.rail.startsWith('SWIFT') ? 'ARE' : 'BGD',
      branchId: src.branchId,
      counterpartyBankBic: params.rail.startsWith('SWIFT') ? 'EBILAEAD' : 'BDMKBDDH',
      paymentPurpose: params.purpose,
      paymentReference: params.purpose.slice(0, 24),
      lifecycleState: 'INITIATED',
      riskClassification: 'LOW',
      riskScore: 0.1,
      decisionTier: 3,
      triggeredRules: [],
      explanationSummary: '',
      relatedTxIds: [],
      groundTruthLabel: 0,
      latencyMs: 0.41,
    };

    const evalRes = evaluateTransactionAml(tx, state.transactions, acctMap, custMap, state.rules);
    tx.riskScore = evalRes.riskScore;
    tx.decisionTier = evalRes.decisionTier;
    tx.riskClassification = evalRes.riskClassification;
    tx.triggeredRules = evalRes.triggeredRules;
    tx.explanationSummary = evalRes.explanationSummary;

    let holds = state.holds;
    if (params.forcePending || evalRes.decisionTier === 1) {
      const auth = ledger.authorizeAndReserve(tx);
      if (!auth.ok) {
        set((s) => ({
          transactions: [tx, ...s.transactions].slice(0, 600),
          metrics: { ...s.metrics, failedEvents: s.metrics.failedEvents + 1 },
        }));
        return { ok: false, error: auth.error, tx };
      }
      tx.lifecycleState = params.forcePending ? 'SETTLEMENT_PENDING' : 'ON_HOLD';
      if (auth.hold) holds = [auth.hold, ...holds];
      set((s) => ({
        accounts,
        holds,
        transactions: [tx, ...s.transactions].slice(0, 600),
        metrics: {
          ...s.metrics,
          generatedEvents: s.metrics.generatedEvents + 1,
          pendingEvents: s.metrics.pendingEvents + 1,
        },
      }));
      return { ok: true, tx };
    }

    const postRes = ledger.settleTransaction(tx, journals);
    if (!postRes.ok) {
      set((s) => ({
        transactions: [postRes.transaction, ...s.transactions].slice(0, 600),
        metrics: { ...s.metrics, failedEvents: s.metrics.failedEvents + 1 },
      }));
      return { ok: false, error: postRes.error, tx: postRes.transaction };
    }

    set((s) => ({
      accounts,
      journals: journals.slice(0, 600),
      transactions: [postRes.transaction, ...s.transactions].slice(0, 600),
      lastReconciliation: DoubleEntryLedgerEngine.verifyAllJournals(journals),
      metrics: {
        ...s.metrics,
        generatedEvents: s.metrics.generatedEvents + 1,
        settledEvents: s.metrics.settledEvents + 1,
      },
    }));

    return { ok: true, tx: postRes.transaction };
  },

  reverseSettledTransaction: (txId, reason) => {
    const appState = useAppStore.getState();
    if (appState.currentBanker.role === 'AUDITOR' || appState.currentBanker.role === 'MODEL_AUDITOR') {
      return { ok: false, error: 'Read-only Auditor role cannot reverse ledger transactions.' };
    }
    const state = get();
    const target = state.transactions.find((t) => t.id === txId);
    if (!target) return { ok: false, error: 'Transaction not found.' };

    const accounts = state.accounts.map((a) => ({ ...a }));
    const acctMap = new Map(accounts.map((a) => [a.id, a]));
    const journals = [...state.journals];
    const ledger = new DoubleEntryLedgerEngine(acctMap);

    const txCopy = { ...target };
    const revRes = ledger.reverseTransaction(txCopy, journals, reason);
    if (!revRes.ok) {
      return { ok: false, error: revRes.error };
    }

    set((s) => ({
      accounts,
      journals: journals.slice(0, 600),
      transactions: s.transactions.map((t) => (t.id === txId ? txCopy : t)),
      lastReconciliation: DoubleEntryLedgerEngine.verifyAllJournals(journals),
      metrics: { ...s.metrics, reversedEvents: s.metrics.reversedEvents + 1 },
    }));

    return { ok: true };
  },

  runReconciliation: () => {
    const summary = DoubleEntryLedgerEngine.verifyAllJournals(get().journals);
    set({ lastReconciliation: summary });
    return summary;
  },

  updateRuleDefinition: (ruleId, thresholdValue, enabled, actorName, reason) => {
    set((s) => {
      const target = s.rules.find((r) => r.id === ruleId);
      if (!target) return s;
      const parts = target.version.split('.').map(Number);
      const nextVer = `${parts[0] || 1}.${(parts[1] || 0) + 1}.0`;
      const logRow: TwinRuleAuditRecord = {
        timestamp: new Date().toISOString(),
        ruleId,
        previousThreshold: target.thresholdValue,
        newThreshold: thresholdValue,
        version: nextVer,
        changedBy: actorName,
        reason,
      };
      return {
        rules: s.rules.map((r) =>
          r.id === ruleId ? { ...r, thresholdValue, enabled, version: nextVer } : r
        ),
        ruleChangeHistory: [logRow, ...s.ruleChangeHistory],
      };
    });
  },

  executeStressExperiment: (cfg) => {
    const state = get();
    const res = runStressTestExperiment({ ...cfg, rules: state.rules }, state.accounts, state.customers);
    const runEntry = {
      id: `RUN-${cfg.seed}-${cfg.suspiciousPrevalencePct}-${cfg.decisionThreshold}`,
      label: `Seed ${cfg.seed} · ${cfg.suspiciousPrevalencePct}% prev · τ=${cfg.decisionThreshold.toFixed(2)}`,
      cfg,
      result: res,
    };
    set((s) => ({
      lastStressResult: res,
      savedStressRuns: [runEntry, ...s.savedStressRuns.filter((r) => r.id !== runEntry.id)].slice(0, 6),
    }));
    return res;
  },
}));
