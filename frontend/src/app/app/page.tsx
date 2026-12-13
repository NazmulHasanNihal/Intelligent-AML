'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  GitBranch,
  Lock,
  PlusCircle,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { useTwinStore } from '@/store/twin-store';
import { JURISDICTIONS } from '@/lib/compliance/jurisdictions';
import { getGlobalLatencySummary, getOpenAlertsCount } from '@/lib/compliance/labels';
import { buildUnifiedTelemetrySnapshot } from '@/lib/telemetry/unifiedMetrics';
import { RESEARCH_RESULTS } from '@/lib/research/results';
import type { CommercialAlert } from '@/lib/data/commercialSeed';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  PiiText,
  RiskPill,
} from '@/components/ui';
import { MotionStagger, MotionItem } from '@/components/ui/motion-wrapper';
import {
  CHART_AXIS_STYLE,
  CHART_GRID_STYLE,
  CHART_SERIES_COLORS,
  CHART_TOOLTIP_STYLE,
} from '@/components/charts/ChartTheme';

const SYNTHETIC_HOURLY_VOLUME = [
  { hour: '08:00', tier1: 118, tier2: 64 },
  { hour: '10:00', tier1: 142, tier2: 78 },
  { hour: '12:00', tier1: 165, tier2: 91 },
  { hour: '14:00', tier1: 184, tier2: 102 },
  { hour: '16:00', tier1: 158, tier2: 88 },
  { hour: '18:00', tier1: 136, tier2: 71 },
];

