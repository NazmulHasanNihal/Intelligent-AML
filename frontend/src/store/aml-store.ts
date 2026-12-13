'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { toast } from 'sonner';
import { BANKER_PERSONAS, BankingRole, BankerProfile, canRevealPii } from '@/lib/auth/session';
import { backendClient } from '@/lib/api/backendClient';
import { IS_ONPREM_MODE, APP_MODE } from '@/lib/config/env';
import type { EngineExecutionMode } from '@/lib/backend-bridge';
import {
  AuditBlock,
  createChainedAuditEntry,
  getAuditChain,
  setAuditChain,
  tamperAuditBlock,
  restoreAuditChain,
} from '@/lib/audit/hashChain';
import { JurisdictionCode, JURISDICTIONS } from '@/lib/compliance/jurisdictions';
import { getRelativeDateIso } from '@/lib/compliance/labels';
import {
  CommercialAlert,
  CommercialCase,
  CommercialCustomer,
  WatchlistScreeningRecord,
  CashThresholdReport,
  BASELINE_TIER3_CLEARED,
  generateFullAlertQueue,
  INITIAL_CASES,
  INITIAL_CUSTOMERS,
  INITIAL_SCREENING_RECORDS,
  INITIAL_CTR_RECORDS,
} from '@/lib/data/commercialSeed';
import { screenWatchlistCandidate } from '@/lib/screening/watchlistRegistry';
import { Language, DisplayCurrency, TRANSLATIONS } from '@/lib/i18n/translations';
import { formatCurrencyAmount } from '@/lib/i18n/formatters';
import { streamService } from '@/lib/streamGenerator';
import { buildUnifiedInitialAlerts } from '@/lib/telemetry/unifiedMetrics';
import { indexedDbStorage } from './aml-idb-storage';
import { canApproveCase } from '@/lib/auth/session';

export interface LiveTransactionItem {
  id: string;
  time: string;
  entityName: string;
  counterpartyName: string;
  amount: number;
  amountBdt: number;
  rail: string;
  tierCode: 1 | 2 | 3;
  riskScore: number;
  decisionLabel: string;
  latencyMs: number;
}

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'critical' | 'accent';
}

export interface NotificationItem {
  id: string;
  timestamp: string;
  title: string;
  description: string;
  type: 'SLA_WARNING' | 'FOUR_EYES_REQUEST' | 'RFI_UPLOAD' | 'SANCTIONS_INTERDICTION';
  read: boolean;
  linkedHref?: string;
}

export interface MergedClusterRecord {
  id: string;
  primaryAccount: string;
  mergedAccounts: string[];
  mergedAt: string;
  mergedBy: string;
}

export type DateRangeWindow = '24H' | '7D' | '30D' | 'QTD';

export interface UnifiedBankingState {
  // Global Analytical Time Window
  dateRange: DateRangeWindow;
  setDateRange: (range: DateRangeWindow) => void;

  // i18n & Currency Engine
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  displayCurrency: DisplayCurrency;
  setDisplayCurrency: (curr: DisplayCurrency) => void;
  toggleDisplayCurrency: () => void;
  t: (key: keyof typeof TRANSLATIONS['en']) => string;
  formatMoney: (amountBdt: number) => string;

  // Density & Shell State
  density: 'comfortable' | 'compact';
  densityMode: 'comfortable' | 'compact';
  setDensity: (mode: 'comfortable' | 'compact') => void;
  setDensityMode: (mode: 'comfortable' | 'compact') => void;
  hotkeysEnabled: boolean;
  setHotkeysEnabled: (enabled: boolean) => void;
  ctrThresholdBdt: number;
  setCtrThresholdBdt: (val: number) => void;

  // Multi-Jurisdiction Engine
  jurisdiction: JurisdictionCode;
  activeJurisdiction: JurisdictionCode;
  setJurisdiction: (j: JurisdictionCode) => void;
  setActiveJurisdiction: (j: JurisdictionCode) => void;

  // Engine Mode (Hybrid BFF)
  engineMode: EngineExecutionMode;
  setEngineMode: (mode: EngineExecutionMode) => void;
  refreshEngineHealth: () => Promise<void>;

  // Active Banker & Role Switcher
  currentBanker: BankerProfile;
  session: {
    role: BankingRole;
    userName: string;
    institution: string;
  };
  switchBankerRole: (role: BankingRole) => void;
  isRoleModalOpen: boolean;
  setRoleModalOpen: (open: boolean) => void;

  // 4-Eyes Dual Sign-off Modal
  isFourEyesModalOpen: boolean;
  fourEyesTargetAction: string | null;
  fourEyesTargetAccount: string | null;
  fourEyesDetails: any;
  fourEyesOnApproved: (() => void) | null;
  fourEyesApprovedChecker: BankerProfile | null;
  openFourEyesModal: (action: string, account: string, onApproved?: () => void) => void;
  closeFourEyesModal: () => void;
  setFourEyesModalOpen: (open: boolean, config?: any) => void;

  // Global Shell Drawers / Modals
  isCommandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  isNotificationDrawerOpen: boolean;
  setNotificationDrawerOpen: (open: boolean) => void;
  isConnectorsOpen: boolean;
  setConnectorsOpen: (open: boolean) => void;
  isShortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;
  isMobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;

  // Ingestion Stream Controls
  isLiveStreamActive: boolean;
  isStreamRunning: boolean;
  streamSpeed: number;
  toggleLiveStream: () => void;
  toggleStreamRunning: () => void;
  setStreamSpeed: (speed: number) => void;
  consumerLag: number;
  liveTps: number;
  totalVolumeUsd24h: number;
  liveTransactions: LiveTransactionItem[];
  processSimulatedTick: () => void;
  triggerScenarioSimulation: (
    scenario: 'overpriced-trade' | 'split-cash' | 'offshore-loop' | 'clean-payroll'
  ) => void;

  // Global PII Masking with Audited 60-Second Reveal
  piiRevealedUntil: number;
  revealPii: () => Promise<void>;
  remaskPii: () => void;
  isPiiRevealed: () => boolean;

  // Toast Notifications & Bell Drawer
  toasts: ToastItem[];
  addToast: (title: string, message: string, type?: ToastItem['type']) => void;
  removeToast: (id: string) => void;
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  clearAllNotifications: () => void;

  // Collections & Telemetry Baseline (Single Source of Truth)
  baselineTier3Cleared: number;
  alerts: CommercialAlert[];
  cases: CommercialCase[];
  customers: CommercialCustomer[];
  screeningRecords: WatchlistScreeningRecord[];
  ctrRecords: CashThresholdReport[];
  auditLedger: AuditBlock[];
  whitelistedEntities: string[];
  mergedClusters: MergedClusterRecord[];

  // Cross-Module Operational Actions
  freezeAccount: (accountId: string, reason: string) => Promise<void>;
  whitelistEntity: (accountOrId: string, entityName: string, reason: string) => Promise<void>;
  revokeWhitelistEntity: (accountOrId: string) => Promise<void>;
  mergeEntityCluster: (primaryAccount: string, mergedAccounts: string[]) => Promise<void>;
  batchIngestAlerts: (incoming: CommercialAlert[]) => Promise<void>;
  assignAlert: (alertId: string, assignee: string) => void;
  batchAssignAlerts: (alertIds: string[], assignee: string) => void;
  dismissAlert: (alertId: string, reason: string) => void;
  batchDismissAlerts: (alertIds: string[], reason: string) => void;
  overrideAlertScore: (
    alertId: string,
    newScore: number,
    newTier: 'Tier 1 Hold' | 'Tier 2 Review' | 'Tier 3 Clear',
    justificationCode: string,
    notes: string
  ) => Promise<boolean>;
  escalateToCase: (alertIds: string[] | string, title?: string, slaHours?: number) => CommercialCase;
  createCase: (caseData: any) => CommercialCase;
  addAuditEntry: (
    entryOrAction:
      | string
      | {
          eventType?: string;
          action?: string;
          entityId?: string;
          targetAccount?: string;
          details: string;
          actionBy?: string;
        },
    details?: string,
    targetAccount?: string
  ) => Promise<void>;
  injectAlert: (alert: CommercialAlert) => void;
  addCaseNote: (caseId: string, note: string) => void;
  updateCaseMilestone: (
    caseId: string,
    milestoneIndex: number,
    status: 'COMPLETE' | 'IN_PROGRESS' | 'PENDING'
  ) => void;
  reorderCaseEvidence: (caseId: string, orderedNames: string[]) => void;
  attachCaseEvidence: (
    caseId: string,
    evidence: { name: string; type: string; sha256: string; size: string }
  ) => void;
  signOffCase: (caseId: string, status?: CommercialCase['status']) => { ok: boolean; error?: string };
  draftAndSubmitSar: (caseId: string, narrative: string, submit?: boolean) => { ok: boolean; error?: string };
  dispositionScreening: (
    recordId: string,
    disposition: WatchlistScreeningRecord['disposition'],
    reason?: string
  ) => void;
  addScreeningSearch: (
    name: string,
    account?: string,
    country?: string,
    dob?: string,
    nationalId?: string,
    config?: { autoFreezeThreshold?: number; quarantineThreshold?: number }
  ) => WatchlistScreeningRecord;
  updateCustomerRiskRating: (
    customerId: string,
    newRating: CommercialCustomer['riskRating'],
    reason: string
  ) => void;
  triggerEddRefresh: (customerId: string) => void;

