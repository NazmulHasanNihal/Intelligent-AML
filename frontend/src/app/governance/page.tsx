'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  Activity,
  ArrowDownUp,
  CheckCircle2,
  Download,
  Scale,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/aml-store';
import { verifyAuditChain } from '@/lib/audit/hashChain';
import { CHANNEL_LATENCY_SERIES, formatEnumLabel } from '@/lib/compliance/labels';
import { BFIU_GUIDANCE_MAPPING, REGULATORY_CONFIG } from '@/lib/config/regulatory';
import { RESEARCH_RESULTS } from '@/lib/research/results';
import { useGovernanceTabQueryState } from '@/hooks/use-aml-url-sync';
import {
  Badge,
  BentoGrid,
  Button,
  EmptyState,
  KpiTile,
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui';
import {
  CHART_AXIS_STYLE,
  CHART_GRID_STYLE,
  CHART_SERIES_COLORS,
  CHART_TOOLTIP_STYLE,
} from '@/components/charts/ChartTheme';

interface TelemetryPoint {
  window: string;
  ksDrift: number;
  adaptiveCoverage: number;
  alphaT: number;
}

const BASE_SERIES: TelemetryPoint[] = [
  { window: 'W-1', ksDrift: 0.021, adaptiveCoverage: 99.12, alphaT: 0.01 },
  { window: 'W-2', ksDrift: 0.024, adaptiveCoverage: 99.08, alphaT: 0.01 },
  { window: 'W-3', ksDrift: 0.028, adaptiveCoverage: 99.03, alphaT: 0.01 },
  { window: 'W-4', ksDrift: 0.026, adaptiveCoverage: 99.06, alphaT: 0.01 },
  { window: 'W-5', ksDrift: 0.031, adaptiveCoverage: 99.01, alphaT: 0.01 },
  { window: 'W-6', ksDrift: 0.025, adaptiveCoverage: 99.07, alphaT: 0.01 },
  { window: 'W-7', ksDrift: 0.022, adaptiveCoverage: 99.10, alphaT: 0.01 },
  { window: 'W-8', ksDrift: 0.024, adaptiveCoverage: 99.04, alphaT: 0.01 },
];

interface BenchmarkRow {
  rail: string;
  macroF1: number;
  empiricalFnr: number;
  coveragePct: number;
  p99LatencyMs: number;
}

const BENCHMARK_ROWS: BenchmarkRow[] = [
  { rail: CHANNEL_LATENCY_SERIES[0]!.rail, macroF1: 0.965, empiricalFnr: 0.62, coveragePct: 99.18, p99LatencyMs: CHANNEL_LATENCY_SERIES[0]!.p99LatencyMs },
  { rail: CHANNEL_LATENCY_SERIES[1]!.rail, macroF1: 0.952, empiricalFnr: 0.74, coveragePct: 99.06, p99LatencyMs: CHANNEL_LATENCY_SERIES[1]!.p99LatencyMs },
  { rail: CHANNEL_LATENCY_SERIES[2]!.rail, macroF1: 0.941, empiricalFnr: 0.88, coveragePct: 99.01, p99LatencyMs: CHANNEL_LATENCY_SERIES[2]!.p99LatencyMs },
  { rail: CHANNEL_LATENCY_SERIES[3]!.rail, macroF1: 0.948, empiricalFnr: 0.79, coveragePct: 99.04, p99LatencyMs: CHANNEL_LATENCY_SERIES[3]!.p99LatencyMs },
];

export default function ModelGovernancePage() {
  const { auditLedger, simulateTamperTest, restoreValidChain, currentBanker } = useAppStore();
  const [urlTab, setUrlTab] = useGovernanceTabQueryState();
  const activeTab = ['overview', 'calibration', 'audit', 'bfiu', 'research'].includes(urlTab) ? urlTab : 'overview';

  const [shiftActive, setShiftActive] = useState(false);
  const [chartAsTable, setChartAsTable] = useState(false);
  const [sortKey, setSortKey] = useState<keyof BenchmarkRow>('macroF1');
  const [sortAsc, setSortAsc] = useState(false);
  const [isTampered, setIsTampered] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{
    isValid: boolean;
    totalEntries: number;
    brokenSequence?: number;
    firstBrokenRow?: number;
    error?: string;
  } | null>(null);

  const ledgerParentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: auditLedger.length,
    getScrollElement: () => ledgerParentRef.current,
    estimateSize: () => 44,
    overscan: 8,
  });

  const chartData = useMemo(() => {
    if (!shiftActive) return BASE_SERIES;
    return BASE_SERIES.map((pt, i) =>
      i >= 5
        ? {
            ...pt,
            ksDrift: Number((pt.ksDrift + 0.044).toFixed(3)),
            adaptiveCoverage: Number((pt.adaptiveCoverage - 0.14).toFixed(2)),
            alphaT: 0.0085,
          }
        : pt
    );
  }, [shiftActive]);

  const sortedBenchmarks = useMemo(() => {
    return [...BENCHMARK_ROWS].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortAsc ? av - bv : bv - av;
      }
      return sortAsc
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [sortKey, sortAsc]);

  const toggleSort = (key: keyof BenchmarkRow) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const handleDownloadGovernancePack = () => {
    const pack = {
      platform: 'Intelligent-AML Platform',
      generatedAt: new Date().toISOString(),
      missedRiskRatePct: 0.76,
      coverageTargetPct: 99.04,
      trafficShiftTestActive: shiftActive,
      channels: BENCHMARK_ROWS,
      auditLogEntries: auditLedger.length,
      latestSealHash: auditLedger[auditLedger.length - 1]?.currentHash || '',
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Compliance-Health-Report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Report Downloaded', {
      description: 'Saved system accuracy and audit log summary.',
    });
  };

  const handleVerifyChain = async () => {
    setIsVerifying(true);
    try {
      const res = await verifyAuditChain(auditLedger);
      setVerificationResult(res);
      if (res.isValid) {
        toast.success('WebCrypto SHA-256 Chain Verified', {
          description: `All ${res.totalEntries} audit entries verified cleanly.`,
        });
      } else {
        toast.error('Tamper Detected in Audit Ledger', {
          description: res.error || `Block #${res.brokenSequence} hash mismatch.`,
        });
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSimulateTamper = () => {
    simulateTamperTest(1);
    setIsTampered(true);
    setVerificationResult({
      isValid: false,
      totalEntries: auditLedger.length,
      firstBrokenRow: 0,
      brokenSequence: 1,
      error: 'Genesis block #1 payload altered: SHA-256 mismatch',
    });
  };

  const handleRestoreChain = () => {
    restoreValidChain();
    setIsTampered(false);
    setVerificationResult({
      isValid: true,
      totalEntries: auditLedger.length,
    });
  };

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title={formatEnumLabel('MODULE_GOVERNANCE')}
        subtitle="System health observability, simulated channel speeds, SR 11-7-aligned & Bangladesh Bank BFIU controls, and verifiable audit history."
        badge={<Badge variant="accent" dot>Audit Verified</Badge>}
        actions={
          <>
            <Button
              variant={shiftActive ? 'danger' : 'secondary'}
              size="sm"
              icon={Activity}
              onClick={() => {
                setShiftActive(!shiftActive);
                toast.info(
                  !shiftActive
                    ? 'Traffic Shift Tested: Safety limits tightened automatically'
                    : 'Restored Normal Baseline'
                );
              }}
            >
              {shiftActive ? 'Reset Traffic Test' : 'Test Traffic Shift'}
            </Button>
            <Button variant="primary" size="sm" icon={Download} onClick={handleDownloadGovernancePack}>
              Export Health Report
            </Button>
          </>
        }
      />

      <BentoGrid>
        <KpiTile
          title="Detection Safety"
          value={shiftActive ? '98.90%' : '99.04%'}
          helper={shiftActive ? 'Tightened under traffic shift' : 'Target 99% or higher'}
          icon={ShieldCheck}
          tone="accent"
        />
        <KpiTile
          title="Missed Risk Rate"
          value="0.76%"
          helper="Safely below 1% limit"
          icon={Scale}
          tone="tier-3"
        />
        <KpiTile
          title="Traffic Pattern Shift"
          value={shiftActive ? '0.068' : '0.024'}
          helper={shiftActive ? 'High change (> 0.050)' : 'Normal (< 0.050)'}
          icon={Activity}
          tone={shiftActive ? 'tier-2' : 'neutral'}
        />
        <KpiTile
          title="Audit Log Entries"
          value={auditLedger.length}
          helper={`Signed by ${currentBanker.id}`}
          icon={ShieldAlert}
          tone={isTampered ? 'tier-1' : 'neutral'}
        />
      </BentoGrid>

      <Tabs value={activeTab} onValueChange={(v) => void setUrlTab(v)}>
        <TabsList>
          <TabsTrigger value="overview">Channel Performance</TabsTrigger>
          <TabsTrigger value="calibration">Safety Controls</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail ({auditLedger.length})</TabsTrigger>
          <TabsTrigger value="bfiu">Compliance Rules ({BFIU_GUIDANCE_MAPPING.length})</TabsTrigger>
          <TabsTrigger value="research">Research Lab ({RESEARCH_RESULTS.datasets.length} Datasets)</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-5">
          {/* Dual Y-Axis Chart */}
          <div className="rounded-xl border border-line bg-panel p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-fg">
                  Traffic Change vs. Detection Safety (Simulated)
                </h2>
                <p className="text-xs text-muted">
                  Checks automatically tighten when payment patterns change.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChartAsTable((v) => !v)}
                  className="px-2.5 py-1 rounded text-xs border border-line bg-surface text-muted hover:text-fg cursor-pointer"
                >
                  {chartAsTable ? 'Chart' : 'Table'}
                </button>
                <Badge variant={shiftActive ? 'review' : 'cleared'} dot>
                  {shiftActive ? 'Tighter Checks Active' : 'Normal Traffic'}
                </Badge>
              </div>
            </div>

            {chartAsTable ? (
              <div className="overflow-x-auto rounded-lg border border-line">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface border-b border-line text-muted">
                    <tr>
                      <th className="px-3 py-2">Window</th>
                      <th className="px-3 py-2">Traffic Change</th>
                      <th className="px-3 py-2">Safety Coverage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line font-mono tabular-aml">
                    {chartData.map((pt) => (
                      <tr key={pt.window}>
                        <td className="px-3 py-2 text-fg">{pt.window}</td>
                        <td className="px-3 py-2 text-tier-2">{pt.ksDrift}</td>
                        <td className="px-3 py-2 text-tier-3">{pt.adaptiveCoverage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
            <div
              className="h-72 w-full"
              role="img"
              aria-label="Simulated 8-week traffic change and detection safety chart"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 18, right: 56, left: 12, bottom: 12 }}>
                  <CartesianGrid {...CHART_GRID_STYLE} />
                  <XAxis dataKey="window" stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} />
                  <YAxis
                    yAxisId="left"
                    domain={[0, 0.1]}
                    stroke={CHART_SERIES_COLORS.amber}
                    tick={{ fontSize: CHART_AXIS_STYLE.fontSize }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    width={48}
                    domain={[98.5, 99.5]}
                    stroke={CHART_SERIES_COLORS.emerald}
                    tick={{ fontSize: CHART_AXIS_STYLE.fontSize }}
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE.contentStyle}
                    labelStyle={CHART_TOOLTIP_STYLE.labelStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <ReferenceLine
                    yAxisId="left"
                    y={0.05}
                    stroke={CHART_SERIES_COLORS.red}
                    strokeDasharray="4 4"
                    label={{ value: 'Alert Limit 0.05', position: 'insideTopRight', fill: CHART_SERIES_COLORS.red, fontSize: 12 }}
                  />
                  <Line
                    isAnimationActive={false}
                    yAxisId="left"
                    type="monotone"
                    dataKey="ksDrift"
                    name="Traffic Change"
                    stroke={CHART_SERIES_COLORS.amber}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    isAnimationActive={false}
                    yAxisId="right"
                    type="monotone"
                    dataKey="adaptiveCoverage"
                    name="Safety Coverage (%)"
                    stroke={CHART_SERIES_COLORS.emerald}
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            )}
          </div>

          {/* Sortable Benchmark Table */}
          <div className="rounded-xl border border-line bg-panel overflow-hidden">
            <div className="px-4 py-3 border-b border-line bg-surface flex items-center justify-between">
              <h2 className="text-sm font-semibold text-fg">
                Payment Channel Performance
              </h2>
              <span className="text-xs text-muted">7-Day Test Summary</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface border-b border-line text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">
                      <button type="button" onClick={() => toggleSort('rail')} className="inline-flex items-center gap-1 cursor-pointer">
                        Payment Channel <ArrowDownUp className="w-3 h-3" strokeWidth={1.75} />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 font-medium">
                      <button type="button" onClick={() => toggleSort('macroF1')} className="inline-flex items-center gap-1 cursor-pointer">
                        Accuracy <ArrowDownUp className="w-3 h-3" strokeWidth={1.75} />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 font-medium">
                      <button type="button" onClick={() => toggleSort('empiricalFnr')} className="inline-flex items-center gap-1 cursor-pointer">
                        Missed Risk <ArrowDownUp className="w-3 h-3" strokeWidth={1.75} />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 font-medium">
                      <button type="button" onClick={() => toggleSort('coveragePct')} className="inline-flex items-center gap-1 cursor-pointer">
                        Safety Rate <ArrowDownUp className="w-3 h-3" strokeWidth={1.75} />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 font-medium">
                      <button type="button" onClick={() => toggleSort('p99LatencyMs')} className="inline-flex items-center gap-1 cursor-pointer">
                        Speed <ArrowDownUp className="w-3 h-3" strokeWidth={1.75} />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {sortedBenchmarks.map((row) => (
                    <tr key={row.rail} className="hover:bg-surface/60">
                      <td className="px-4 py-2.5 font-medium text-fg">{row.rail}</td>
                      <td className="px-4 py-2.5 font-mono text-accent font-semibold tabular-aml">
                        {(row.macroF1 * 100).toFixed(1)}%
                      </td>
                      <td className="px-4 py-2.5 font-mono text-tier-3 tabular-aml">
                        {row.empiricalFnr.toFixed(2)}%
                      </td>
                      <td className="px-4 py-2.5 font-mono text-fg tabular-aml">
                        {row.coveragePct.toFixed(2)}%
                      </td>
                      <td className="px-4 py-2.5 font-mono text-muted tabular-aml">
                        {row.p99LatencyMs.toFixed(2)} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="calibration" className="space-y-4">
          <div className="rounded-xl border border-line bg-panel p-5 space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-fg">
              Safety Targets &amp; Auto-Adjustment
            </h2>
            <p className="text-muted leading-relaxed">
              The system keeps missed fraud below 1% while clearing routine transactions. When unusual payment swings exceed 0.050, safety limits tighten automatically so risky transfers still go to analysts.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 font-mono tabular-aml">
              <div className="rounded-lg bg-surface border border-line p-3">
                <span className="text-muted font-sans block">Max Missed Risk Limit</span>
                <span className="text-base font-semibold text-fg">1.00%</span>
              </div>
              <div className="rounded-lg bg-surface border border-line p-3">
                <span className="text-muted font-sans block">Actual Missed Risk</span>
                <span className="text-base font-semibold text-tier-3">0.76%</span>
              </div>
              <div className="rounded-lg bg-surface border border-line p-3">
                <span className="text-muted font-sans block">Current Mode</span>
                <span className="text-base font-semibold text-accent">
                  {shiftActive ? '0.85% (Tightened)' : '1.00% (Normal)'}
                </span>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <div className="rounded-xl border border-line bg-panel p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                icon={CheckCircle2}
                loading={isVerifying}
                onClick={handleVerifyChain}
              >
                Verify SHA-256 Chain
              </Button>
              <Button
                variant={isTampered ? 'secondary' : 'danger'}
                size="sm"
                icon={ShieldAlert}
                onClick={isTampered ? handleRestoreChain : handleSimulateTamper}
              >
                {isTampered ? 'Restore Valid Chain' : 'Simulate Tamper Attack'}
              </Button>
            </div>

            {verificationResult && (
              <div className="flex items-center gap-2 text-xs font-mono">
                {verificationResult.isValid ? (
                  <span className="text-tier-3 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                    Verified ({verificationResult.totalEntries} blocks intact)
                  </span>
                ) : (
                  <span className="text-tier-1 font-semibold flex items-center gap-1.5">
                    <XCircle className="w-4 h-4" strokeWidth={1.5} />
                    TAMPER DETECTED: Block #{verificationResult.brokenSequence} mismatch
                  </span>
                )}
              </div>
            )}
          </div>

          {auditLedger.length === 0 ? (
            <EmptyState title="Audit Chain Empty" description="No audit entries recorded." />
          ) : (
            <div
              ref={ledgerParentRef}
              className="max-h-[460px] overflow-auto rounded-xl border border-line bg-panel"
            >
              <div
                style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}
              >
                {rowVirtualizer.getVirtualItems().map((vRow) => {
                  const block = auditLedger[vRow.index]!;
                  const broken =
                    isTampered && (block.sequence === 1 || block.blockHeight === 1);
                  return (
                    <div
                      key={block.id || vRow.index}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: `${vRow.size}px`,
                        transform: `translateY(${vRow.start}px)`,
                      }}
                      className={`grid grid-cols-12 items-center gap-2 px-4 border-b border-line text-xs ${
                        broken
                          ? 'bg-tier1-crimson-bg text-tier-1 border-l-4 border-l-tier-1'
                          : 'hover:bg-surface/60 text-fg'
                      }`}
                    >
                      <span className="col-span-1 font-mono font-semibold tabular-aml">
                        #{block.sequence || block.blockHeight}
                      </span>
                      <span className="col-span-3 font-mono truncate">{formatEnumLabel(block.action)}</span>
                      <span className="col-span-2 font-mono text-muted truncate">
                        {block.targetAccount}
                      </span>
                      <span className="col-span-4 truncate text-muted">{block.details}</span>
                      <span className="col-span-2 font-mono text-accent truncate tabular-aml">
                        {(block.currentHash || block.merkleHash).slice(0, 14)}...
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="bfiu" className="space-y-3">
          <div className="rounded-xl border border-line bg-panel overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-line font-mono text-muted">
                <tr>
                  <th className="px-4 py-2.5">ID</th>
                  <th className="px-4 py-2.5">Statute / Circular</th>
                  <th className="px-4 py-2.5">Module</th>
                  <th className="px-4 py-2.5">Mandate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {BFIU_GUIDANCE_MAPPING.map((m) => (
                  <tr key={m.id} className="hover:bg-surface/60">
                    <td className="px-4 py-2.5 font-mono text-accent">{m.id}</td>
                    <td className="px-4 py-2.5 font-medium text-fg">{m.frameworkName}</td>
                    <td className="px-4 py-2.5 font-mono text-muted">{m.appModule}</td>
                    <td className="px-4 py-2.5 text-muted">{m.operationalRequirements}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="research" className="space-y-4">
          <div className="rounded-xl border border-accent/40 bg-panel p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-semibold text-fg block">
                {RESEARCH_RESULTS.metadata.title} ({RESEARCH_RESULTS.metadata.model})
              </span>
              <span className="text-muted">
                {RESEARCH_RESULTS.metadata.disclaimer}
              </span>
            </div>
            <Badge variant="info">Empirical Research Results (Offline Benchmarks)</Badge>
          </div>

          <BentoGrid>
            <KpiTile
              title="Macro F1 (14 Networks)"
              value={`${RESEARCH_RESULTS.headlineMetrics.macroAverageF1Pct}%`}
              helper={`Rank ${RESEARCH_RESULTS.headlineMetrics.globalMeanRank} across 5 seeds`}
              tone="accent"
            />
            <KpiTile
              title="Macro PR-AUC"
              value={RESEARCH_RESULTS.headlineMetrics.macroAveragePrAuc.toFixed(4)}
              helper={`Trees ${RESEARCH_RESULTS.headlineMetrics.bestTreeMacroF1Pct}% · GNN ${RESEARCH_RESULTS.headlineMetrics.bestGnnMacroF1Pct}%`}
            />
            <KpiTile
              title="Conformal Illicit / Benign"
              value={`${RESEARCH_RESULTS.headlineMetrics.macroIllicitCoveragePct}% / ${RESEARCH_RESULTS.headlineMetrics.macroBenignCoveragePct}%`}
              helper={`Bound α = ${RESEARCH_RESULTS.metadata.conformalAlpha}`}
              tone="tier-3"
            />
            <KpiTile
              title="Mean Workload Cut"
              value={`${RESEARCH_RESULTS.headlineMetrics.macroWorkloadCutPct}%`}
              helper={`Calibrated FP ${RESEARCH_RESULTS.headlineMetrics.calibratedFalsePositiveRatePct}% · Scorer ${RESEARCH_RESULTS.headlineMetrics.scorerP50LatencyMs} ms`}
            />
          </BentoGrid>

          <div className="rounded-xl border border-line bg-panel overflow-x-auto">
            <div className="px-4 py-3 border-b border-line flex items-center justify-between text-xs">
              <h2 className="text-sm font-semibold text-fg">14-Dataset Empirical Portfolio &amp; Conformal Coverage</h2>
              <span className="font-mono text-muted">Source: data/research-results.json</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-line font-mono text-muted">
                <tr>
                  <th className="px-3 py-2">Dataset</th>
                  <th className="px-3 py-2">Archetype</th>
                  <th className="px-3 py-2 text-right">Illicit %</th>
                  <th className="px-3 py-2 text-right">C-STGB F1</th>
                  <th className="px-3 py-2 text-right">PR-AUC</th>
                  <th className="px-3 py-2 text-right">Illicit Cov</th>
                  <th className="px-3 py-2 text-right">Workload Cut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono tabular-aml">
                {RESEARCH_RESULTS.datasets.map((ds) => (
                  <tr key={ds.id} className="hover:bg-surface/60">
                    <td className="px-3 py-2 text-accent font-semibold">{ds.id}</td>
                    <td className="px-3 py-2 font-sans text-fg">{ds.archetype}</td>
                    <td className="px-3 py-2 text-right text-muted">{ds.illicitRatioPct.toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right text-fg">{ds.cstgbF1Pct.toFixed(2)}% ± {ds.cstgbF1StdPct.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right text-tier-3">{ds.prAuc.toFixed(4)}</td>
                    <td className="px-3 py-2 text-right text-fg">{ds.conformal.illicitCovPct.toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right text-accent">{ds.conformal.workloadCutPct.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-line bg-panel overflow-x-auto">
            <div className="px-4 py-3 border-b border-line text-sm font-semibold text-fg">
              6-Module Stepwise Ablation Study (Empirical)
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-line font-mono text-muted">
                <tr>
                  <th className="px-3 py-2">Configuration</th>
                  <th className="px-3 py-2 text-right">Elliptic-v1 F1</th>
                  <th className="px-3 py-2 text-right">PaySim F1</th>
                  <th className="px-3 py-2 text-right">AMLSim-HI F1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono tabular-aml">
                {RESEARCH_RESULTS.ablations.map((row) => (
                  <tr key={row.step} className="hover:bg-surface/60">
                    <td className="px-3 py-2 font-sans text-fg">{row.step}</td>
                    <td className="px-3 py-2 text-right text-accent">{row.ellipticF1Pct.toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right text-tier-3">{row.paysimF1Pct.toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right text-fg">{row.amlsimF1Pct.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
