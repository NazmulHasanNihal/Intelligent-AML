'use client';

import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FlaskConical, Play } from 'lucide-react';
import { toast } from 'sonner';
import { useTwinStore } from '@/store/twin-store';
import { ALL_25_TYPOLOGIES } from '@/lib/twin/typologyEngine';
import type { AmlTypologyId } from '@/lib/twin/types';
import { Badge, Button, KpiTile, PageHeader, Slider } from '@/components/ui';
import {
  CHART_AXIS_STYLE,
  CHART_GRID_STYLE,
  CHART_SERIES_COLORS,
  CHART_TOOLTIP_STYLE,
} from '@/components/charts/ChartTheme';

export default function AmlStressTestingLabPage() {
  const { lastStressResult, executeStressExperiment } = useTwinStore();

  const [totalTx, setTotalTx] = useState(500);
  const [prevalencePct, setPrevalencePct] = useState(10);
  const [thresholdPct, setThresholdPct] = useState(60);
  const [seed, setSeed] = useState(20261206);
  const [selectedTypologies, setSelectedTypologies] = useState<AmlTypologyId[]>([
    'STRUCTURING',
    'SMURFING',
    'LAYERING',
    'CIRCULAR_TRANSFERS',
    'MONEY_MULES',
  ]);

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
    toast.success(`Evaluated ${res.totalEvaluated} synthetic transactions in ${(res.avgLatencyMs * res.totalEvaluated).toFixed(1)} ms`);
  };

  const handleExport = () => {
    if (!lastStressResult) return;
    const blob = new Blob([JSON.stringify(lastStressResult, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aml-stress-experiment-seed-${seed}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="AML Stress Testing Lab"
        subtitle="Calibrate detection thresholds against class-imbalanced synthetic datasets and inspect Precision, Recall, F1, PR-AUC, and ROC-AUC."
        badge={<Badge variant="accent" dot>Reproducible Evaluation Sandbox</Badge>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" icon={Play} onClick={handleRun}>
              Run Stress Experiment
            </Button>
            {lastStressResult && (
              <Button variant="outline" size="sm" icon={Download} onClick={handleExport}>
                Export JSON
              </Button>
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

          <Slider label="Dataset Size (Transactions)" value={totalTx} onChange={setTotalTx} min={100} max={2000} unit=" tx" />
          <Slider label="Suspicious Prevalence (Imbalance)" value={prevalencePct} onChange={setPrevalencePct} min={2} max={35} unit="%" />
          <Slider label="Alert Threshold" value={thresholdPct} onChange={setThresholdPct} min={25} max={90} unit="%" />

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
            <div className="flex flex-wrap gap-1.5 max-h-[210px] overflow-y-auto">
              {ALL_25_TYPOLOGIES.map((t) => {
                const active = selectedTypologies.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTypology(t.id)}
                    className={`px-2 py-1 rounded border text-xs cursor-pointer transition-colors ${
                      active
                        ? 'bg-surface border-accent text-fg font-medium'
                        : 'bg-panel border-line text-muted hover:text-fg'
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
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-aml">
                <KpiTile title="Precision" value={`${(lastStressResult.precision * 100).toFixed(1)}%`} helper={`TP ${lastStressResult.tp} / FP ${lastStressResult.fp}`} />
                <KpiTile title="Recall" value={`${(lastStressResult.recall * 100).toFixed(1)}%`} tone="tier-3" helper={`FN ${lastStressResult.fn}`} />
                <KpiTile title="F1 Score" value={`${(lastStressResult.f1 * 100).toFixed(1)}%`} />
                <KpiTile title="PR-AUC" value={lastStressResult.prAuc.toFixed(3)} tone="accent" />
                <KpiTile title="ROC-AUC" value={lastStressResult.rocAuc.toFixed(3)} />
                <KpiTile title="False Positive Rate" value={`${(lastStressResult.falsePositiveRate * 100).toFixed(2)}%`} helper={`${lastStressResult.avgLatencyMs.toFixed(3)} ms / tx`} />
              </div>

              <div className="rounded-xl border border-line bg-panel p-4 space-y-3">
                <h2 className="text-sm font-semibold text-fg">Detection Breakdown by Typology</h2>
                <div className="h-44 w-full" role="img" aria-label="Typology recall chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={lastStressResult.byTypology.map((b) => ({
                        name: b.typology.slice(0, 14),
                        recallPct: b.recallPct,
                      }))}
                      margin={{ top: 6, right: 12, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid {...CHART_GRID_STYLE} />
                      <XAxis dataKey="name" stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} />
                      <YAxis domain={[0, 100]} stroke={CHART_AXIS_STYLE.stroke} tick={{ fontSize: CHART_AXIS_STYLE.fontSize }} />
                      <Tooltip
                        contentStyle={CHART_TOOLTIP_STYLE.contentStyle}
                        labelStyle={CHART_TOOLTIP_STYLE.labelStyle}
                      />
                      <Bar
                        isAnimationActive={false}
                        dataKey="recallPct"
                        name="Recall (%)"
                        fill={CHART_SERIES_COLORS.emerald}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 pt-2 border-t border-line">
                  {lastStressResult.byTypology.map((row) => (
                    <div key={row.typology} className="space-y-1">
                      <div className="flex items-center justify-between font-mono">
                        <span className="text-fg">{row.typology}</span>
                        <span className="text-muted">
                          {row.caught}/{row.total} caught ({row.recallPct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-surface overflow-hidden">
                        <div
                          className="h-full bg-accent rounded-full"
                          style={{ width: `${Math.max(4, row.recallPct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-line bg-panel p-8 text-center space-y-2">
              <div className="text-sm font-semibold text-fg">Ready to Benchmark Detection Quality</div>
              <p className="text-muted">
                Click &ldquo;Run Stress Experiment&rdquo; to evaluate imbalanced synthetic datasets across selected typologies.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
