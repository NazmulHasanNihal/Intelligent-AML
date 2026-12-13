'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Copy, Download, FlaskConical, Play } from 'lucide-react';
import { toast } from 'sonner';
import { useTwinStore } from '@/store/twin-store';
import { ALL_25_TYPOLOGIES } from '@/lib/twin/typologyEngine';
import type { AmlTypologyId } from '@/lib/twin/types';
import { formatEnumLabel } from '@/lib/compliance/labels';
import { sanitizeCsvCell } from '@/lib/utils';
import { Badge, Button, KpiTile, PageHeader, Skeleton, Slider } from '@/components/ui';
import {
  CHART_AXIS_STYLE,
  CHART_GRID_STYLE,
  CHART_SERIES_COLORS,
  CHART_TOOLTIP_STYLE,
} from '@/components/charts/ChartTheme';

function StressLabContent() {
  const searchParams = useSearchParams();
  const { lastStressResult, savedStressRuns, executeStressExperiment } = useTwinStore();

  const initialSeed = Number(searchParams.get('seed')) || 20261206;
  const [totalTx, setTotalTx] = useState(1000);
  const [prevalencePct, setPrevalencePct] = useState(0.5);
  const [thresholdPct, setThresholdPct] = useState(60);
  const [seed, setSeed] = useState(initialSeed);
  const [selectedTypologies, setSelectedTypologies] = useState<AmlTypologyId[]>([
    'STRUCTURING',
    'SMURFING',
    'LAYERING',
    'CIRCULAR_TRANSFERS',
    'MONEY_MULES',
  ]);

  useEffect(() => {
    const paramSeed = Number(searchParams.get('seed'));
    if (Number.isFinite(paramSeed) && paramSeed > 0) {
      setSeed(paramSeed);
    }
  }, [searchParams]);

  const toggleTypology = (id: AmlTypologyId) => {
    setSelectedTypologies((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const handleRun = () => {
    const res = executeStressExperiment({
      seed,
      totalTransactions: totalTx,
      suspiciousPrevalencePct: prevalencePct,
      decisionThreshold: thresholdPct / 100,
      selectedTypologies,
    });
    toast.success(
      `Evaluated ${res.totalEvaluated} synthetic transactions (${prevalencePct}% prevalence) in ${(res.avgLatencyMs * res.totalEvaluated).toFixed(1)} ms`
    );
  };

  const handleCopySeedLink = () => {
    const url = `${window.location.origin}/stress-lab?seed=${seed}`;
    void navigator.clipboard.writeText(url);
    toast.success('Copied seed permalink', { description: url });
  };

  const handleExportJson = () => {
    if (!lastStressResult) return;
    const blob = new Blob([JSON.stringify(lastStressResult, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aml-stress-experiment-seed-${seed}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (!lastStressResult) return;
    const header = ['Threshold', 'Precision', 'Recall', 'F1', 'AlertRatePct'].join(',');
    const rows = lastStressResult.thresholdSweep.map((r) =>
      [
        sanitizeCsvCell(r.threshold.toFixed(2)),
        sanitizeCsvCell((r.precision * 100).toFixed(2)),
        sanitizeCsvCell((r.recall * 100).toFixed(2)),
        sanitizeCsvCell((r.f1 * 100).toFixed(2)),
        sanitizeCsvCell(r.alertRatePct.toFixed(2)),
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aml-stress-threshold-sweep-seed-${seed}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="AML Stress Testing Lab"
        subtitle="Calibrate thresholds under extreme class imbalance (default 0.5% prevalence) with 95% bootstrap confidence intervals and PR baseline."
        badge={<Badge variant="accent" dot>Reproducible Evaluation Sandbox</Badge>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" icon={Play} onClick={handleRun}>
              Run Experiment
            </Button>
            <Button variant="secondary" size="sm" icon={Copy} onClick={handleCopySeedLink}>
              Copy ?seed= Link
            </Button>
            {lastStressResult && (
              <>
                <Button variant="outline" size="sm" icon={Download} onClick={handleExportCsv}>
                  Export CSV
                </Button>
                <Button variant="outline" size="sm" icon={Download} onClick={handleExportJson}>
                  Export JSON
                </Button>
              </>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
        <div className="lg:col-span-5 rounded-xl border border-line bg-panel p-4 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm text-fg">
            <FlaskConical className="w-4 h-4 text-accent" />
            <span>Experiment Controls (Seed #{seed})</span>
          </div>

          <Slider label="Dataset Size (Transactions)" value={totalTx} onChange={setTotalTx} min={200} max={2500} step={100} unit=" tx" />
          <div className="space-y-1.5">
            <Slider label="Suspicious Prevalence (Imbalance)" value={prevalencePct} onChange={setPrevalencePct} min={0.1} max={20} step={0.1} unit="%" />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted">Presets:</span>
              {[0.1, 0.5, 1, 5, 10].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPrevalencePct(preset)}
                  className={`px-2 py-0.5 rounded border font-mono text-xs cursor-pointer ${
                    prevalencePct === preset
                      ? 'bg-accent text-accent-fg border-accent font-semibold'
                      : 'bg-surface text-muted border-line hover:text-fg'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>
          <Slider label="Alert Threshold (τ)" value={thresholdPct} onChange={setThresholdPct} min={25} max={90} unit="%" />

          <div className="space-y-1.5 pt-2 border-t border-line">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-fg">Typologies Included ({selectedTypologies.length}/25)</span>
              <button
                type="button"
                onClick={() => setSeed((s) => s + 1)}
                className="text-accent hover:underline cursor-pointer"
              >
                Next Seed
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-[220px] overflow-y-auto">
              {ALL_25_TYPOLOGIES.map((t) => {
                const active = selectedTypologies.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTypology(t.id)}
                    className={`px-2 py-1 rounded border text-xs cursor-pointer transition-colors ${
                      active
                        ? 'bg-accent/15 border-accent text-accent font-medium'
                        : 'bg-surface border-line text-muted hover:text-fg'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          {lastStressResult ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-aml">
                <KpiTile
                  title="PR-AUC (Imbalance)"
                  value={lastStressResult.prAuc.toFixed(3)}
                  tone="accent"
                  helper={`95% CI [${lastStressResult.confidenceIntervals.prAucCi95[0].toFixed(2)}, ${lastStressResult.confidenceIntervals.prAucCi95[1].toFixed(2)}]`}
                />
                <KpiTile
                  title="Precision"
                  value={`${(lastStressResult.precision * 100).toFixed(1)}%`}
                  helper={`CI [${(lastStressResult.confidenceIntervals.precisionCi95[0] * 100).toFixed(0)}%, ${(lastStressResult.confidenceIntervals.precisionCi95[1] * 100).toFixed(0)}%]`}
                />
                <KpiTile
                  title="Recall"
                  value={`${(lastStressResult.recall * 100).toFixed(1)}%`}
                  tone="tier-3"
                  helper={`CI [${(lastStressResult.confidenceIntervals.recallCi95[0] * 100).toFixed(0)}%, ${(lastStressResult.confidenceIntervals.recallCi95[1] * 100).toFixed(0)}%]`}
                />
                <KpiTile
                  title="F1 Score · Baseline"
                  value={`${(lastStressResult.f1 * 100).toFixed(1)}%`}
                  helper={`PR Base ${(lastStressResult.prevalenceBaseline * 100).toFixed(2)}% (${lastStressResult.positivesCount}/${lastStressResult.totalEvaluated})`}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border border-line bg-panel p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-fg">Precision-Recall Curve</h2>
                    <span className="text-xs font-mono text-muted">
                      Baseline = {(lastStressResult.prevalenceBaseline * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="h-44 w-full" role="img" aria-label="Precision-Recall curve with prevalence baseline">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={lastStressResult.prCurve.map((pt) => ({
                          recallPct: Number((pt.recall * 100).toFixed(1)),
                          precisionPct: Number((pt.precision * 100).toFixed(1)),
                        }))}
                        margin={{ top: 8, right: 10, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid {...CHART_GRID_STYLE} />
                        <XAxis dataKey="recallPct" stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} unit="%" />
                        <YAxis domain={[0, 100]} stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} unit="%" />
                        <Tooltip contentStyle={CHART_TOOLTIP_STYLE.contentStyle} labelStyle={CHART_TOOLTIP_STYLE.labelStyle} />
                        <ReferenceLine
                          y={Number((lastStressResult.prevalenceBaseline * 100).toFixed(2))}
                          stroke={CHART_SERIES_COLORS.amber}
                          strokeDasharray="4 4"
                          label={{ value: 'Random Baseline', position: 'insideBottomRight', fill: CHART_SERIES_COLORS.amber, fontSize: 12 }}
                        />
                        <Line
                          isAnimationActive={false}
                          type="monotone"
                          dataKey="precisionPct"
                          name="Precision (%)"
                          stroke={CHART_SERIES_COLORS.emerald}
                          strokeWidth={2}
                          dot={{ r: 2.5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-line bg-panel p-4 space-y-2">
                  <h2 className="text-sm font-semibold text-fg">Threshold Sweep (τ vs F1 &amp; Alert Rate)</h2>
                  <div className="h-44 w-full" role="img" aria-label="Threshold sweep performance curve">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={lastStressResult.thresholdSweep.map((t) => ({
                          threshold: `${Math.round(t.threshold * 100)}%`,
                          f1Pct: Number((t.f1 * 100).toFixed(1)),
                          alertRatePct: t.alertRatePct,
                        }))}
                        margin={{ top: 8, right: 10, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid {...CHART_GRID_STYLE} />
                        <XAxis dataKey="threshold" stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} />
                        <YAxis domain={[0, 100]} stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} />
                        <Tooltip contentStyle={CHART_TOOLTIP_STYLE.contentStyle} labelStyle={CHART_TOOLTIP_STYLE.labelStyle} />
                        <Line isAnimationActive={false} type="monotone" dataKey="f1Pct" name="F1 Score (%)" stroke={CHART_SERIES_COLORS.emerald} strokeWidth={2} dot={false} />
                        <Line isAnimationActive={false} type="monotone" dataKey="alertRatePct" name="Queue Rate (%)" stroke={CHART_SERIES_COLORS.red} strokeWidth={1.75} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-panel p-4 space-y-3">
                <h2 className="text-sm font-semibold text-fg">Detection Recall by Typology</h2>
                <div className="h-40 w-full" role="img" aria-label="Typology recall bar chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={lastStressResult.byTypology.map((b) => ({
                        name: formatEnumLabel(b.typology).slice(0, 16),
                        recallPct: b.recallPct,
                      }))}
                      margin={{ top: 6, right: 12, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid {...CHART_GRID_STYLE} />
                      <XAxis dataKey="name" stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} />
                      <YAxis domain={[0, 100]} stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE.contentStyle} labelStyle={CHART_TOOLTIP_STYLE.labelStyle} />
                      <Bar isAnimationActive={false} dataKey="recallPct" name="Recall (%)" fill={CHART_SERIES_COLORS.emerald} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {savedStressRuns.length > 0 && (
                <div className="rounded-xl border border-line bg-panel p-4 space-y-2">
                  <h2 className="text-sm font-semibold text-fg">Saved Experiment Runs ({savedStressRuns.length})</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono tabular-aml">
                      <thead className="border-b border-line text-muted">
                        <tr>
                          <th className="py-1.5 pr-3">Configuration</th>
                          <th className="py-1.5 pr-3 text-right">PR-AUC</th>
                          <th className="py-1.5 pr-3 text-right">F1 (%)</th>
                          <th className="py-1.5 text-right">Alerts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {savedStressRuns.map((run) => (
                          <tr key={run.id}>
                            <td className="py-1.5 pr-3 text-fg">{run.label}</td>
                            <td className="py-1.5 pr-3 text-right text-accent">{run.result.prAuc.toFixed(3)}</td>
                            <td className="py-1.5 pr-3 text-right text-tier-3">{(run.result.f1 * 100).toFixed(1)}%</td>
                            <td className="py-1.5 text-right text-muted">{run.result.alertVolume}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-line bg-panel p-8 text-center space-y-2">
              <div className="text-sm font-semibold text-fg">Ready to Benchmark Under Realistic Base Rates</div>
              <p className="text-muted">
                Default prevalence starts at 0.5% (with presets 0.1%, 0.5%, 1%, 5%, 10%). Click &ldquo;Run Experiment&rdquo; to compute PR-AUC, bootstrap 95% confidence intervals, and threshold curves.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AmlStressTestingLabPage() {
  return (
    <Suspense fallback={<div className="p-4 max-w-[1440px] mx-auto space-y-3"><Skeleton className="h-14 w-full" /><Skeleton className="h-96 w-full" /></div>}>
      <StressLabContent />
    </Suspense>
  );
}