  // WORM Audit & Tamper Test
  logAuditAction: (
    action: string,
    details: string,
    targetAccount?: string,
    makerName?: string,
    checkerName?: string
  ) => Promise<void>;
  simulateTamperTest: (blockSequence: number) => void;
  restoreValidChain: () => void;

  // Graph Studio Shared State
  camouflageDelta: number;
  setCamouflageDelta: (delta: number) => void;
  graphTimelineStep: number;
  setGraphTimelineStep: (step: number) => void;
  egoHopDistance: number;
  setEgoHopDistance: (hops: number) => void;

  // Operational Environment & Backend Sync
  appMode: 'demo' | 'onprem';
  backendStatus: 'connected' | 'disconnected' | 'syncing' | 'idle';
  backendError: string | null;
  syncWithBackend: () => Promise<void>;

  // Reset to Pristine Certified Clean Workspace
  resetWorkspaceData: () => void;
}

export const useAppStore = create<UnifiedBankingState>()(
  persist(
    (set, get) => ({
      // Operational Environment & Backend Sync
      appMode: APP_MODE,
      engineMode: 'serverless-demo',
      setEngineMode: (engineMode) => set({ engineMode }),
      refreshEngineHealth: async () => {
        if (typeof window === 'undefined') return;
        try {
          const res = await fetch('/api/v1/health', { cache: 'no-store' });
          const headerMode = res.headers.get('X-AML-Engine-Mode');
          const data = await res.json().catch(() => null);
          const resolvedMode: EngineExecutionMode =
            headerMode === 'fastapi-live' || data?.mode === 'fastapi-live'
              ? 'fastapi-live'
              : 'serverless-demo';
          set({
            engineMode: resolvedMode,
            backendStatus: resolvedMode === 'fastapi-live' ? 'connected' : 'idle',
          });
        } catch {
          set({ engineMode: 'serverless-demo' });
        }
      },
      backendStatus: 'idle',
      backendError: null,
      syncWithBackend: async () => {
        if (!IS_ONPREM_MODE) {
          set({ backendStatus: 'idle', backendError: null });
          return;
        }
        set({ backendStatus: 'syncing', backendError: null });
        try {
          const [alertsData] = await Promise.all([
            backendClient.getAlerts({ limit: 100 }),
            backendClient.getCases(),
          ]);
          if (alertsData && alertsData.alerts) {
            const mappedAlerts: CommercialAlert[] = alertsData.alerts.map((a) => {
              const isT1 = a.tier === 'Tier 1' || a.tier.includes('1');
              const isT2 = a.tier === 'Tier 2' || a.tier.includes('2');
              return {
                id: a.id,
                timestamp: a.timestamp,
                account: a.target_account,
                entityName: a.target_account.includes('EBLB') || a.target_account.includes('BDM')
                  ? 'Padma Loom & Agro Export Ltd (Synthetic)'
                  : 'Commercial Trading Client',
                amount: a.amount_usd,
                amountBdt: a.amount_usd * 120.0,
                rail: 'ISO 20022 RTGS',
                bic: 'BDMKBDDH',
                counterparty: a.counterparty,
                counterpartyName: 'Coral Dunes Commodities FZE',
                counterpartyBic: 'EBILAEAD',
                counterpartyCountry: 'UAE',
                tier: isT1 ? 'Tier 1 Hold' : isT2 ? 'Tier 2 Review' : 'Tier 3 Clear',
                tierCode: isT1 ? 1 : isT2 ? 2 : 3,
                riskScore: a.risk_score,
                status: a.status === 'PENDING' ? 'PENDING_TRIAGE' : 'UNDER_INVESTIGATION',
                assignee: a.assignee || 'Unassigned',
                typology: a.typology,
                typologyBadge: a.typology.split(' ')[0] || 'CONDUIT',
                decisionSet:
                  a.conformal_set && a.conformal_set.length > 0
                    ? a.conformal_set.join(', ')
                    : 'PASS_THROUGH_CONDUIT',
                slaMinutesLeft: 45,
                whyFlagged:
                  'Automated spatio-temporal flow conservation trigger and BFIU MLPA 2012 compliance review',
                flowConservationRatio: 0.992,
                velocityBurstScore: 3.84,
              };
            });
            set({ alerts: mappedAlerts });
          }
          set({ backendStatus: 'connected', backendError: null });
        } catch (err: any) {
          set({
            backendStatus: 'disconnected',
            backendError: err.message || 'Failed to connect to authoritative backend',
          });
          if (IS_ONPREM_MODE) {
            throw err;
          }
        }
      },

      // i18n & Currency Engine
      language: 'en',
      setLanguage: (lang) => set({ language: lang }),
      toggleLanguage: () => set((state) => ({ language: state.language === 'en' ? 'bn' : 'en' })),
      displayCurrency: 'BDT',
      setDisplayCurrency: (curr) => set({ displayCurrency: curr }),
      toggleDisplayCurrency: () =>
        set((state) => ({ displayCurrency: state.displayCurrency === 'BDT' ? 'USD' : 'BDT' })),
      t: (key) => {
        const lang = get().language;
        return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || (key as string);
      },
      formatMoney: (amountBdt) => {
        const { language, displayCurrency } = get();
        return formatCurrencyAmount(amountBdt, displayCurrency, language);
      },

      // Density and Theme
      density: 'compact',
      densityMode: 'compact',
      setDensity: (mode) => set({ density: mode, densityMode: mode }),
      setDensityMode: (mode) => set({ density: mode, densityMode: mode }),
      dateRange: '24H',
      setDateRange: (dateRange) => set({ dateRange }),
      hotkeysEnabled: true,
      setHotkeysEnabled: (hotkeysEnabled) => set({ hotkeysEnabled }),
      ctrThresholdBdt: 1000000,
      setCtrThresholdBdt: (val) => set({ ctrThresholdBdt: Math.max(100000, Number(val) || 1000000) }),

      // Active Jurisdiction (Default BFIU)
      jurisdiction: 'BD_BFIU',
      activeJurisdiction: 'BD_BFIU',
      setJurisdiction: (j) => set({ jurisdiction: j, activeJurisdiction: j }),
      setActiveJurisdiction: (j) => {
        set({ jurisdiction: j, activeJurisdiction: j });
        const jur = JURISDICTIONS[j];
        get().addToast(
          `Jurisdiction Switched: ${jur.shortCode}`,
          `Active statutory mandate: ${jur.statutoryAct}. CTR Limit: ${jur.currencySymbol}${jur.ctrThresholdNative.toLocaleString()} ${jur.currency}.`,
          'accent'
        );
      },

      // Active Banker Persona
      currentBanker: BANKER_PERSONAS.INVESTIGATOR_L2,
      session: {
        role: 'INVESTIGATOR_L2',
        userName: BANKER_PERSONAS.INVESTIGATOR_L2.name,
        institution: BANKER_PERSONAS.INVESTIGATOR_L2.institution,
      },
      switchBankerRole: (role) => {
        const profile = BANKER_PERSONAS[role];
        set({
          currentBanker: profile,
          session: {
            role,
            userName: profile.name,
            institution: profile.institution,
          },
        });
        get().addToast(
          'Officer Role Switched',
          `Active Signatory: ${profile.name} (${profile.roleTitle})`,
          'info'
        );
      },
      isRoleModalOpen: false,
      setRoleModalOpen: (open) => set({ isRoleModalOpen: open }),

      // 4-Eyes Dual Sign-off Modal
      isFourEyesModalOpen: false,
      fourEyesTargetAction: null,
      fourEyesTargetAccount: null,
      fourEyesDetails: null,
      fourEyesOnApproved: null,
      fourEyesApprovedChecker: null,
      openFourEyesModal: (action, account, onApproved) =>
        set({
          isFourEyesModalOpen: true,
          fourEyesTargetAction: action,
          fourEyesTargetAccount: account,
          fourEyesOnApproved: onApproved || null,
          fourEyesApprovedChecker: null,
        }),
      closeFourEyesModal: () =>
        set({
          isFourEyesModalOpen: false,
          fourEyesTargetAction: null,
          fourEyesTargetAccount: null,
          fourEyesDetails: null,
          fourEyesOnApproved: null,
          fourEyesApprovedChecker: null,
        }),
      setFourEyesModalOpen: (open, config) =>
        set({
          isFourEyesModalOpen: open,
          fourEyesDetails: config || null,
          fourEyesTargetAction: config?.actionTitle || config?.action || null,
          fourEyesTargetAccount: config?.targetId || config?.targetAccount || null,
          fourEyesOnApproved: config?.onApproved || config?.onApprove || null,
        }),

      // Shell Drawers & Modals
      isCommandPaletteOpen: false,
      setCommandPaletteOpen: (open) => set({ isCommandPaletteOpen: open }),
      isNotificationDrawerOpen: false,
      setNotificationDrawerOpen: (open) => set({ isNotificationDrawerOpen: open }),
      isConnectorsOpen: false,
      setConnectorsOpen: (open) => set({ isConnectorsOpen: open }),
      isShortcutsOpen: false,
      setShortcutsOpen: (open) => set({ isShortcutsOpen: open }),
      isMobileNavOpen: false,
      setMobileNavOpen: (open) => set({ isMobileNavOpen: open }),

      // Ingestion Stream Controls
      isLiveStreamActive: true,
      isStreamRunning: true,
      streamSpeed: 1,
      toggleLiveStream: () =>
        set((s) => ({
          isLiveStreamActive: !s.isLiveStreamActive,
          isStreamRunning: !s.isStreamRunning,
        })),
      toggleStreamRunning: () =>
        set((s) => ({
          isLiveStreamActive: !s.isLiveStreamActive,
          isStreamRunning: !s.isStreamRunning,
        })),
      setStreamSpeed: (speed) =>
        set({
          streamSpeed: speed,
          liveTps: speed >= 10 ? 2480 : speed >= 5 ? 1180 : speed >= 2 ? 490 : 215,
        }),
      consumerLag: 0.34,
      liveTps: 215,
      totalVolumeUsd24h: 18429400,
      liveTransactions: [
        {
          id: 'TX-884921',
          time: '09:50:12 UTC',
          entityName: 'Turag Meridian Apparel Ltd (Synthetic)',
          counterpartyName: 'Marina Bay Clearing Pte Ltd',
          amount: 42800,
          amountBdt: 5136000,
          rail: 'SWIFT MT700 (LC)',
          tierCode: 3,
          riskScore: 0.04,
          decisionLabel: 'Tier 3 Clear',
          latencyMs: 0.42,
        },
        {
          id: 'TX-884920',
          time: '09:50:08 UTC',
          entityName: 'Padma Loom & Agro Export Ltd (Synthetic)',
          counterpartyName: 'Coral Dunes Commodities FZE',
          amount: 48500,
          amountBdt: 5820000,
          rail: 'SWIFT MT700 (LC)',
          tierCode: 1,
          riskScore: 0.984,
          decisionLabel: 'Tier 1 Hold',
          latencyMs: 0.58,
        },
        {
          id: 'TX-884919',
          time: '09:50:03 UTC',
          entityName: 'Karnafuli Alloy & Foundry Ltd (Synthetic)',
          counterpartyName: 'Domestic RTGS Settlement Hub',
          amount: 18500,
          amountBdt: 2220000,
          rail: 'RTGS (BD Bank)',
          tierCode: 3,
          riskScore: 0.03,
          decisionLabel: 'Tier 3 Clear',
          latencyMs: 0.39,
        },
      ],
      processSimulatedTick: () => {
        const currentSpeed = get().streamSpeed || 1;
        const batchCount =
          currentSpeed >= 10 ? 4 : currentSpeed >= 5 ? 3 : currentSpeed >= 2 ? 2 : 1;

        for (let b = 0; b < batchCount; b++) {
          const raw = streamService.generateSyntheticTransaction() as Record<string, any>;
          const tierCode: 1 | 2 | 3 = raw.tierCode === 1 ? 1 : raw.tierCode === 2 ? 2 : 3;
          const decisionLabel =
            tierCode === 1 ? 'Tier 1 Hold' : tierCode === 2 ? 'Tier 2 Review' : 'Tier 3 Clear';
          const currency = String(raw.currency || 'USD');
          const rawAmount = Number(raw.amount) || 1250;
          const amountBdt =
            currency === 'BDT'
              ? Math.round(rawAmount)
              : Number(raw.amountBdt) || Math.round(rawAmount * 120);
          const amountUsd = Number((amountBdt / 120).toFixed(2));
          const sourceAcc = String(raw.sourceAccount || 'BDM-0104-48291092');
          const railStr = String(raw.rail || 'RTGS (BD Bank)');

          const liveItem: LiveTransactionItem = {
            id: String(raw.id || `TX-${Math.floor(100000 + Math.random() * 900000)}`),
            time: String(raw.timestamp || new Date().toISOString().substring(11, 19) + ' UTC'),
            entityName: String(raw.sourceEntity || 'Commercial Client'),
            counterpartyName: String(raw.targetEntity || 'Settlement Counterparty'),
            amount: amountUsd,
            amountBdt,
            rail: railStr,
            tierCode,
            riskScore: Number(raw.riskScore) || 0.04,
            decisionLabel,
            latencyMs: Number((0.22 + Math.random() * 0.24).toFixed(2)),
          };

          set((s) => {
            const nextLive = [liveItem, ...s.liveTransactions].slice(0, 20);
            const nextLag = Number((0.22 + Math.random() * 0.22).toFixed(2));
            const baseTps =
              s.streamSpeed >= 10 ? 2480 : s.streamSpeed >= 5 ? 1180 : s.streamSpeed >= 2 ? 490 : 215;
            const nextTps = Math.round(baseTps + (Math.random() * 34 - 17));
            const nextVol = Number((s.totalVolumeUsd24h + amountUsd).toFixed(2));

            // Update customer turnover if this account is tracked
            const updatedCustomers = s.customers.map((c) => {
              if (c.accountNumber !== sourceAcc && c.name !== liveItem.entityName) return c;
              const nextActual = Math.round(c.actualMonthlyTurnoverUsd + amountUsd);
              return {
                ...c,
                actualMonthlyTurnoverUsd: nextActual,
                turnoverVarianceMultiplier: Number(
                  (nextActual / Math.max(1, c.declaredMonthlyTurnoverUsd)).toFixed(2)
                ),
              };
            });

            // Auto-record Large Cash / CTR entry on local rails >= 80% of configured threshold
            let nextCtrs = s.ctrRecords;
            const isLocalRail =
              railStr.includes('RTGS') ||
              railStr.includes('BEFTN') ||
              railStr.includes('MFS') ||
              railStr.includes('Cash');
            const limit = s.ctrThresholdBdt || 1000000;
            if (isLocalRail && amountBdt >= limit * 0.8) {
              const ctrEntry: CashThresholdReport = {
                id: `CTR-2026-${Math.floor(4000 + Math.random() * 5999)}`,
                timestamp: liveItem.time,
                accountNumber: sourceAcc,
                entityName: liveItem.entityName,
                branch: railStr.includes('MFS') ? 'MFS Clearing Hub' : 'Motijheel Main Branch',
                amountNative: amountBdt,
                amountUsd,
                currency: 'BDT',
                rail: railStr.includes('MFS')
                  ? 'MFS_AGENT_AGGREGATE'
                  : railStr.includes('RTGS')
                    ? 'RTGS_CASH_SETTLEMENT'
                    : 'CASH_OVER_THE_COUNTER',
                isStructuringSuspect: amountBdt >= limit * 0.8 && amountBdt < limit,
                thresholdPercentage: Math.round((amountBdt / limit) * 100),
                status: amountBdt >= limit ? 'PENDING_SUBMISSION' : 'BATCHED_FOR_XML',
              };
              nextCtrs = [ctrEntry, ...s.ctrRecords].slice(0, 40);
            }

            if (tierCode === 3) {
              return {
                liveTransactions: nextLive,
                baselineTier3Cleared: s.baselineTier3Cleared + 1,
                totalVolumeUsd24h: nextVol,
                consumerLag: nextLag,
                liveTps: nextTps,
                customers: updatedCustomers,
                ctrRecords: nextCtrs,
              };
            }

            const newAlert: CommercialAlert = {
              id: `ALT-${Math.floor(995000 + Math.random() * 4999)}`,
              timestamp: liveItem.time,
              account: sourceAcc,
              entityName: liveItem.entityName,
              amount: liveItem.amount,
              amountBdt: liveItem.amountBdt,
              rail: liveItem.rail,
              bic: String(raw.bic || 'BDMKBDDH'),
              counterparty: String(raw.targetAccount || 'AE-EBIL-4412-8819-3301'),
              counterpartyName: liveItem.counterpartyName,
              counterpartyBic: 'EBILAEAD',
              counterpartyCountry: railStr.includes('SWIFT') ? 'United Arab Emirates' : 'Bangladesh',
              tier: decisionLabel,
              tierCode,
              riskScore: liveItem.riskScore,
              status: 'PENDING_TRIAGE',
              assignee: tierCode === 1 ? 'Amina Rahman, CFE' : 'Tanvir Ahmed',
              typology:
                tierCode === 1
                  ? 'Suspicious Pass-Through Burst'
                  : 'Borderline Cash Concentration',
              typologyBadge: tierCode === 1 ? 'Urgent Burst' : 'Cash Review',
              decisionSet: tierCode === 1 ? 'Urgent Hold' : 'Officer Review',
              slaMinutesLeft: tierCode === 1 ? 45 : 180,
              whyFlagged:
                tierCode === 1
                  ? `Rapid transfer burst on ${liveItem.rail} above expected customer threshold.`
                  : `Unusual transfer speed near daily reporting limit on ${liveItem.rail}.`,
              flowConservationRatio: tierCode === 1 ? 0.98 : 0.72,
              velocityBurstScore: tierCode === 1 ? 4.4 : 2.6,
            };

            let nextNotifs = s.notifications;
            if (tierCode === 1) {
              const notif: NotificationItem = {
                id: `NOTIF-${Date.now()}`,
                timestamp: 'Just now',
                title: `Urgent Hold: ${liveItem.entityName}`,
                description: `${newAlert.id} held $${amountUsd.toLocaleString()} on ${liveItem.rail}.`,
                type: 'SLA_WARNING',
                read: false,
                linkedHref: `/triage?q=${encodeURIComponent(newAlert.id)}`,
              };
              nextNotifs = [notif, ...s.notifications].slice(0, 12);
            }

            return {
              liveTransactions: nextLive,
              alerts: [newAlert, ...s.alerts].slice(0, 2060),
              totalVolumeUsd24h: nextVol,
              consumerLag: nextLag,
              liveTps: nextTps,
              customers: updatedCustomers,
              ctrRecords: nextCtrs,
              notifications: nextNotifs,
            };
          });
        }
      },
      triggerScenarioSimulation: (scenario) => {
        const nowStr = new Date().toISOString().substring(11, 19) + ' UTC';
        const presets = {
          'overpriced-trade': {
            entityName: 'Padma Loom & Agro Export Ltd (Synthetic)',
            account: 'BDM-0104-48291092',
            counterpartyName: 'Coral Dunes Commodities FZE (Dubai)',
            counterparty: 'AE-NBD-1109-84214402',
            amount: 48500,
            rail: 'SWIFT MT700 (LC)',
            tierCode: 1 as const,
            riskScore: 0.984,
            typology: 'Overpriced Trade Bill',
            typologyBadge: 'TBML',
            whyFlagged: 'Import trade bill price for cotton (HS 5201.00) is +333.3% higher than $2.10/kg customs benchmark.',
            country: 'United Arab Emirates',
          },
          'split-cash': {
            entityName: 'Surma River Logistics & Freight (Synthetic)',
            account: 'MTC-0208-99123341',
            counterpartyName: 'Kushiyara Multi-Branch Desk',
            counterparty: 'KUS-0412-99012211',
            amount: 7950,
            rail: 'BEFTN / Cash Counter',
            tierCode: 1 as const,
            riskScore: 0.932,
            typology: 'Split Cash Deposits',
            typologyBadge: 'Cash Split',
            whyFlagged: 'Repeated cash deposits of ৳9,54,000 BDT placed just under the ৳10,00,000 reporting limit.',
            country: 'Bangladesh',
          },
          'offshore-loop': {
            entityName: 'Turag Meridian Apparel Ltd (Synthetic)',
            account: 'SG-DBS-88193301',
            counterpartyName: 'Meridian Textile Freight Pte',
            counterparty: 'KY-CAYM-77129012',
            amount: 31200,
            rail: 'SWIFT MT103',
            tierCode: 2 as const,
            riskScore: 0.64,
            typology: 'Offshore Pass-Through Chain',
            typologyBadge: 'Offshore Loop',
            whyFlagged: 'Multi-hop offshore transfer passed 96% of incoming funds onward within 25 minutes.',
            country: 'Cayman Islands',
          },
          'clean-payroll': {
            entityName: 'Karnafuli Alloy & Foundry Ltd (Synthetic)',
            account: 'SUR-0115-77124410',
            counterpartyName: 'Local Employee Salary Clearing',
            counterparty: 'SUR-0001-PAYROLL01',
            amount: 14200,
            rail: 'BEFTN Payroll',
            tierCode: 3 as const,
            riskScore: 0.03,
            typology: 'Normal Staff Payroll',
            typologyBadge: 'Safe',
            whyFlagged: 'Routine monthly payroll matching verified company history.',
            country: 'Bangladesh',
          },
        } as const;

        const cfg = presets[scenario];
        const decisionLabel =
          cfg.tierCode === 1 ? 'Tier 1 Hold' : cfg.tierCode === 2 ? 'Tier 2 Review' : 'Tier 3 Clear';
        const txId = `SIM-${Math.floor(100000 + Math.random() * 900000)}`;
        const amountBdt = Math.round(cfg.amount * 120);

        const liveItem: LiveTransactionItem = {
          id: txId,
          time: nowStr,
          entityName: cfg.entityName,
          counterpartyName: cfg.counterpartyName,
          amount: cfg.amount,
          amountBdt,
          rail: cfg.rail,
          tierCode: cfg.tierCode,
          riskScore: cfg.riskScore,
          decisionLabel,
          latencyMs: 0.44,
        };

        if (cfg.tierCode === 3) {
          set((s) => ({
            liveTransactions: [liveItem, ...s.liveTransactions].slice(0, 16),
            baselineTier3Cleared: s.baselineTier3Cleared + 1,
            totalVolumeUsd24h: Number((s.totalVolumeUsd24h + cfg.amount).toFixed(2)),
          }));
          get().addToast('Safe Transfer Cleared', `${cfg.entityName} approved automatically.`, 'success');
          return;
        }

        const simAlert: CommercialAlert = {
          id: `ALT-${Math.floor(995000 + Math.random() * 4999)}`,
          timestamp: nowStr,
          account: cfg.account,
          entityName: cfg.entityName,
          amount: cfg.amount,
          amountBdt,
          rail: cfg.rail,
          bic: 'BDMKBDDH',
          counterparty: cfg.counterparty,
          counterpartyName: cfg.counterpartyName,
          counterpartyBic: 'EBILAEAD',
          counterpartyCountry: cfg.country,
          tier: decisionLabel,
          tierCode: cfg.tierCode,
          riskScore: cfg.riskScore,
          status: 'PENDING_TRIAGE',
          assignee: 'Amina Rahman, CFE',
          typology: cfg.typology,
          typologyBadge: cfg.typologyBadge,
          decisionSet: cfg.tierCode === 1 ? 'Urgent Hold' : 'Officer Review',
          slaMinutesLeft: cfg.tierCode === 1 ? 42 : 160,
          whyFlagged: cfg.whyFlagged,
          flowConservationRatio: 0.97,
          velocityBurstScore: cfg.tierCode === 1 ? 4.8 : 2.7,
        };

        set((s) => {
          const nextCtr =
            scenario === 'split-cash'
              ? [
                  {
                    id: `CTR-2026-${Math.floor(4000 + Math.random() * 5999)}`,
                    timestamp: nowStr,
                    accountNumber: cfg.account,
                    entityName: cfg.entityName,
                    branch: 'Motijheel & Gulshan Multi-Branch',
                    amountNative: amountBdt,
                    amountUsd: cfg.amount,
                    currency: 'BDT',
                    rail: 'CASH_OVER_THE_COUNTER' as const,
                    isStructuringSuspect: true,
                    thresholdPercentage: Math.round((amountBdt / 1000000) * 100),
                    status: 'PENDING_SUBMISSION' as const,
                  },
                  ...s.ctrRecords,
                ].slice(0, 40)
              : s.ctrRecords;

          const nextNotif: NotificationItem = {
            id: `NOTIF-${Date.now()}`,
            timestamp: 'Just now',
            title: `${decisionLabel}: ${cfg.typology}`,
            description: `${simAlert.id} flagged ${cfg.entityName} ($${cfg.amount.toLocaleString()}).`,
            type: cfg.tierCode === 1 ? 'SLA_WARNING' : 'FOUR_EYES_REQUEST',
            read: false,
            linkedHref: `/triage?q=${encodeURIComponent(simAlert.id)}`,
          };

          return {
            liveTransactions: [liveItem, ...s.liveTransactions].slice(0, 16),
            alerts: [simAlert, ...s.alerts].slice(0, 2060),
            totalVolumeUsd24h: Number((s.totalVolumeUsd24h + cfg.amount).toFixed(2)),
            ctrRecords: nextCtr,
            notifications: [nextNotif, ...s.notifications].slice(0, 12),
          };
        });
        void get().logAuditAction(
          'SCENARIO_SIMULATED',
          `Ran ${cfg.typology} simulation (${simAlert.id}) -> ${decisionLabel}.`,
          cfg.account
        );
        get().addToast(
          `Simulated: ${cfg.typology}`,
          `${simAlert.id} flagged as ${decisionLabel} and added to Alert Queue.`,
          cfg.tierCode === 1 ? 'critical' : 'accent'
        );
      },

      // Global PII Masking with Audited 60-Second Reveal
      piiRevealedUntil: 0,
      revealPii: async () => {
        const current = get().currentBanker;
        if (!canRevealPii(current.role)) {
          get().addToast(
            'Access Restricted',
            `${current.roleTitle} cannot unmask customer IDs.`,
            'critical'
          );
          return;
        }
        const expiresAt = Date.now() + 60000;
        set({ piiRevealedUntil: expiresAt });
        await get().logAuditAction(
          'PII_UNMASKED_AUDIT',
          'Sensitive customer identifiers (Account, NID, TIN) temporarily shown for 60 seconds by authorized officer.',
          'GLOBAL_PII'
        );
        get().addToast(
          'IDs Shown (60s Audited)',
          'Customer identifiers visible for 60 seconds and logged in audit trail.',
          'accent'
        );
      },
      remaskPii: () => {
        if (get().piiRevealedUntil !== 0) {
          set({ piiRevealedUntil: 0 });
        }
      },
      isPiiRevealed: () => Date.now() < get().piiRevealedUntil,

      // Toast Notifications & Bell Drawer
      toasts: [],
      addToast: (title, message, type = 'info') => {
        const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        set((s) => ({ toasts: [...s.toasts, { id, title, message, type }] }));
        if (typeof window !== 'undefined') {
          if (type === 'success') {
            toast.success(title, { description: message });
          } else if (type === 'critical') {
            toast.error(title, { description: message });
          } else {
            toast.info(title, { description: message });
          }
        }
        setTimeout(() => {
          get().removeToast(id);
        }, 4500);
      },
      removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      notifications: [
        {
          id: 'NOTIF-1',
          timestamp: '10m ago',
          title: 'SLA Breach Warning (< 38m)',
          description: 'Tier 1 Hold alert ALT-994821 approaching 1-hour triage SLA threshold.',
          type: 'SLA_WARNING',
          read: false,
          linkedHref: '/triage',
        },
        {
          id: 'NOTIF-2',
          timestamp: '25m ago',
          title: 'Dual Approval Required',
          description:
            'Amina Rahman (Lead Investigator) submitted Urgent Hold for Padma Loom & Agro Export Ltd.',
          type: 'FOUR_EYES_REQUEST',
          read: false,
          linkedHref: '/cases/CASE-2026-0881',
        },
        {
          id: 'NOTIF-3',
          timestamp: '45m ago',
          title: 'Sanctions Hit Flagged',
          description:
            'Pre-settlement screening detected 93.8% name match for Coral Dunes Commodities FZE.',
          type: 'SANCTIONS_INTERDICTION',
          read: false,
          linkedHref: '/screening',
        },
      ],
      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),
      clearAllNotifications: () => set({ notifications: [] }),

      // Collections Initial State (Synchronized 1:1 with seeded Digital Twin simulation)
      baselineTier3Cleared: 60,
      alerts: buildUnifiedInitialAlerts(),
      cases: INITIAL_CASES,
      customers: INITIAL_CUSTOMERS,
      screeningRecords: INITIAL_SCREENING_RECORDS,
      ctrRecords: INITIAL_CTR_RECORDS,
      auditLedger: getAuditChain(),
      whitelistedEntities: [],
      mergedClusters: [],

      // Cross-Module Operational Actions
      freezeAccount: async (accountId, reason) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor', 'Auditor role cannot freeze accounts.', 'critical');
          return;
        }
        set((s) => ({
          customers: s.customers.map((c) =>
            c.accountNumber === accountId ? { ...c, accountStatus: 'FROZEN' } : c
          ),
          alerts: s.alerts.map((a) =>
            a.account === accountId
              ? { ...a, status: 'QUARANTINED', tier: 'Tier 1 Hold', tierCode: 1 }
              : a
          ),
        }));

        await get().logAuditAction(
          'ACCOUNT_FREEZE_EXECUTED',
          `Account ${accountId} administrative freeze ratified by ${banker.name} (${banker.role}). Rationale: ${reason}.`,
          accountId
        );

        get().addToast(
          'Account Administrative Freeze Ratified',
          `Account ${accountId} is now FROZEN. All outgoing wires and clearing settlement halted.`,
          'critical'
        );
      },

      whitelistEntity: async (accountOrId, entityName, reason) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot whitelist entities.', 'critical');
          return;
        }
        set((s) => ({
          whitelistedEntities: Array.from(new Set([...s.whitelistedEntities, accountOrId])),
          customers: s.customers.map((c) =>
            c.accountNumber === accountOrId || c.id === accountOrId
              ? { ...c, accountStatus: 'WHITELISTED' }
              : c
          ),
          alerts: s.alerts.map((a) =>
            a.account === accountOrId
              ? { ...a, tier: 'Tier 3 Clear', tierCode: 3, status: 'FALSE_POSITIVE_DISMISSED' }
              : a
          ),
        }));

        await get().logAuditAction(
          'ENTITY_WHITELIST_PUBLISHED',
          `Entity ${entityName} (${accountOrId}) whitelisted by ${banker.name}. Reason: ${reason}.`,
          accountOrId
        );

        get().addToast(
          'Whitelist Rule Published',
          `${entityName} added to trusted accounts list and recorded in audit log.`,
          'success'
        );
      },

      revokeWhitelistEntity: async (accountOrId) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot revoke whitelist entries.', 'critical');
          return;
        }
        set((s) => ({
          whitelistedEntities: s.whitelistedEntities.filter((w) => w !== accountOrId),
          customers: s.customers.map((c) =>
            c.accountNumber === accountOrId || c.id === accountOrId
              ? { ...c, accountStatus: 'ACTIVE' }
              : c
          ),
        }));
        await get().logAuditAction(
          'ENTITY_WHITELIST_REVOKED',
          `Revoked trusted allowlist exception for ${accountOrId} by ${banker.name}.`,
          accountOrId
        );
        get().addToast('Whitelist Revoked', `${accountOrId} removed from trusted accounts.`, 'info');
      },

      mergeEntityCluster: async (primaryAccount, mergedAccounts) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot merge entity clusters.', 'critical');
          return;
        }
        const record: MergedClusterRecord = {
          id: `CLU-${Date.now()}`,
          primaryAccount,
          mergedAccounts,
          mergedAt: new Date().toISOString(),
          mergedBy: banker.name,
        };
        const mergedSet = new Set(mergedAccounts);
        set((s) => ({
          mergedClusters: [record, ...s.mergedClusters],
          alerts: s.alerts.map((a) =>
            mergedSet.has(a.account) ? { ...a, account: primaryAccount } : a
          ),
        }));

        await get().logAuditAction(
          'ENTITY_CLUSTER_MERGED',
          `Merged ${mergedAccounts.length} connected node(s) into canonical entity cluster ${primaryAccount}.`,
          primaryAccount
        );

        get().addToast(
          'Entity Cluster Merged',
          `${mergedAccounts.length} linked account(s) consolidated under ${primaryAccount}.`,
          'accent'
        );
      },

      batchIngestAlerts: async (incoming) => {
        if (incoming.length === 0) return;
        set((s) => ({
          alerts: [...incoming, ...s.alerts],
        }));

        await get().logAuditAction(
          'BATCH_ALERTS_INGESTED',
          `Ingested ${incoming.length} alert(s) via Connectors Hub into live risk queue.`,
          incoming[0]?.account || 'BATCH_CONNECTOR'
        );

        get().addToast(
          'Bulk Ingestion Complete',
          `Added ${incoming.length} alert(s) to live queue and recorded audit entry.`,
          'success'
        );
      },

      assignAlert: (alertId, assignee) => {
        set((s) => ({
          alerts: s.alerts.map((a) =>
            a.id === alertId ? { ...a, assignee, status: 'UNDER_INVESTIGATION' } : a
          ),
        }));
        get().addToast('Alert Reassigned', `Alert ${alertId} assigned to ${assignee}`, 'info');
      },

      batchAssignAlerts: (alertIds, assignee) => {
        const idSet = new Set(alertIds);
        set((s) => ({
          alerts: s.alerts.map((a) =>
            idSet.has(a.id) ? { ...a, assignee, status: 'UNDER_INVESTIGATION' } : a
          ),
        }));
        get().addToast(
          'Batch Assignment Complete',
          `${alertIds.length} alert(s) assigned to ${assignee}`,
          'success'
        );
      },

      dismissAlert: (alertId, reason) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor', 'Auditor role cannot dismiss alerts.', 'critical');
          return;
        }
        if (!reason?.trim()) {
          get().addToast('Reason Required', 'Please provide a clear reason before dismissing an alert.', 'critical');
          return;
        }
        set((s) => ({
          alerts: s.alerts.map((a) =>
            a.id === alertId ? { ...a, status: 'FALSE_POSITIVE_DISMISSED' } : a
          ),
        }));
        get().addToast(
          'Alert Dismissed',
          `Alert ${alertId} closed as False Positive. Reason: ${reason}`,
          'info'
        );
      },

      batchDismissAlerts: (alertIds, reason) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor', 'Auditor role cannot modify alerts.', 'critical');
          return;
        }
        if (!reason?.trim()) {
          get().addToast('Reason Required', 'Please enter a dismissal reason first.', 'critical');
          return;
        }
        const idSet = new Set(alertIds);
        set((s) => ({
          alerts: s.alerts.map((a) =>
            idSet.has(a.id) ? { ...a, status: 'FALSE_POSITIVE_DISMISSED' } : a
          ),
        }));
        get().addToast(
          'Batch Dismissal Complete',
          `${alertIds.length} alert(s) marked False Positive.`,
          'info'
        );
      },

      overrideAlertScore: async (alertId, newScore, newTier, justificationCode, notes) => {
        const current = get().currentBanker;
        if (current.role === 'AUDITOR' || current.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor', 'Auditor role cannot override scores.', 'critical');
          return false;
        }
        const target = get().alerts.find((a) => a.id === alertId);
        const origScore = target?.riskScore ?? 0.942;
        const origTier = target?.tier ?? 'Tier 1 Hold';

        set((s) => ({
          alerts: s.alerts.map((a) =>
            a.id === alertId
              ? {
                  ...a,
                  riskScore: newScore,
                  tier: newTier,
                  tierCode: (newTier.includes('1') ? 1 : newTier.includes('2') ? 2 : 3) as
                    | 1
                    | 2
                    | 3,
                  status: 'OVERRIDDEN',
                }
              : a
          ),
        }));

        await get().logAuditAction(
          'MODEL_RISK_SCORE_OVERRIDDEN',
          `Alert ${alertId} risk score overridden from ${origScore.toFixed(3)} (${origTier}) to ${newScore.toFixed(3)} (${newTier}). Reason [${justificationCode}]: ${notes}`,
          target?.account || alertId,
          current.name
        );

        try {
          await fetch(`/api/v1/alerts/${alertId}/override`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              new_score: newScore,
              new_tier: newTier,
              justification_code: justificationCode,
              notes,
              officer_id: current.id,
              officer_name: current.name,
              officer_role: current.role,
            }),
          });
        } catch {
          // Local WORM chain already recorded override
        }

        get().addToast(
          'Model Score Overridden',
          `Alert ${alertId} overridden to score ${newScore.toFixed(3)} (${newTier}). Recorded to WORM ledger.`,
          'accent'
        );

        return true;
      },

      escalateToCase: (alertIdsInput, title, slaHours = 72) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot escalate alerts to cases.', 'critical');
          return get().cases[0]!;
        }
        const alertIds = Array.isArray(alertIdsInput) ? alertIdsInput : [alertIdsInput];
        const targetAlert = get().alerts.find((a) => alertIds.includes(a.id)) || get().alerts[0]!;
        const newCaseId = `CASE-2026-${Math.floor(1000 + Math.random() * 9000)}`;

        const newCase: CommercialCase = {
          id: newCaseId,
          title: title || `Investigation: ${targetAlert.entityName}`,
          leadInvestigator: banker.name,
          createdAt: new Date().toISOString(),
          status: 'INVESTIGATION_OPEN',
          slaHours,
          slaDeadline: new Date(Date.now() + slaHours * 3600000).toISOString(),
          riskExposureUsd: targetAlert.amount,
          riskExposureBdt: targetAlert.amountBdt,
          targetAccount: targetAlert.account,
          entityName: targetAlert.entityName,
          primaryTypology: targetAlert.typology,
          milestonesCompleted: 2,
          milestonesTotal: 6,
          milestones: [
            {
              title: '1. Alert Quarantined',
              status: 'COMPLETE',
              time: targetAlert.timestamp,
              detail: 'Initial risk threshold hold',
            },
            {
              title: '2. Triage & Intake',
              status: 'COMPLETE',
              time: new Date().toISOString(),
              detail: `Assigned to ${banker.name}`,
            },
            {
              title: '3. Compliance RFI Issued',
              status: 'PENDING',
              detail: 'Awaiting documentary proof of funds',
            },
            {
              title: '4. Evidence Hash Chain Sealed',
              status: 'PENDING',
              detail: 'Awaiting SHA-256 evidence hashing',
            },
            {
              title: '5. Regulatory SAR Drafted',
              status: 'PENDING',
              detail: 'Awaiting statutory narrative',
            },
            {
              title: '6. 4-Eyes CCO Sign-Off',
              status: 'PENDING',
              detail: 'Awaiting dual signatory ratification',
            },
          ],
          evidenceItems: [],
          notes: [
            {
              id: `NOTE-${Date.now()}`,
              author: banker.name,
              role: banker.role,
              timestamp: new Date().toISOString(),
              content: `Case escalated from alert(s): ${alertIds.join(', ')} under ${slaHours}h statutory SLA.`,
            },
          ],
        };

        const idSet = new Set(alertIds);
        set((s) => ({
          cases: [newCase, ...s.cases],
          alerts: s.alerts.map((a) =>
            idSet.has(a.id) ? { ...a, caseId: newCaseId, status: 'UNDER_INVESTIGATION' } : a
          ),
        }));

        void get().logAuditAction(
          'CASE_DOCKET_ESCALATED',
          `Created case ${newCaseId} from alert(s) ${alertIds.join(', ')}.`,
          targetAlert.account
        );

        get().addToast(
          'Case Docketed',
          `Created Case ${newCaseId} linked to ${alertIds.length} alert(s)`,
          'success'
        );
        return newCase;
      },

      createCase: (caseData: any) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot open new investigation dockets.', 'critical');
          return get().cases[0]!;
        }
        const newCaseId = `CASE-2026-${Math.floor(1000 + Math.random() * 9000)}`;
        const newCase: CommercialCase = {
          id: newCaseId,
          title:
            caseData.title ||
            `Investigation: ${caseData.subjectEntity || caseData.entityName || 'Commercial Docket'}`,
          leadInvestigator: caseData.assignedTo || caseData.leadInvestigator || banker.name,
          createdAt: new Date().toISOString(),
          status: 'INVESTIGATION_OPEN',
          slaHours: 72,
          slaDeadline: new Date(Date.now() + 72 * 3600000).toISOString(),
          riskExposureUsd: caseData.exposureUsd || caseData.riskExposureUsd || 48500,
          riskExposureBdt: (caseData.exposureUsd || 48500) * 120,
          targetAccount: caseData.targetAccount || 'BDM-0104-48291092',
          entityName: caseData.subjectEntity || caseData.entityName || 'Enterprise Subject',
          primaryTypology: caseData.primaryTypology || 'HIGH_VELOCITY_STRUCTURING',
          milestonesCompleted: 2,
          milestonesTotal: 6,
          milestones: [
            {
              title: '1. Alert Quarantined',
              status: 'COMPLETE',
              time: new Date().toISOString(),
              detail: 'Initial risk threshold hold',
            },
            {
              title: '2. Triage & Intake',
              status: 'COMPLETE',
              time: new Date().toISOString(),
              detail: `Assigned to ${caseData.assignedTo || banker.name}`,
            },
            {
              title: '3. Compliance RFI Issued',
              status: 'PENDING',
              detail: 'Awaiting documentary proof of funds',
            },
            {
              title: '4. Evidence Hash Chain Sealed',
              status: 'PENDING',
              detail: 'Awaiting SHA-256 evidence hashing',
            },
            {
              title: '5. Regulatory SAR Drafted',
              status: 'PENDING',
              detail: 'Awaiting statutory narrative',
            },
            {
              title: '6. 4-Eyes CCO Sign-Off',
              status: 'PENDING',
              detail: 'Awaiting dual signatory ratification',
            },
          ],
          evidenceItems: [],
          notes: [
            {
              id: `NOTE-${Date.now()}`,
              author: banker.name,
              role: banker.role,
              timestamp: new Date().toISOString(),
              content: `Manual case docket created with initial exposure $${(caseData.exposureUsd || 48500).toLocaleString()}`,
            },
          ],
        };

        set((s) => ({ cases: [newCase, ...s.cases] }));
        void get().logAuditAction(
          'CASE_DOCKET_CREATED',
          `Manual docket ${newCaseId} registered for ${newCase.entityName}.`,
          newCase.targetAccount
        );
        get().addToast(
          'Case Created',
          `Institutional docket ${newCaseId} successfully registered.`,
          'success'
        );
        return newCase;
      },

      addAuditEntry: async (entryOrAction: any, details?: string, targetAccount?: string) => {
        if (typeof entryOrAction === 'object' && entryOrAction !== null) {
          const action = entryOrAction.eventType || entryOrAction.action || 'COMPLIANCE_ACTION';
          const desc = entryOrAction.details || '';
          const acc = entryOrAction.entityId || entryOrAction.targetAccount;
          const actor = entryOrAction.actionBy;
          await get().logAuditAction(action, desc, acc, actor);
        } else {
          await get().logAuditAction(entryOrAction, details || '', targetAccount);
        }
      },

      injectAlert: (newAlert) => {
        set((s) => ({
          alerts: [newAlert, ...s.alerts],
        }));
        void get().logAuditAction(
          'SANDBOX_ALERT_INJECTED',
          `Scored & injected ${newAlert.id} (${newAlert.tier}) for ${newAlert.entityName}.`,
          newAlert.account
        );
        get().addToast(
          'Simulated Alert Injected',
          `Injected ${newAlert.id} (${newAlert.tier}): ${newAlert.entityName} — $${newAlert.amount.toLocaleString()}`,
          newAlert.tierCode === 1 ? 'critical' : 'accent'
        );
      },

      addCaseNote: (caseId, note) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot modify case notes.', 'critical');
          return;
        }
        set((s) => ({
          cases: s.cases.map((c) => {
            if (c.id === caseId) {
              return {
                ...c,
                notes: [
                  ...c.notes,
                  {
                    id: `NOTE-${Date.now()}`,
                    author: banker.name,
                    role: banker.role,
                    timestamp: new Date().toISOString(),
                    content: note,
                  },
                ],
              };
            }
            return c;
          }),
        }));
        get().addToast(
          'Case Note Recorded',
          'Investigator observation added to dossier timeline.',
          'info'
        );
      },

      updateCaseMilestone: (caseId, milestoneIndex, status) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot alter case milestones.', 'critical');
          return;
        }
        set((s) => ({
          cases: s.cases.map((c) => {
            if (c.id === caseId && c.milestones[milestoneIndex]) {
              const updatedMilestones = [...c.milestones];
              updatedMilestones[milestoneIndex] = {
                ...updatedMilestones[milestoneIndex]!,
                status,
                time: status === 'COMPLETE' ? new Date().toISOString() : undefined,
              };
              const completed = updatedMilestones.filter((m) => m.status === 'COMPLETE').length;
              return {
                ...c,
                milestones: updatedMilestones,
                milestonesCompleted: completed,
                status:
                  completed === 6
                    ? 'CLOSED'
                    : completed >= 5
                      ? 'PENDING_FOUR_EYES'
                      : 'INVESTIGATION_OPEN',
              };
            }
            return c;
          }),
        }));
      },

      reorderCaseEvidence: (caseId, orderedNames) => {
        set((s) => ({
          cases: s.cases.map((c) => {
            if (c.id !== caseId) return c;
            const byName = new Map(c.evidenceItems.map((e) => [e.name, e]));
            const reordered = orderedNames
              .map((n) => byName.get(n))
              .filter((e): e is NonNullable<typeof e> => Boolean(e));
            for (const e of c.evidenceItems) {
              if (!reordered.includes(e)) reordered.push(e);
            }
            return { ...c, evidenceItems: reordered };
          }),
        }));
      },

      attachCaseEvidence: (caseId, evidence) => {
        set((s) => ({
          cases: s.cases.map((c) =>
            c.id === caseId
              ? {
                  ...c,
                  evidenceItems: [
                    ...c.evidenceItems,
                    { ...evidence, verified: true },
                  ],
                }
              : c
          ),
        }));
        void get().logAuditAction(
          'CASE_EVIDENCE_ATTACHED',
          `Attached verified document ${evidence.name} (SHA-256 ${evidence.sha256.slice(0, 12)}...) to ${caseId}.`,
          caseId
        );
      },

      signOffCase: (caseId, status = 'CLOSED') => {
        const approver = get().fourEyesApprovedChecker ?? get().currentBanker;
        if (!canApproveCase(approver.role)) {
          const msg = `Role '${approver.role}' lacks 4-Eyes supervisor ratification permission.`;
          get().addToast('Permission Denied', msg, 'critical');
          return { ok: false, error: msg };
        }
        const target = get().cases.find((c) => c.id === caseId);
        if (!target) return { ok: false, error: 'Case not found.' };
        const cleanMaker = target.leadInvestigator.replace(/\s*\(Demo\)\s*/i, '').trim().toLowerCase();
        const cleanChecker = approver.name.replace(/\s*\(Demo\)\s*/i, '').trim().toLowerCase();
        if (cleanMaker && cleanMaker === cleanChecker) {
          const msg = `Maker-Checker Conflict: Case creator (${target.leadInvestigator}) cannot approve their own case.`;
          get().addToast('Dual Control Blocked', msg, 'critical');
          return { ok: false, error: msg };
        }

        set((s) => ({
          cases: s.cases.map((c) => {
            if (c.id !== caseId) return c;
            const sealed = c.milestones.map((m) => ({
              ...m,
              status: 'COMPLETE' as const,
              time: m.time || new Date().toISOString(),
            }));
            return {
              ...c,
              status,
              milestonesCompleted: sealed.length,
              milestones: sealed,
            };
          }),
        }));
        void get().logAuditAction(
          'CASE_4EYES_SIGN_OFF',
          `Case ${caseId} ratified (${status}) under dual control by ${approver.name}.`,
          target.targetAccount,
          target.leadInvestigator,
          approver.name
        );
        get().addToast('Case Ratified (4-Eyes)', `${caseId} approved by ${approver.name}.`, 'success');
        return { ok: true };
      },

      draftAndSubmitSar: (caseId, narrative, submit = false) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          const msg = 'Auditors are read-only and cannot draft or submit STRs/SARs.';
          get().addToast('Read-Only Auditor Role', msg, 'critical');
          return { ok: false, error: msg };
        }
        const target = get().cases.find((c) => c.id === caseId);
        if (!target) return { ok: false, error: 'Case not found.' };

        if (submit) {
          const signRes = get().signOffCase(caseId, 'CLOSED');
          if (!signRes.ok) return signRes;
        } else {
          set((s) => ({
            cases: s.cases.map((c) => {
              if (c.id !== caseId) return c;
              const nextMs = c.milestones.map((m, idx) =>
                idx <= 4
                  ? { ...m, status: 'COMPLETE' as const, time: m.time || new Date().toISOString() }
                  : m
              );
              return {
                ...c,
                status: 'PENDING_FOUR_EYES',
                milestonesCompleted: Math.max(c.milestonesCompleted, 5),
                milestones: nextMs,
                notes: [
                  {
                    id: `SAR-DRAFT-${Date.now()}`,
                    author: banker.name,
                    role: banker.role,
                    timestamp: new Date().toISOString(),
                    content: `SAR/STR Draft Prepared (awaiting 4-Eyes approval): ${narrative.slice(0, 220)}`,
                  },
                  ...c.notes,
                ],
              };
            }),
          }));
          void get().logAuditAction(
            'SAR_STR_DRAFTED',
            `Prepared STR/SAR draft for ${caseId} by ${banker.name}; awaiting supervisor ratification.`,
            target.targetAccount
          );
          get().addToast('SAR Draft Saved', `${caseId} moved to Pending Dual Approval.`, 'accent');
        }
        return { ok: true };
      },

      dispositionScreening: (recordId, disposition) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot disposition screening hits.', 'critical');
          return;
        }
        set((s) => ({
          screeningRecords: s.screeningRecords.map((r) =>
            r.id === recordId ? { ...r, disposition, reviewedBy: banker.name } : r
          ),
        }));
        get().addToast(
          'Screening Disposition Saved',
          `Watchlist record ${recordId} set to ${disposition}`,
          'info'
        );
      },

      addScreeningSearch: (name, account = 'ADHOC_SEARCH', country, dob, nationalId, config) => {
        const id = `SCR-2026-${Math.floor(1000 + Math.random() * 9000)}`;
        const hits = screenWatchlistCandidate(name, { country, dob, nationalId, config });
        const topHit = hits[0];

        let record: WatchlistScreeningRecord;
        if (topHit) {
          record = {
            id,
            screenedName: name,
            screenedAccount: account,
            screenedAt: new Date().toISOString(),
            matchedEntity: `${topHit.officialPrimaryName} (${topHit.entityId})`,
            watchlistSource: topHit.watchlistName,
            matchScore: topHit.matchScore,
            matchAlgorithm: 'Jaro-Winkler + Token-Set + Phonetic Soundex',
            matchType: topHit.matchType,
            disposition: topHit.disposition,
            tokenDiffs: topHit.tokenDiffs,
            algorithmBreakdown: topHit.algorithmBreakdown,
            corroborationDetails: topHit.corroborationDetails,
          };
        } else {
          record = {
            id,
            screenedName: name,
            screenedAccount: account,
            screenedAt: new Date().toISOString(),
            matchedEntity: 'No Sanctions or PEP Hit Detected (Clean)',
            watchlistSource: 'All Official Feeds (OFAC/UN/EU/UK/BFIU)',
            matchScore: 0.0,
            matchAlgorithm: 'Jaro-Winkler + Token-Set + Phonetic Soundex',
            matchType: 'NO_MATCH',
            disposition: 'DISMISSED_FALSE_POSITIVE',
            tokenDiffs: {
              screenedTokens: name.toLowerCase().split(/\s+/).filter(Boolean),
              matchedTokens: [],
              commonTokens: [],
            },
            algorithmBreakdown: {
              jaroWinklerScore: 0.0,
              tokenSetScore: 0.0,
              phoneticScore: 0.0,
              corroborationAdjustment: 0.0,
            },
            corroborationDetails: {
              dobStatus: 'NOT_PROVIDED',
              countryStatus: 'NOT_PROVIDED',
              idStatus: 'NOT_PROVIDED',
            },
          };
        }

        set((s) => ({ screeningRecords: [record, ...s.screeningRecords] }));
        return record;
      },

      updateCustomerRiskRating: (customerId, newRating, reason) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot override customer risk ratings.', 'critical');
          return;
        }
        set((s) => ({
          customers: s.customers.map((c) =>
            c.id === customerId ? { ...c, riskRating: newRating } : c
          ),
        }));
        void get().logAuditAction(
          'CUSTOMER_RISK_RATING_OVERRIDE',
          `Customer ${customerId} rating modified to ${newRating} by ${banker.name}. Reason: ${reason}.`,
          customerId
        );
        get().addToast('Customer Risk Rating Updated', `Rating changed to ${newRating}`, 'accent');
      },

      triggerEddRefresh: (customerId) => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot trigger EDD updates.', 'critical');
          return;
        }
        const nextDueIso = getRelativeDateIso(365);
        set((s) => ({
          customers: s.customers.map((c) =>
            c.id === customerId
              ? { ...c, kycStatus: 'VERIFIED', nextReviewDate: nextDueIso }
              : c
          ),
        }));
        get().addToast(
          'Periodic EDD Refresh Triggered',
          'Customer verification timeline renewed for 12 months.',
          'success'
        );
      },

      // WORM Audit Ledger Logging (WebCrypto SHA-256 Chained)
      logAuditAction: async (action, details, targetAccount = 'GENERAL', makerName, checkerName) => {
        const current = get().currentBanker;
        const ledger = get().auditLedger;
        const last = ledger[ledger.length - 1];
        const prevHash = last ? last.currentHash || last.merkleHash : '0'.repeat(64);
        const height = (last?.blockHeight || 1) + 1;

        const newBlock = await createChainedAuditEntry(
          prevHash,
          height,
          action,
          makerName || current.name,
          current.id,
          targetAccount,
          'REG_MANDATE',
          details,
          checkerName || null
        );

        const nextChain = [...ledger, newBlock];
        setAuditChain(nextChain);
        set({ auditLedger: nextChain });
      },

      simulateTamperTest: (blockSequence) => {
        tamperAuditBlock(blockSequence);
        set({ auditLedger: getAuditChain() });
        get().addToast(
          'Auditor Tamper Simulated',
          `Block #${blockSequence} payload mutated in memory. Re-verify chain to detect discrepancy.`,
          'critical'
        );
      },

      restoreValidChain: () => {
        restoreAuditChain();
        set({ auditLedger: getAuditChain() });
        get().addToast(
          'WORM Chain Restored',
          'Reverted in-memory mutation to certified pristine genesis chain.',
          'success'
        );
      },

      // Graph Studio Shared State
      camouflageDelta: 0.1,
      setCamouflageDelta: (delta) => set({ camouflageDelta: delta }),
      graphTimelineStep: 100,
      setGraphTimelineStep: (step) => set({ graphTimelineStep: step }),
      egoHopDistance: 2,
      setEgoHopDistance: (hops) => set({ egoHopDistance: hops }),

      // 1-Click Workspace Reset
      resetWorkspaceData: () => {
        const banker = get().currentBanker;
        if (banker.role === 'AUDITOR' || banker.role === 'MODEL_AUDITOR') {
          get().addToast('Read-Only Auditor Role', 'Auditors cannot reset sandbox workspace state.', 'critical');
          return;
        }
        restoreAuditChain();
        set({
          alerts: buildUnifiedInitialAlerts(),
          cases: INITIAL_CASES,
          customers: INITIAL_CUSTOMERS,
          screeningRecords: INITIAL_SCREENING_RECORDS,
          ctrRecords: INITIAL_CTR_RECORDS,
          auditLedger: getAuditChain(),
          whitelistedEntities: [],
          mergedClusters: [],
          piiRevealedUntil: 0,
          baselineTier3Cleared: 60,
          totalVolumeUsd24h: 18429400,
        });
        get().addToast(
          'Workspace Reset',
          'All alerts, cases, screening queues, and audit logs restored to default demo state.',
          'success'
        );
      },
    }),
    {
      name: 'intelligent-aml-idb-workspace-v35',
      storage: createJSONStorage(() => indexedDbStorage),
      partialize: (state) => ({
        activeJurisdiction: state.activeJurisdiction,
        jurisdiction: state.jurisdiction,
        densityMode: state.densityMode,
        density: state.density,
        alerts: state.alerts,
        cases: state.cases,
        customers: state.customers,
        screeningRecords: state.screeningRecords,
        ctrRecords: state.ctrRecords,
        whitelistedEntities: state.whitelistedEntities,
        mergedClusters: state.mergedClusters,
      }),
    }
  )
);

export const useBankingStore = useAppStore;
