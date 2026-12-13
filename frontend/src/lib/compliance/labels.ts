import type { CommercialAlert } from '@/lib/data/commercialSeed';

/**
 * Shared virtual clock, KYC expiry calculation, display label dictionary,
 * and unified telemetry selectors for the banking console.
 */

export function getNow(): Date {
  return new Date();
}

export function getRelativeDateIso(daysFromToday: number): string {
  const d = getNow();
  d.setUTCDate(d.getUTCDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

export type KycHealthState = 'Valid' | 'Expiring' | 'Expired';

export interface KycExpiryInfo {
  daysRemaining: number;
  state: KycHealthState;
  label: string;
  detail: string;
}

export function getKycExpiryInfo(expiryIso: string, now: Date = getNow()): KycExpiryInfo {
  const target = new Date(`${expiryIso.slice(0, 10)}T00:00:00Z`).getTime();
  if (Number.isNaN(target)) {
    return {
      daysRemaining: 90,
      state: 'Valid',
      label: 'Valid',
      detail: 'Valid (90d left)',
    };
  }
  const todayMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daysRemaining = Math.round((target - todayMidnight) / 86400000);

  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    return {
      daysRemaining,
      state: 'Expired',
      label: 'Expired',
      detail: `Expired (${overdue}d overdue)`,
    };
  }
  if (daysRemaining <= 30) {
    return {
      daysRemaining,
      state: 'Expiring',
      label: 'Expiring',
      detail: daysRemaining === 0 ? 'Expiring today' : `Expiring (${daysRemaining}d left)`,
    };
  }
  return {
    daysRemaining,
    state: 'Valid',
    label: 'Valid',
    detail: `Valid (${daysRemaining}d left)`,
  };
}

const DISPLAY_LABELS: Record<string, string> = {
  // Alert statuses
  PENDING_TRIAGE: 'Pending Review',
  UNDER_INVESTIGATION: 'Under Review',
  SAR_DRAFTED: 'SAR Drafted',
  QUARANTINED: 'Account Frozen',
  FALSE_POSITIVE_DISMISSED: 'Dismissed (Safe)',
  OVERRIDDEN: 'Supervisor Adjusted',

  // Case statuses
  INVESTIGATION_OPEN: 'Open Investigation',
  PENDING_FOUR_EYES: 'Awaiting Dual Approval',
  CLOSED: 'Closed & Filed',

  // Customer risk ratings & account statuses
  HIGH_EDD: 'High Risk (EDD)',
  MEDIUM: 'Medium Risk',
  LOW: 'Low Risk',
  PROHIBITED: 'Restricted',
  DEBIT_HOLD: 'Debit Hold',
  ACTIVE: 'Active',
  FROZEN: 'Frozen',
  WHITELISTED: 'Trusted Account',

  // KYC statuses
  VERIFIED: 'Valid',
  EXPIRING_SOON: 'Expiring Soon',
  EXPIRED: 'Expired',

  // Watchlist dispositions & match algorithms
  PENDING_REVIEW: 'Pending Review',
  CONFIRMED_TRUE_HIT: 'Confirmed Match',
  DISMISSED_FALSE_POSITIVE: 'Cleared (False Match)',
  ESCALATED_RFI: 'Escalated',
  FUZZY_JARO_WINKLER: 'Name Similarity Check',
  PHONETIC_SOUNDEX: 'Sound-Alike Match',

  // CTR statuses
  PENDING_SUBMISSION: 'Ready for Filing',
  BATCHED_FOR_XML: 'Batched for Filing',
  SUBMITTED_TO_FIU: 'Submitted',

  // Roles
  ANALYST_L1: 'Analyst (L1)',
  ANALYST_L2: 'Lead Investigator',
  INVESTIGATOR_L2: 'Lead Investigator',
  SUPERVISOR: 'Compliance Supervisor',
  MLRO_CAMLCO: 'Chief Compliance Officer (MLRO)',
  CCO_L3: 'Chief Compliance Officer (MLRO)',
  AUDITOR: 'Auditor (Read-Only)',
  MODEL_AUDITOR: 'Auditor (Read-Only)',
  ADMIN: 'System Administrator',

  // Regulatory / wire flags
  HIGH_VALUE_THRESHOLD_HOLD: 'High-Value Threshold Check',
  TBML_OVER_INVOICE_TRIGGER: 'Trade Price Gap Alert',
  JAFZA_CORRIDOR_SCREEN: 'Free-Zone Corridor Check',
  SUB_CTR_STRUCTURING: 'Split Cash Below Limit',

  // Payment Rails & Corridors
  RTGS: 'BD-RTGS',
  BEFTN: 'BEFTN',
  NPSB: 'NPSB',
  INTERNAL: 'Internal Book Transfer',
  CHEQUE: 'Clearing Cheque',
  ATM_SETTLEMENT: 'ATM Settlement',
  MFS_BKASH: 'bKash MFS',
  MFS_NAGAD: 'Nagad MFS',
  AGENT_BANKING: 'Agent Banking',
  SWIFT_MT103: 'SWIFT MT103',
  SWIFT_MT202: 'SWIFT MT202',
  SWIFT_MT202_COV: 'SWIFT MT202 COV',
  ISO20022_PACS008: 'ISO 20022 pacs.008',
  ISO20022_PACS009: 'ISO 20022 pacs.009',

  // Account Types
  SAVINGS: 'Savings Account',
  CURRENT: 'Current Account',
  SALARY: 'Salary Account',
  CORPORATE: 'Corporate Account',
  FIXED_DEPOSIT: 'Fixed Deposit',
  FOREIGN_CURRENCY: 'Foreign Currency Account',
  NON_RESIDENT: 'Non-Resident Account',
  WALLET: 'Mobile Wallet',
  MERCHANT: 'Merchant Settlement Account',
  CORRESPONDENT_NOSTRO: 'Correspondent Nostro',
  INTERNAL_GL: 'Internal GL Control Account',

  // Payment Channels
  BRANCH: 'Branch Teller',
  INTERNET: 'Internet Banking',
  MOBILE_APP: 'Mobile Banking App',
  ATM: 'ATM Terminal',
  POS: 'POS Terminal',
  QR: 'QR Merchant',
  CORPORATE_PORTAL: 'Corporate Portal',
  MERCHANT_SETTLEMENT: 'Merchant Settlement',
  BATCH_PAYMENT: 'Batch Clearing',
  STANDING_INSTRUCTION: 'Standing Instruction',
  SCHEDULED_PAYMENT: 'Scheduled Payment',

  // Transaction Lifecycle States
  INITIATED: 'Initiated',
  VALIDATED: 'Validated',
  AUTHORIZED: 'Authorized',
  SCREENING: 'AML Screening',
  APPROVED: 'Approved',
  SETTLEMENT_PENDING: 'Pending Settlement',
  SETTLED: 'Settled',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  FAILED: 'Failed',
  REVERSED: 'Reversed',
  ON_HOLD: 'On Hold (Blocked)',

  // Canonical Module Names (One Vocabulary Everywhere)
  MODULE_RULES: 'Rules Studio & Thresholds',
  MODULE_RECOURSE: 'Recourse & Sensitivity Lab',
  MODULE_GOVERNANCE: 'Governance & WORM Audit',
  MODULE_STRESS_LAB: 'AML Stress Testing & Research',
};

/**
 * Formats operational SLA urgency explicitly in words for grayscale & screen-reader clarity (Rule 14).
 */
export function formatSlaUrgency(tierCode: 1 | 2 | 3, slaMinutesLeft: number): string {
  if (tierCode === 3) {
    return 'Cleared automatically via straight-through processing';
  }
  const absMins = Math.abs(Math.round(slaMinutesLeft));
  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;
  const durationText = hours > 0 ? `${hours} h${mins > 0 ? ` ${mins} m` : ''}` : `${mins} m`;

  if (slaMinutesLeft < 0) {
    return `Overdue by ${durationText} — immediate supervisor review required`;
  }
  if (tierCode === 1) {
    return `Urgent: payment held — decide within ${durationText}`;
  }
  return `Priority review — decide within ${durationText}`;
}

export function formatEnumLabel(raw: string | undefined | null): string {
  if (!raw) return '—';
  if (DISPLAY_LABELS[raw]) return DISPLAY_LABELS[raw]!;
  return raw
    .toLowerCase()
    .split('_')
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

/**
 * Masks any national ID or account string using a single uniform pattern (no double dashes).
 */
export function maskSensitiveIdentifier(val: string, kind: 'account' | 'id' | 'name' = 'account'): string {
  if (!val) return '••••';
  if (kind === 'name') {
    return val
      .split(/\s+/)
      .map((part, i) => (i === 0 ? part : '***'))
      .join(' ');
  }
  const clean = val.trim();
  if (clean.length <= 6) return '••••••';
  if (kind === 'id') {
    return `***-**-${clean.slice(-4).replace(/[^A-Za-z0-9]/g, '0')}`;
  }
  const segments = clean.split('-').filter(Boolean);
  if (segments.length >= 3) {
    return `${segments[0]}-${segments[1]}-****-${segments[segments.length - 1]!.slice(-4)}`;
  }
  return `${clean.slice(0, 4)}-****-${clean.slice(-4)}`;
}

/**
 * Single selector for open alerts across Sidebar, Overview View All, and Alert Queue header.
 */
export function getOpenAlerts(alerts: CommercialAlert[]): CommercialAlert[] {
  return alerts.filter(
    (a) =>
      (a.tierCode === 1 || a.tierCode === 2) &&
      a.status !== 'FALSE_POSITIVE_DISMISSED' &&
      a.status !== 'QUARANTINED'
  );
}

export function getOpenAlertsCount(alerts: CommercialAlert[]): number {
  return getOpenAlerts(alerts).length;
}

export interface ChannelLatencyPoint {
  rail: string;
  stpPct: number;
  fpPct: number;
  p99LatencyMs: number;
  peakLatencyMs: number;
}

/**
 * Shared simulated channel latency series ensuring Peak >= max(P99) on all views.
 */
export const CHANNEL_LATENCY_SERIES: ChannelLatencyPoint[] = [
  { rail: 'SWIFT MT700 / Documentary Credits', stpPct: 96.5, fpPct: 0.62, p99LatencyMs: 0.84, peakLatencyMs: 0.91 },
  { rail: 'ISO 20022 pacs.008 RTGS', stpPct: 95.2, fpPct: 0.74, p99LatencyMs: 0.81, peakLatencyMs: 0.89 },
  { rail: 'BEFTN Electronic Clearing', stpPct: 94.1, fpPct: 0.88, p99LatencyMs: 0.79, peakLatencyMs: 0.86 },
  { rail: 'MFS (bKash, Nagad, Rocket)', stpPct: 94.8, fpPct: 0.79, p99LatencyMs: 0.85, peakLatencyMs: 0.94 },
];

export function getGlobalLatencySummary() {
  const maxP99 = Math.max(...CHANNEL_LATENCY_SERIES.map((c) => c.p99LatencyMs));
  const peakMs = Math.max(maxP99, ...CHANNEL_LATENCY_SERIES.map((c) => c.peakLatencyMs));
  return { maxP99, peakMs };
}