export default function SurveillanceOverviewPage() {
  const router = useRouter();
  const {
    activeJurisdiction,
    baselineTier3Cleared,
    alerts,
    injectAlert,
    freezeAccount,
    liveTransactions,
    isStreamRunning,
    streamSpeed,
    dateRange,
    toggleStreamRunning,
    setStreamSpeed,
    consumerLag,
    liveTps,
    totalVolumeUsd24h,
    formatMoney,
    triggerScenarioSimulation,
    setFourEyesModalOpen,
    addToast,
  } = useAppStore();

  const {
    config: twinConfig,
    accounts: twinAccounts,
    customers: twinCustomers,
    journals: twinJournals,
    metrics: twinMetrics,
  } = useTwinStore();

  const horizonScale = dateRange === 'QTD' ? 42 : dateRange === '30D' ? 18 : dateRange === '7D' ? 5 : 1;
  const horizonLabel = dateRange === '24H' ? '24h' : dateRange;

  const jur = JURISDICTIONS[activeJurisdiction];

  const [sandboxOpen, setSandboxOpen] = useState(true);
  const [chartAsTable, setChartAsTable] = useState(false);
  const [testAmount, setTestAmount] = useState<number>(48500);
  const [testRail, setTestRail] = useState<string>('SWIFT MT700 (LC)');
  const [testPriceDev, setTestPriceDev] = useState<number>(333.3);
  const [testBurst, setTestBurst] = useState<boolean>(true);
  const [testCountry, setTestCountry] = useState<string>('United Arab Emirates (JAFZA)');
  const [isScoring, setIsScoring] = useState<boolean>(false);
  const [scoringResult, setScoringResult] = useState<any>(null);

  const snapshot = useMemo(
    () =>
      buildUnifiedTelemetrySnapshot({
        profileId: twinConfig.profile,
        speedMultiplier: streamSpeed,
        accounts: twinAccounts,
        customers: twinCustomers,
        journalsCount: twinJournals.length,
        alerts,
      }),
    [twinConfig.profile, streamSpeed, twinAccounts, twinCustomers, twinJournals.length, alerts]
  );

  const tier1Count = snapshot.tier1HoldsCount;
  const tier2Count = snapshot.tier2ReviewsCount;
  const total24h = baselineTier3Cleared + tier1Count + tier2Count;
  const openAlertsCount = snapshot.openAlertsCount;
  const { peakMs } = getGlobalLatencySummary();
  const stpRate = total24h > 0 ? Number(((baselineTier3Cleared / total24h) * 100).toFixed(1)) : 0;

  const tierMixData = useMemo(
    () => [
      { name: 'Tier 1 Hold', value: tier1Count, color: CHART_SERIES_COLORS.red },
      { name: 'Tier 2 Review', value: tier2Count, color: CHART_SERIES_COLORS.amber },
      { name: 'Tier 3 Clear', value: baselineTier3Cleared, color: CHART_SERIES_COLORS.emerald },
    ],
    [tier1Count, tier2Count, baselineTier3Cleared]
  );

  const liveHourlyVolume = useMemo(
    () => [
      ...SYNTHETIC_HOURLY_VOLUME.slice(0, 5),
      {
        hour: 'Now',
        tier1: Math.max(1, tier1Count),
        tier2: Math.max(1, tier2Count),
      },
    ],
    [tier1Count, tier2Count]
  );

  const urgentBreaches = useMemo(
    () =>
      alerts
        .filter((a) => a.tierCode === 1 && a.status !== 'FALSE_POSITIVE_DISMISSED')
        .slice(0, 2),
    [alerts]
  );

  const handleRunSandboxScore = async () => {
    setIsScoring(true);
    try {
      const declaredUnitValuation = Number(
        (9.8 * (1 + Math.max(0, testPriceDev) / 100)).toFixed(2)
      );
      const res = await fetch('/api/v1/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(testAmount) || 1000,
          sourceAccount: 'BDM-0104-48291092',
          targetAccount: 'AE-EBIL-4412-8819-3301',
          rail: testRail,
          burst: testBurst,
          crossBorder: testCountry !== 'United States',
          tbmlData: {
            declaredUnitValuation,
            benchmarkValuation: 9.8,
            hsCode: 'HS 5201.00',
          },
        }),
      });
      const data = await res.json();
      setScoringResult(data);
    } catch {
      addToast('Score Unavailable', 'Could not reach scoring service.', 'critical');
    } finally {
      setIsScoring(false);
    }
  };

  const handleInjectSandboxAlert = () => {
    if (!scoringResult) {
      addToast('Check Score First', 'Run a risk check before adding to the alert queue.', 'info');
      return;
    }
    const newId = `ALT-99${Math.floor(6000 + Math.random() * 3000)}`;
    const newAlert: CommercialAlert = {
      id: newId,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
      account: 'BDM-0104-48291092',
      entityName: 'Padma Loom & Agro Export Ltd (Synthetic)',
      amount: Number(testAmount),
      amountBdt: Number(testAmount) * jur.usdFxRate,
      rail: testRail,
      bic: 'BDMKBDDH',
      counterparty: 'AE-EBIL-4412-8819-3301',
      counterpartyName: 'Coral Dunes Commodities FZE',
      counterpartyBic: 'EBILAEAD',
      counterpartyCountry: testCountry,
      tier:
        scoringResult.tierCode === 1
          ? 'Tier 1 Hold'
          : scoringResult.tierCode === 2
            ? 'Tier 2 Review'
            : 'Tier 3 Clear',
      tierCode: scoringResult.tierCode,
      riskScore: scoringResult.rawProbability,
      status: 'PENDING_TRIAGE',
      assignee: 'Amina Rahman, CFE',
      typology: testPriceDev > 100 ? 'TBML Over-Invoicing' : 'High-Velocity Structuring Burst',
      typologyBadge: testPriceDev > 100 ? 'TBML' : 'Structuring',
      decisionSet: scoringResult.conformalSet,
      slaMinutesLeft: scoringResult.tierCode === 1 ? 55 : 180,
      flowConservationRatio: scoringResult.invariants.phiFlow,
      velocityBurstScore: scoringResult.invariants.lambdaU,
      whyFlagged: `Sample check scored ${Math.round((scoringResult.rawProbability ?? 0) * 100)}% risk (${scoringResult.tierLabel}) with ${testPriceDev}% price divergence.`,
    };
    injectAlert(newAlert);
  };

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Overview"
        subtitle={`Reporting Jurisdiction: ${jur.name} (${jur.shortCode}) · ${snapshot.profileLabel} (${snapshot.customerAccounts} Customer + ${snapshot.glControlAccounts} GL Accounts, ${snapshot.journalsCount} Journals) · Cash Limit ${
          jur.id === 'BD_BFIU'
            ? `৳${new Intl.NumberFormat('en-IN').format(jur.ctrThresholdNative)} BDT`
            : `${jur.currencySymbol}${jur.ctrThresholdNative.toLocaleString('en-US')} ${jur.currency}`
        }`}
        actions={
          <>
            <Link href="/triage">
              <Button variant="secondary" size="sm">
                View Alert Queue
              </Button>
            </Link>
            <Link href="/sar">
              <Button variant="primary" size="sm">
                New SAR Report
              </Button>
            </Link>
          </>
        }
      />

      {/* 4 Equal-Height Compact KPI Cards */}
      <MotionStagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <MotionItem className="flex">
          <Link
            href="/triage?tier=ALL"
            className="flex-1 rounded-xl bg-panel border border-line hover:border-accent/50 p-3 flex flex-col justify-between gap-1.5 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-muted">
              <span className="font-medium">Simulation Checks ({horizonLabel})</span>
              <TrendingUp className="w-4 h-4 text-accent" strokeWidth={1.75} />
            </div>
            <div className="text-xl font-mono font-semibold text-fg tabular-aml">
              {twinMetrics.generatedEvents.toLocaleString()}
            </div>
            <div className="flex items-center justify-between text-xs text-muted pt-1.5 border-t border-line">
              <span className="font-mono text-tier-3 tabular-aml">STP: {stpRate}%</span>
              <span className="font-mono tabular-aml" title="Projected daily institutional volume from active bank profile">
                Proj: {(snapshot.dailyProjectedChecks * horizonScale).toLocaleString()}
              </span>
            </div>
          </Link>
        </MotionItem>

        <MotionItem className="flex">
          <Link
            href="/triage?tier=T1"
            className="flex-1 rounded-xl bg-panel border border-line border-l-2 border-l-tier-1 hover:border-tier-1/60 p-3 flex flex-col justify-between gap-1.5 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-muted">
              <span className="font-medium">Urgent Holds</span>
              <ShieldAlert className="w-4 h-4 text-tier-1" strokeWidth={1.75} />
            </div>
            <div className="text-xl font-mono font-semibold text-tier-1 tabular-aml">
              {tier1Count.toLocaleString()}
            </div>
            <div className="flex items-center justify-between text-xs text-muted pt-1.5 border-t border-line">
              <span>Blocked automatically</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </div>
          </Link>
        </MotionItem>

        <MotionItem className="flex">
          <Link
            href="/triage?tier=T2"
            className="flex-1 rounded-xl bg-panel border border-line border-l-2 border-l-tier-2 hover:border-tier-2/60 p-3 flex flex-col justify-between gap-1.5 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-muted">
              <span className="font-medium">Needs Officer Review</span>
              <AlertTriangle className="w-4 h-4 text-tier-2" strokeWidth={1.75} />
            </div>
            <div className="text-xl font-mono font-semibold text-tier-2 tabular-aml">
              {tier2Count.toLocaleString()}
            </div>
            <div className="flex items-center justify-between text-xs text-muted pt-1.5 border-t border-line">
              <span>Waiting for analyst</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </div>
          </Link>
        </MotionItem>

        <MotionItem className="flex">
          <div className="flex-1 rounded-xl bg-panel border border-line p-3 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between text-xs text-muted">
              <span className="font-medium">Average Check Time</span>
              <Clock className="w-4 h-4 text-accent" strokeWidth={1.75} />
            </div>
            <div className="text-xl font-mono font-semibold text-fg tabular-aml">
              {snapshot.meanLatencyMs.toFixed(2)} ms
            </div>
            <div className="flex items-center justify-between text-xs text-muted pt-1.5 border-t border-line tabular-aml gap-2">
              <span className="font-mono truncate">Peak {peakMs.toFixed(2)} · P99 {snapshot.p99LatencyMs.toFixed(2)} ms</span>
              <span className="text-tier-3 font-semibold font-mono shrink-0">
                {isStreamRunning ? `${snapshot.throughputTps.toLocaleString()} tx/s · ${streamSpeed}x` : 'Paused'}
              </span>
            </div>
          </div>
        </MotionItem>
      </MotionStagger>

      {/* Row 2: Charts + Live Payment Stream Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-5 rounded-xl bg-panel border border-line p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-fg">Hourly Alert Activity</h2>
              <p className="text-xs text-muted">Simulated transfer holds and reviews by hour</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setChartAsTable((v) => !v)}
                className="px-2 py-1 rounded text-xs border border-line bg-surface text-muted hover:text-fg cursor-pointer"
              >
                {chartAsTable ? 'Chart' : 'Table'}
              </button>
              <Badge variant="neutral">{isStreamRunning ? 'Live Updating' : 'Paused'}</Badge>
            </div>
          </div>
          {chartAsTable ? (
            <div className="h-40 overflow-y-auto rounded-lg border border-line">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface border-b border-line text-muted">
                  <tr>
                    <th className="px-2.5 py-1.5">Window</th>
                    <th className="px-2.5 py-1.5 text-right">Urgent Hold</th>
                    <th className="px-2.5 py-1.5 text-right">Needs Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono tabular-aml">
                  {liveHourlyVolume.map((row) => (
                    <tr key={row.hour}>
                      <td className="px-2.5 py-1 text-fg">{row.hour}</td>
                      <td className="px-2.5 py-1 text-right text-tier-1">{row.tier1}</td>
                      <td className="px-2.5 py-1 text-right text-tier-2">{row.tier2}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              className="h-40 w-full"
              role="img"
              aria-label={`Hourly alert activity chart from 08:00 to Now showing ${tier1Count} urgent holds and ${tier2Count} review alerts`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={liveHourlyVolume} margin={{ top: 6, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid {...CHART_GRID_STYLE} />
                  <XAxis dataKey="hour" stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} />
                  <YAxis stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE.contentStyle} labelStyle={CHART_TOOLTIP_STYLE.labelStyle} />
                  <Area
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="tier1"
                    name="Urgent Hold"
                    stroke={CHART_SERIES_COLORS.red}
                    fill={CHART_SERIES_COLORS.red}
                    fillOpacity={0.18}
                  />
                  <Area
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="tier2"
                    name="Needs Review"
                    stroke={CHART_SERIES_COLORS.amber}
                    fill={CHART_SERIES_COLORS.amber}
                    fillOpacity={0.15}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-3 rounded-xl bg-panel border border-line p-3.5 flex flex-col justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-fg">Payment Decisions</h2>
            <p className="text-xs text-muted">
              {RESEARCH_RESULTS.headlineMetrics.empiricalBoundCoveragePct}% Empirical Conformal Bound (Sim.)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-24 h-28 shrink-0" aria-hidden="true" inert>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={tierMixData}
                    dataKey="value"
                    innerRadius={26}
                    outerRadius={42}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {tierMixData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-1.5 text-xs font-mono min-w-0">
              {tierMixData.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1.5 text-muted truncate font-sans">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="font-semibold text-fg tabular-aml shrink-0">
                    {item.name === 'Tier 3 Clear'
                      ? baselineTier3Cleared.toLocaleString()
                      : item.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1 pt-2 border-t border-line">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">On-Time Handling</span>
              <span className="font-mono text-tier-3 font-semibold tabular-aml">98.4%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
              <div className="h-full bg-tier-3 rounded-full" style={{ width: '98.4%' }} />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl bg-panel border border-line p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-fg truncate">Live Simulation Stream</h2>
              <p className="text-xs text-muted truncate">Real-time simulated bank traffic</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleStreamRunning}
                className={`px-2 py-1 rounded text-xs font-medium border cursor-pointer ${
                  isStreamRunning
                    ? 'bg-tier3-emerald-bg text-tier-3 border-tier3-emerald-border'
                    : 'bg-tier2-amber-bg text-tier-2 border-tier2-amber-border'
                }`}
              >
                {isStreamRunning ? 'Live' : 'Paused'}
              </button>
              {([1, 2, 5, 10] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setStreamSpeed(spd)}
                  className={`min-h-[24px] px-1.5 rounded text-xs font-mono cursor-pointer border ${
                    streamSpeed === spd
                      ? 'bg-accent/15 text-accent border-accent/40 font-semibold'
                      : 'bg-surface text-muted border-line hover:text-fg'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => triggerScenarioSimulation('overpriced-trade')}
              className="px-2 py-1 rounded-md bg-surface hover:bg-panel-raised border border-line text-fg text-left font-medium truncate cursor-pointer"
            >
              + Overpriced Trade
            </button>
            <button
              type="button"
              onClick={() => triggerScenarioSimulation('split-cash')}
              className="px-2 py-1 rounded-md bg-surface hover:bg-panel-raised border border-line text-fg text-left font-medium truncate cursor-pointer"
            >
              + Split Cash
            </button>
            <button
              type="button"
              onClick={() => triggerScenarioSimulation('offshore-loop')}
              className="px-2 py-1 rounded-md bg-surface hover:bg-panel-raised border border-line text-fg text-left font-medium truncate cursor-pointer"
            >
              + Offshore Loop
            </button>
            <button
              type="button"
              onClick={() => triggerScenarioSimulation('clean-payroll')}
              className="px-2 py-1 rounded-md bg-surface hover:bg-panel-raised border border-line text-fg text-left font-medium truncate cursor-pointer"
            >
              + Clean Payroll
            </button>
          </div>

          <div className="space-y-1.5 text-xs">
            {liveTransactions.slice(0, 2).map((tx) => (
              <button
                key={tx.id}
                type="button"
                data-card-row="true"
                onClick={() => {
                  if (tx.tierCode === 3) {
                    addToast(
                      `Cleared: ${tx.entityName}`,
                      `${tx.id} · ${formatMoney(tx.amountBdt)} on ${tx.rail} (${tx.latencyMs}ms)`,
                      'success'
                    );
                  } else {
                    router.push(`/triage?q=${encodeURIComponent(tx.entityName)}`);
                  }
                }}
                className="w-full text-left flex items-center justify-between gap-2 rounded-md bg-surface hover:bg-panel-raised border border-line px-2.5 py-1.5 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="font-medium text-fg truncate">{tx.entityName}</div>
                  <div className="text-xs text-muted font-mono truncate">
                    {tx.id} · {tx.rail} · {tx.latencyMs}ms
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono font-semibold text-fg tabular-aml">
                    {formatMoney(tx.amountBdt)}
                  </div>
                  <div
                    className={`text-xs font-medium ${
                      tx.tierCode === 1
                        ? 'text-tier-1'
                        : tx.tierCode === 2
                          ? 'text-tier-2'
                          : 'text-tier-3'
                    }`}
                  >
                    {tx.decisionLabel}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Urgent Hold Alerts + Quick Transaction Test Side-by-Side for 100% Zoom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-7 rounded-xl bg-panel border border-line p-3.5 space-y-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-1.5 border-b border-line">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-tier-1" strokeWidth={1.75} />
              <h2 className="text-sm font-semibold text-fg">Urgent Hold Alerts</h2>
            </div>
            <Link
              href="/triage"
              className="text-xs font-mono text-accent hover:underline inline-flex items-center min-h-[24px] px-1 gap-1"
            >
              <span>View All ({openAlertsCount.toLocaleString()})</span>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </Link>
          </div>

          {urgentBreaches.length === 0 ? (
            <EmptyState title="No Urgent Breaches" description="All Tier 1 alerts cleared." />
          ) : (
            <div className="space-y-2">
              {urgentBreaches.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-lg bg-surface border border-line p-3 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <RiskPill tier="tier-1" label={alert.tier} />
                      <span className="font-mono text-xs font-semibold text-fg tabular-aml">
                        {alert.id}
                      </span>
                      <span className="text-xs font-medium text-fg truncate">{alert.entityName}</span>
                    </div>
                    <div className="text-right font-mono tabular-aml shrink-0">
                      <span className="text-xs font-semibold text-tier-1">
                        {formatMoney(alert.amountBdt)}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-muted line-clamp-1">{alert.whyFlagged}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-line text-xs">
                    <PiiText value={alert.account} type="account" />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={GitBranch}
                        onClick={() => router.push(`/graph?node=${encodeURIComponent(alert.account)}`)}
                      >
                        Graph
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={FileText}
                        onClick={() => router.push(`/sar?caseId=${alert.caseId || 'CASE-2026-0881'}`)}
                      >
                        Draft SAR
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        icon={Lock}
                        title="4-Eyes Emergency Freeze"
                        onClick={() =>
                          setFourEyesModalOpen(true, {
                            actionType: 'ACCOUNT_FREEZE',
                            actionTitle: `Emergency Freeze: ${alert.account}`,
                            targetId: alert.account,
                            onApproved: () => {
                              void freezeAccount(
                                alert.account,
                                `Urgent freeze ratified on ${alert.id}`
                              );
                            },
                          })
                        }
                      >
                        Freeze
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Always-Ready Quick Transaction Test */}
        <div className="lg:col-span-5 rounded-xl bg-panel border border-line overflow-hidden flex flex-col justify-between">
          <button
            type="button"
            onClick={() => setSandboxOpen(true)}
            aria-expanded={sandboxOpen}
            className="w-full px-3.5 py-2.5 bg-surface border-b border-line flex items-center justify-between text-xs cursor-pointer"
          >
            <span className="flex items-center gap-2 font-semibold text-fg">
              <SlidersHorizontal className="w-4 h-4 text-accent" strokeWidth={1.75} />
              Quick Transaction Test
            </span>
            <ChevronDown
              className={`w-4 h-4 text-muted transition-transform ${sandboxOpen ? 'rotate-180' : ''}`}
              strokeWidth={1.75}
            />
          </button>

          <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <label htmlFor="sim-amount" className="text-muted block mb-1">Amount (USD)</label>
                <input
                  id="sim-amount"
                  type="number"
                  value={testAmount}
                  onChange={(e) => setTestAmount(Number(e.target.value))}
                  className="h-8 w-full rounded-lg bg-surface border border-line px-2.5 font-mono text-fg tabular-aml"
                />
              </div>
              <div>
                <label htmlFor="sim-rail" className="text-muted block mb-1">Channel</label>
                <select
                  id="sim-rail"
                  value={testRail}
                  onChange={(e) => setTestRail(e.target.value)}
                  className="h-8 w-full rounded-lg bg-surface border border-line px-2 text-fg"
                >
                  <option value="SWIFT MT700 (LC)">SWIFT MT700 (LC)</option>
                  <option value="SWIFT MT103">SWIFT MT103</option>
                  <option value="ISO 20022 pacs.008">ISO 20022</option>
                  <option value="bKash/Nagad MFS">bKash / Nagad</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-price-gap" className="text-muted block mb-1">Price Gap (%)</label>
                <input
                  id="sim-price-gap"
                  type="number"
                  value={testPriceDev}
                  onChange={(e) => setTestPriceDev(Number(e.target.value))}
                  className="h-8 w-full rounded-lg bg-surface border border-line px-2.5 font-mono text-fg tabular-aml"
                />
              </div>
              <div>
                <label htmlFor="sim-speed" className="text-muted block mb-1">Speed</label>
                <select
                  id="sim-speed"
                  value={testBurst ? 'true' : 'false'}
                  onChange={(e) => setTestBurst(e.target.value === 'true')}
                  className="h-8 w-full rounded-lg bg-surface border border-line px-2 text-fg"
                >
                  <option value="true">Rapid Burst (&gt;5/10m)</option>
                  <option value="false">Normal Speed</option>
                </select>
              </div>
              <div className="col-span-2">
                <label htmlFor="sim-country" className="text-muted block mb-1">Destination</label>
                <select
                  id="sim-country"
                  value={testCountry}
                  onChange={(e) => setTestCountry(e.target.value)}
                  className="h-8 w-full rounded-lg bg-surface border border-line px-2 text-fg"
                >
                  <option value="United Arab Emirates (JAFZA)">UAE (JAFZA Free Zone)</option>
                  <option value="Singapore">Singapore</option>
                  <option value="United States">United States</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                icon={Activity}
                loading={isScoring}
                onClick={handleRunSandboxScore}
              >
                Test Risk Score
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={PlusCircle}
                disabled={!scoringResult}
                onClick={handleInjectSandboxAlert}
              >
                + Add to Alert Queue
              </Button>
            </div>

            {scoringResult && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg bg-surface border border-line p-2.5 text-xs tabular-aml">
                <div>
                  <span className="text-muted block">Risk Score</span>
                  <span className="font-mono text-fg font-semibold">
                    {Math.round((scoringResult.rawProbability ?? 0) * 100)}%
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Pass-Through</span>
                  <span className="font-mono text-accent font-semibold">
                    {Math.round((scoringResult.invariants?.phiFlow ?? 0) * 100)}%
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Speed Rate</span>
                  <span className="font-mono text-tier-2 font-semibold">
                    {scoringResult.invariants?.lambdaU} / hr
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Decision</span>
                  <span className="text-fg font-semibold">{scoringResult.tierLabel}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
