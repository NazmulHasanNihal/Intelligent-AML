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
import { JURISDICTIONS } from '@/lib/compliance/jurisdictions';
import type { CommercialAlert } from '@/lib/data/commercialSeed';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  PiiText,
  RiskPill,
} from '@/components/ui';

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
    setFourEyesModalOpen,
    addToast,
  } = useAppStore();

  const jur = JURISDICTIONS[activeJurisdiction];

  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [testAmount, setTestAmount] = useState<number>(48500);
  const [testRail, setTestRail] = useState<string>('SWIFT MT700 (LC)');
  const [testPriceDev, setTestPriceDev] = useState<number>(333.7);
  const [testBurst, setTestBurst] = useState<boolean>(true);
  const [testCountry, setTestCountry] = useState<string>('United Arab Emirates (JAFZA)');
  const [isScoring, setIsScoring] = useState<boolean>(false);
  const [scoringResult, setScoringResult] = useState<any>(null);

  const tier1Count = alerts.filter(
    (a) => a.tierCode === 1 && a.status !== 'FALSE_POSITIVE_DISMISSED'
  ).length;
  const tier2Count = alerts.filter(
    (a) => a.tierCode === 2 && a.status !== 'FALSE_POSITIVE_DISMISSED'
  ).length;
  const total24h = baselineTier3Cleared + tier1Count + tier2Count;
  const stpRate = Number(((baselineTier3Cleared / total24h) * 100).toFixed(1));

  const tierMixData = useMemo(
    () => [
      { name: 'Tier 1 Hold', value: tier1Count, color: '#EF4444' },
      { name: 'Tier 2 Review', value: tier2Count, color: '#F59E0B' },
      { name: 'Tier 3 Clear', value: Math.round(baselineTier3Cleared / 100), color: '#10B981' },
    ],
    [tier1Count, tier2Count, baselineTier3Cleared]
  );

  const urgentBreaches = useMemo(
    () =>
      alerts
        .filter((a) => a.tierCode === 1 && a.status !== 'FALSE_POSITIVE_DISMISSED')
        .slice(0, 3),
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
          sourceAccount: 'BD22-EBLB-4829-1092-8823',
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
      addToast('Scoring Unavailable', 'Could not reach local scoring route.', 'critical');
    } finally {
      setIsScoring(false);
    }
  };

  const handleInjectSandboxAlert = () => {
    if (!scoringResult) {
      addToast('Score First', 'Run C-STGB scoring before injecting into queue.', 'info');
      return;
    }
    const newId = `ALT-99${Math.floor(6000 + Math.random() * 3000)}`;
    const newAlert: CommercialAlert = {
      id: newId,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
      account: 'BD22-EBLB-4829-1092-8823',
      entityName: 'Meghna Industrial & Agro Processing Ltd',
      amount: Number(testAmount),
      amountBdt: Number(testAmount) * jur.usdFxRate,
      rail: testRail,
      bic: 'EBLBBDDH',
      counterparty: 'AE-EBIL-4412-8819-3301',
      counterpartyName: 'Gulf Star Commodities FZE',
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
      whyFlagged: `C-STGB sandbox score (${scoringResult.rawProbability}) assigned ${scoringResult.conformalSet} with ${testPriceDev}% customs divergence.`,
    };
    injectAlert(newAlert);
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Executive Surveillance Overview"
        subtitle={`${jur.name} · ${jur.statutoryAct} · Cash CTR ${jur.currencySymbol}${jur.ctrThresholdNative.toLocaleString()} ${jur.currency}`}
        actions={
          <>
            <Link href="/triage">
              <Button variant="secondary" size="sm">
                Open Triage Queue
              </Button>
            </Link>
            <Link href="/sar">
              <Button variant="primary" size="sm">
                New STR / SAR
              </Button>
            </Link>
          </>
        }
      />

      {/* 4 Equal-Height KPI Cards (Deep-link via nuqs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/triage?tier=ALL"
          className="rounded-xl bg-panel border border-line hover:border-accent/50 p-4 flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="font-medium">24h Monitored Volume</span>
            <TrendingUp className="w-4 h-4 text-accent" strokeWidth={1.5} />
          </div>
          <div className="text-2xl font-mono font-semibold text-fg tabular-aml">
            {total24h.toLocaleString()}
          </div>
          <div className="flex items-center justify-between text-xs text-muted pt-2 border-t border-line">
            <span className="font-mono text-tier-3 tabular-aml">STP: {stpRate}%</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
        </Link>

        <Link
          href="/triage?tier=T1"
          className="rounded-xl bg-panel border border-line border-l-2 border-l-tier-1 hover:border-tier-1/60 p-4 flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="font-medium">Tier 1 Hold Queue</span>
            <ShieldAlert className="w-4 h-4 text-tier-1" strokeWidth={1.5} />
          </div>
          <div className="text-2xl font-mono font-semibold text-tier-1 tabular-aml">
            {tier1Count.toLocaleString()}
          </div>
          <div className="flex items-center justify-between text-xs text-muted pt-2 border-t border-line">
            <span className="font-mono">Γ = {'{1}'} Auto-Hold</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
        </Link>

        <Link
          href="/triage?tier=T2"
          className="rounded-xl bg-panel border border-line border-l-2 border-l-tier-2 hover:border-tier-2/60 p-4 flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="font-medium">Tier 2 Officer Queue</span>
            <AlertTriangle className="w-4 h-4 text-tier-2" strokeWidth={1.5} />
          </div>
          <div className="text-2xl font-mono font-semibold text-tier-2 tabular-aml">
            {tier2Count.toLocaleString()}
          </div>
          <div className="flex items-center justify-between text-xs text-muted pt-2 border-t border-line">
            <span className="font-mono">Γ = {'{0, 1}'} Review</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
        </Link>

        <div className="rounded-xl bg-panel border border-line p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="font-medium">Clearing Latency SLA</span>
            <Clock className="w-4 h-4 text-accent" strokeWidth={1.5} />
          </div>
          <div className="text-2xl font-mono font-semibold text-fg tabular-aml">0.45 ms</div>
          <div className="flex items-center justify-between text-xs text-muted pt-2 border-t border-line font-mono tabular-aml">
            <span>P99: 0.82 ms</span>
            <span className="text-tier-3 font-semibold">100% IN BOUNDS</span>
          </div>
        </div>
      </div>

      {/* Charts Row: Alert Volume & Tier Mix Donut + SLA Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl bg-panel border border-line p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-fg">Hourly Alert Volume</h2>
              <p className="text-xs text-muted">Synthetic multi-rail replay telemetry</p>
            </div>
            <Badge variant="neutral">Synthetic Data</Badge>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SYNTHETIC_HOURLY_VOLUME} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="hour" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--theme-panel)',
                    borderColor: 'var(--theme-line)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="tier1" name="Tier 1 Hold" stroke="#EF4444" fill="#EF4444" fillOpacity={0.18} />
                <Area type="monotone" dataKey="tier2" name="Tier 2 Review" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-panel border border-line p-4 flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-fg">Conformal Tier Mix &amp; SLA Compliance</h2>
            <p className="text-xs text-muted">Empirical Missed-Illicit Rate (FNR): 0.76% (α = 0.01)</p>
          </div>

          <div className="h-40 w-full flex items-center">
            <div className="w-[55%] h-full" aria-hidden="true" inert>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={tierMixData}
                    dataKey="value"
                    innerRadius={38}
                    outerRadius={58}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {tierMixData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--theme-panel)',
                      borderColor: 'var(--theme-line)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2 text-xs font-mono">
              {tierMixData.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-muted">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.name}
                  </span>
                  <span className="font-semibold text-fg tabular-aml">
                    {item.name === 'Tier 3 Clear'
                      ? baselineTier3Cleared.toLocaleString()
                      : item.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-line">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-muted">SLA Triage Adherence</span>
              <span className="text-tier-3 font-semibold tabular-aml">98.4% On-Time</span>
            </div>
            <div className="h-2 w-full rounded-full bg-surface overflow-hidden">
              <div className="h-full bg-tier-3 rounded-full" style={{ width: '98.4%' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Urgent Action Feed */}
      <div className="rounded-xl bg-panel border border-line p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-line">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-tier-1" strokeWidth={1.5} />
            <h2 className="text-sm font-semibold text-fg">Urgent Tier 1 Interdiction Feed</h2>
          </div>
          <Link
            href="/triage"
            className="text-xs font-mono text-accent hover:underline inline-flex items-center min-h-[28px] px-1 gap-1"
          >
            <span>View All ({alerts.length.toLocaleString()})</span>
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        </div>

        {urgentBreaches.length === 0 ? (
          <EmptyState title="No Urgent Breaches" description="All Tier 1 alerts cleared." />
        ) : (
          <div className="space-y-2.5">
            {urgentBreaches.map((alert) => (
              <div
                key={alert.id}
                className="rounded-lg bg-surface border border-line p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <RiskPill tier="tier-1" label={alert.tier} />
                    <span className="font-mono text-xs font-semibold text-fg tabular-aml">
                      {alert.id}
                    </span>
                    <span className="text-xs font-medium text-fg">{alert.entityName}</span>
                  </div>
                  <div className="text-right font-mono tabular-aml">
                    <span className="text-xs font-semibold text-tier-1 block">
                      ${alert.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD
                    </span>
                    <span className="text-xs text-muted">
                      ৳{alert.amountBdt.toLocaleString()} BDT
                    </span>
                  </div>
                </div>

                <p className="text-xs text-muted">{alert.whyFlagged}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line text-xs">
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
                      onClick={() =>
                        setFourEyesModalOpen(true, {
                          actionType: 'ACCOUNT_FREEZE',
                          actionTitle: `Emergency Freeze: ${alert.account}`,
                          targetId: alert.account,
                        })
                      }
                    >
                      Freeze (4-Eyes)
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible C-STGB Mathematical Scoring Sandbox */}
      <div className="rounded-xl bg-panel border border-line overflow-hidden">
        <button
          type="button"
          onClick={() => setSandboxOpen(!sandboxOpen)}
          aria-expanded={sandboxOpen}
          className="w-full px-4 py-3 bg-surface border-b border-line flex items-center justify-between text-xs cursor-pointer"
        >
          <span className="flex items-center gap-2 font-semibold text-fg">
            <SlidersHorizontal className="w-4 h-4 text-accent" strokeWidth={1.5} />
            C-STGB Mathematical Scoring Sandbox (P_illicit, α_u, λ_u(t), Φ_flow, Γ(u))
          </span>
          <ChevronDown
            className={`w-4 h-4 text-muted transition-transform ${sandboxOpen ? 'rotate-180' : ''}`}
            strokeWidth={1.5}
          />
        </button>

        {sandboxOpen && (
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs font-mono">
              <div>
                <label className="text-muted block mb-1">Amount (USD)</label>
                <input
                  type="number"
                  value={testAmount}
                  onChange={(e) => setTestAmount(Number(e.target.value))}
                  className="h-9 w-full rounded-lg bg-surface border border-line px-3 text-fg tabular-aml"
                />
              </div>
              <div>
                <label className="text-muted block mb-1">Rail</label>
                <select
                  value={testRail}
                  onChange={(e) => setTestRail(e.target.value)}
                  className="h-9 w-full rounded-lg bg-surface border border-line px-2.5 text-fg"
                >
                  <option value="SWIFT MT700 (LC)">SWIFT MT700 (LC)</option>
                  <option value="SWIFT MT103">SWIFT MT103</option>
                  <option value="ISO 20022 pacs.008">ISO 20022 pacs.008</option>
                  <option value="bKash/Nagad MFS">bKash / Nagad MFS</option>
                </select>
              </div>
              <div>
                <label className="text-muted block mb-1">TBML Divergence (%)</label>
                <input
                  type="number"
                  value={testPriceDev}
                  onChange={(e) => setTestPriceDev(Number(e.target.value))}
                  className="h-9 w-full rounded-lg bg-surface border border-line px-3 text-fg tabular-aml"
                />
              </div>
              <div>
                <label className="text-muted block mb-1">Hawkes Burst</label>
                <select
                  value={testBurst ? 'true' : 'false'}
                  onChange={(e) => setTestBurst(e.target.value === 'true')}
                  className="h-9 w-full rounded-lg bg-surface border border-line px-2.5 text-fg"
                >
                  <option value="true">Active Burst (&gt;5/10m)</option>
                  <option value="false">Normal Cadence</option>
                </select>
              </div>
              <div>
                <label className="text-muted block mb-1">Corridor</label>
                <select
                  value={testCountry}
                  onChange={(e) => setTestCountry(e.target.value)}
                  className="h-9 w-full rounded-lg bg-surface border border-line px-2.5 text-fg"
                >
                  <option value="United Arab Emirates (JAFZA)">UAE (JAFZA)</option>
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
                Compute C-STGB Score
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={PlusCircle}
                disabled={!scoringResult}
                onClick={handleInjectSandboxAlert}
              >
                + Inject into Live Queue
              </Button>
            </div>

            {scoringResult && (
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 rounded-xl bg-surface border border-line p-3 text-xs font-mono tabular-aml">
                <div>
                  <span className="text-muted block">P_illicit</span>
                  <span className="text-fg font-semibold">{scoringResult.rawProbability}</span>
                </div>
                <div>
                  <span className="text-muted block">α_u (Nominal)</span>
                  <span className="text-fg font-semibold">
                    {scoringResult.calibration?.alphaIllicit ?? 0.01}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">λ_u(t)</span>
                  <span className="text-tier-2 font-semibold">
                    {scoringResult.invariants?.lambdaU}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Φ_flow</span>
                  <span className="text-accent font-semibold">
                    {scoringResult.invariants?.phiFlow}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Γ(u)</span>
                  <span className="text-fg font-semibold">
                    {scoringResult.conformalSet} ({scoringResult.tierLabel})
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
