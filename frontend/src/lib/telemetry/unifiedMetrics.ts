import type { CommercialAlert } from '@/lib/data/commercialSeed';
import { INITIAL_ALERTS } from '@/lib/data/commercialSeed';
import { CHANNEL_LATENCY_SERIES, getGlobalLatencySummary, getOpenAlerts } from '@/lib/compliance/labels';
import { buildSyntheticBankWorld, SIMULATION_PROFILES } from '@/lib/twin/worldBuilder';
import type { SimulationProfileId, TwinAccount, TwinCustomer, TwinTransaction } from '@/lib/twin/types';

/**
 * Converts a flagged Digital Twin transaction into a traceable CommercialAlert
 * so Overview, Sidebar badge, Alert Queue, Ledger, and Time Machine share identical IDs and counts.
 */
export function twinTransactionToAlert(
  tx: TwinTransaction,
  customers: TwinCustomer[] = []
): CommercialAlert {
  const cust = customers.find((c) => c.id === tx.customerId);
  const entityName = cust ? cust.name : `Simulated Entity (${tx.sourceAccountId})`;
  const tierCode: 1 | 2 | 3 = tx.decisionTier === 1 ? 1 : tx.decisionTier === 2 ? 2 : 3;
  const tier: CommercialAlert['tier'] =
    tierCode === 1 ? 'Tier 1 Hold' : tierCode === 2 ? 'Tier 2 Review' : 'Tier 3 Clear';

  return {
    id: `ALT-${tx.id}`,
    timestamp: tx.timestamp.replace('T', ' ').slice(0, 19) + ' UTC',
    account: tx.sourceAccountId,
    entityName,
    amount: tx.convertedAmountUsd,
    amountBdt: tx.convertedAmountBdt,
    rail: tx.rail,
    bic: tx.counterpartyBankBic || 'BDMKBDDH',
    counterparty: tx.destinationAccountId,
    counterpartyName: tx.destinationAccountId,
    counterpartyBic: tx.counterpartyBankBic || 'BDMKBDDH',
    counterpartyCountry: tx.destinationCountry === 'BGD' ? 'Bangladesh' : tx.destinationCountry,
    tier,
    tierCode,
    riskScore: tx.riskScore,
    status: tierCode === 3 ? 'FALSE_POSITIVE_DISMISSED' : 'PENDING_TRIAGE',
    assignee: tierCode === 1 ? 'Amina Rahman, CFE' : 'Tanvir Ahmed',
    typology: tx.typology ?? tx.paymentPurpose,
    typologyBadge: tierCode === 1 ? 'Urgent Hold' : 'Officer Review',
    decisionSet: tierCode === 1 ? 'Urgent Hold' : 'Officer Review',
    slaMinutesLeft: tierCode === 1 ? 45 : 180,
    whyFlagged: tx.explanationSummary || `Flagged on ${tx.rail}: ${tx.paymentPurpose}.`,
    flowConservationRatio: tierCode === 1 ? 0.96 : 0.74,
    velocityBurstScore: tierCode === 1 ? 4.4 : 2.5,
  };
}

/**
 * Generates initial alert list synchronized between the deterministic world seed (20261206)
 * and curated case alerts (TBML +333.3%, sub-CTR structuring) without duplicated template padding.
 */
export function buildUnifiedInitialAlerts(seed = 20261206): CommercialAlert[] {
  const world = buildSyntheticBankWorld({ seed });
  const flaggedFromWorld = world.transactions
    .filter((tx) => tx.decisionTier === 1 || tx.decisionTier === 2)
    .map((tx) => twinTransactionToAlert(tx, world.customers));

  const seenIds = new Set<string>();
  const combined: CommercialAlert[] = [];
  for (const alert of [...flaggedFromWorld, ...INITIAL_ALERTS]) {
    if (seenIds.has(alert.id)) continue;
    seenIds.add(alert.id);
    combined.push(alert);
  }
  return combined;
}

export interface UnifiedTelemetrySnapshot {
  profileId: SimulationProfileId;
  profileLabel: string;
  throughputTps: number;
  dailyProjectedChecks: number;
  totalAccounts: number;
  customerAccounts: number;
  glControlAccounts: number;
  totalCustomers: number;
  journalsCount: number;
  openAlertsCount: number;
  tier1HoldsCount: number;
  tier2ReviewsCount: number;
  meanLatencyMs: number;
  p99LatencyMs: number;
  peakLatencyMs: number;
}

export function buildUnifiedTelemetrySnapshot(params: {
  profileId: SimulationProfileId;
  speedMultiplier: number;
  accounts: TwinAccount[];
  customers: TwinCustomer[];
  journalsCount: number;
  alerts: CommercialAlert[];
}): UnifiedTelemetrySnapshot {
  const profile = SIMULATION_PROFILES[params.profileId] ?? SIMULATION_PROFILES.MEDIUM_BANK;
  const openAlerts = getOpenAlerts(params.alerts);
  const tier1HoldsCount = openAlerts.filter((a) => a.tierCode === 1).length;
  const tier2ReviewsCount = openAlerts.filter((a) => a.tierCode === 2).length;
  const customerAccounts = params.accounts.filter((a) => a.type !== 'INTERNAL_GL').length;
  const glControlAccounts = params.accounts.length - customerAccounts;
  const throughputTps = Math.round(profile.targetTps * Math.max(1, params.speedMultiplier));
  const dailyProjectedChecks = throughputTps * 86400;
  const { maxP99, peakMs } = getGlobalLatencySummary();
  const meanLatencyMs = Number(
    (
      CHANNEL_LATENCY_SERIES.reduce((sum, c) => sum + c.p99LatencyMs, 0) /
      CHANNEL_LATENCY_SERIES.length
    ).toFixed(2)
  );

  return {
    profileId: params.profileId,
    profileLabel: profile.label,
    throughputTps,
    dailyProjectedChecks,
    totalAccounts: params.accounts.length,
    customerAccounts,
    glControlAccounts,
    totalCustomers: params.customers.length,
    journalsCount: params.journalsCount,
    openAlertsCount: openAlerts.length,
    tier1HoldsCount,
    tier2ReviewsCount,
    meanLatencyMs,
    p99LatencyMs: maxP99,
    peakLatencyMs: peakMs,
  };
}
