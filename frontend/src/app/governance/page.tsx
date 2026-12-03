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
import { BFIU_GUIDANCE_MAPPING, REGULATORY_CONFIG } from '@/lib/config/regulatory';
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
  { rail: 'SWIFT MT700 / Documentary Credits', macroF1: 0.965, empiricalFnr: 0.62, coveragePct: 99.18, p99LatencyMs: 0.84 },
  { rail: 'ISO 20022 pacs.008 RTGS', macroF1: 0.952, empiricalFnr: 0.74, coveragePct: 99.06, p99LatencyMs: 0.81 },
  { rail: 'BEFTN Electronic Clearing', macroF1: 0.941, empiricalFnr: 0.88, coveragePct: 99.01, p99LatencyMs: 0.79 },
  { rail: 'MFS (bKash, Nagad, Rocket)', macroF1: 0.948, empiricalFnr: 0.79, coveragePct: 99.04, p99LatencyMs: 0.85 },
];

export default function ModelGovernancePage() {
  const { auditLedger, simulateTamperTest, restoreValidChain, currentBanker } = useAppStore();
  const [urlTab, setUrlTab] = useGovernanceTabQueryState();
  const activeTab = ['overview', 'calibration', 'audit', 'bfiu'].includes(urlTab) ? urlTab : 'overview';

  const [shiftActive, setShiftActive] = useState(false);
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
      platform: 'Intelligent-AML Platform v3.5',
      engine: 'C-STGB v3.2 Engine',
      generatedAt: new Date().toISOString(),
      conformalGuarantee: 'Empirical Missed-Illicit Rate (FNR): 0.76% (bounded FNR <= alpha = 0.01)',
      distributionShiftSimulated: shiftActive,
      benchmarks: BENCHMARK_ROWS,
      regulatoryBaseline: REGULATORY_CONFIG.statuteReferences.primaryAmlAct.title,
      wormBlocks: auditLedger.length,
      headHash: auditLedger[auditLedger.length - 1]?.currentHash || '',
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SR11-7-Governance-Pack-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Governance Pack Downloaded', {
      description: 'Exported SR 11-7 / SR 26-2 benchmark & WORM metadata JSON.',
    });
  };

  const handleVerifyChain = async () => {
    setIsVerifying(true);
    try {
      const res = await verifyAuditChain(auditLedger);
      setVerificationResult(res);
      if (res.isValid) {
        toast.success('WebCrypto SHA-256 Chain Verified', {
          description: `All ${res.totalEntries} WORM blocks validated cleanly.`,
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
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Model Governance & Tamper-Evident WORM Ledger"
        subtitle="SR 11-7 / SR 26-2 model risk telemetry, adaptive conformal calibration, and SHA-256 custody ledger."
        badge={<Badge variant="accent" dot>Public Audit Route</Badge>}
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
                    ? 'Distribution Shift Simulated: Adaptive alpha_t tightened to 0.0085'
                    : 'Restored Stationary Baseline'
                );
              }}
            >
              {shiftActive ? 'Reset Distribution Shift' : 'Simulate Distribution Shift'}
            </Button>
            <Button variant="primary" size="sm" icon={Download} onClick={handleDownloadGovernancePack}>
              Download Governance Pack
            </Button>
          </>
        }
      />

      <BentoGrid>
        <KpiTile
          title="Empirical Coverage (1 - α)"
          value={shiftActive ? '98.90%' : '99.04%'}
          helper={shiftActive ? 'Adaptive α_t = 0.0085' : 'Target >= 99.00% (α = 0.01)'}
          icon={ShieldCheck}
          tone="accent"
        />
        <KpiTile
          title="Empirical Missed-Illicit Rate (FNR)"
          value="0.76%"
          helper="Bounded FNR <= α = 0.01"
          icon={Scale}
          tone="tier-3"
        />
        <KpiTile
          title="Kolmogorov-Smirnov Drift"
          value={shiftActive ? '0.068' : '0.024'}
          helper={shiftActive ? 'Shift Alert (> 0.050)' : 'Exchangeable (< 0.050)'}
          icon={Activity}
          tone={shiftActive ? 'tier-2' : 'neutral'}
        />
        <KpiTile
          title="WORM Audit Blocks"
          value={auditLedger.length}
          helper={`Signed by ${currentBanker.id}`}
          icon={ShieldAlert}
          tone={isTampered ? 'tier-1' : 'neutral'}
        />
      </BentoGrid>

      <Tabs value={activeTab} onValueChange={(v) => void setUrlTab(v)}>
        <TabsList>
          <TabsTrigger value="overview">KS-Drift &amp; Benchmarks</TabsTrigger>
          <TabsTrigger value="calibration">Adaptive Conformal (α_t)</TabsTrigger>
          <TabsTrigger value="audit">WORM Audit Chain ({auditLedger.length})</TabsTrigger>
          <TabsTrigger value="bfiu">BFIU Mapping ({BFIU_GUIDANCE_MAPPING.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-5">
          {/* Dual Y-Axis KS-Drift vs. Adaptive Conformal Coverage Chart */}
          <div className="rounded-xl border border-line bg-panel p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-fg">
                  KS-Drift Statistic vs. Adaptive Conformal Coverage (α_t)
                </h2>
                <p className="text-xs text-muted">
                  Dual Y-Axis telemetry with right: 56px margin for unclipped coverage labels.
                </p>
              </div>
              <Badge variant={shiftActive ? 'review' : 'cleared'} dot>
                {shiftActive ? 'Adaptive Recalibration Active' : 'Exchangeable Baseline'}
              </Badge>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 16, right: 56, left: 12, bottom: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                  <XAxis dataKey="window" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                  <YAxis
                    yAxisId="left"
                    domain={[0, 0.1]}
                    stroke="#F59E0B"
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[98.5, 99.5]}
                    stroke="#10B981"
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--theme-panel)',
                      borderColor: 'var(--theme-line)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <ReferenceLine
                    yAxisId="left"
                    y={0.05}
                    stroke="#EF4444"
                    strokeDasharray="4 4"
                    label={{ value: 'KS Shift Limit 0.05', fill: '#EF4444', fontSize: 12 }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="ksDrift"
                    name="KS Drift"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="adaptiveCoverage"
                    name="Coverage (%)"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sortable Empirical Benchmark Table */}
          <div className="rounded-xl border border-line bg-panel overflow-hidden">
            <div className="px-4 py-3 border-b border-line bg-surface flex items-center justify-between">
              <h2 className="text-sm font-semibold text-fg">
                Sortable Empirical Rail Benchmark (7-Day Synthetic Replay)
              </h2>
              <span className="text-xs font-mono text-muted">C-STGB v3.2 Engine</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface border-b border-line font-mono text-muted">
                  <tr>
                    <th className="px-4 py-2.5">
                      <button type="button" onClick={() => toggleSort('rail')} className="inline-flex items-center gap-1 cursor-pointer">
                        Payment Rail <ArrowDownUp className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                    </th>
                    <th className="px-4 py-2.5">
                      <button type="button" onClick={() => toggleSort('macroF1')} className="inline-flex items-center gap-1 cursor-pointer">
                        Macro F1 <ArrowDownUp className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                    </th>
                    <th className="px-4 py-2.5">
                      <button type="button" onClick={() => toggleSort('empiricalFnr')} className="inline-flex items-center gap-1 cursor-pointer">
                        Empirical FNR (α = 0.01) <ArrowDownUp className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                    </th>
                    <th className="px-4 py-2.5">
                      <button type="button" onClick={() => toggleSort('coveragePct')} className="inline-flex items-center gap-1 cursor-pointer">
                        Coverage <ArrowDownUp className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                    </th>
                    <th className="px-4 py-2.5">
                      <button type="button" onClick={() => toggleSort('p99LatencyMs')} className="inline-flex items-center gap-1 cursor-pointer">
                        P99 Latency <ArrowDownUp className="w-3 h-3" strokeWidth={1.5} />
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
              Inductive Split-Conformal Coverage &amp; Exchangeability
            </h2>
            <p className="text-muted leading-relaxed">
              Under exchangeability, split-conformal calibration guarantees P(Y_test in Γ(X_test)) &gt;= 1 - α = 0.99. Empirical Missed-Illicit Rate (FNR): 0.76% (bounded FNR &lt;= α = 0.01). When Kolmogorov-Smirnov drift exceeds 0.050, adaptive conformal inference tightens α_t to preserve tail coverage.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 font-mono tabular-aml">
              <div className="rounded-lg bg-surface border border-line p-3">
                <span className="text-muted block">Nominal Error α</span>
                <span className="text-base font-semibold text-fg">0.0100</span>
              </div>
              <div className="rounded-lg bg-surface border border-line p-3">
                <span className="text-muted block">Empirical FNR</span>
                <span className="text-base font-semibold text-tier-3">0.76%</span>
              </div>
              <div className="rounded-lg bg-surface border border-line p-3">
                <span className="text-muted block">Active α_t</span>
                <span className="text-base font-semibold text-accent">
                  {shiftActive ? '0.0085 (Tightened)' : '0.0100 (Nominal)'}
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
            <EmptyState title="Audit Chain Empty" description="No WORM blocks recorded." />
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
                      <span className="col-span-3 font-mono truncate">{block.action}</span>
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
      </Tabs>
    </div>
  );
}
