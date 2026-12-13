'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Download,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  StepForward,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTwinStore } from '@/store/twin-store';
import { useAppStore } from '@/store/aml-store';
import { SIMULATION_PROFILES } from '@/lib/twin/worldBuilder';
import { ALL_25_TYPOLOGIES } from '@/lib/twin/typologyEngine';
import { buildUnifiedTelemetrySnapshot } from '@/lib/telemetry/unifiedMetrics';
import { formatNativeMoney } from '@/lib/i18n/money';
import type { AmlTypologyId, SimulationProfileId } from '@/lib/twin/types';
import { Badge, Button, KpiTile, PageHeader, SegmentedControl, Slider } from '@/components/ui';

export default function SimulationControlCenterPage() {
  const {
    config,
    isSimulationRunning,
    simTickCounter,
    metrics,
    accounts,
    customers,
    branches,
    journals,
    lastReconciliation,
    mfsSingleTxLimitBdt,
    lastScenarioId,
    setMfsSingleTxLimitBdt,
    configureProfile,
    updateConfig,
    startSimulation,
    pauseSimulation,
    stopSimulation,
    resetDigitalTwin,
    stepSimulationBatch,
    injectScenario,
  } = useTwinStore();

  const { alerts, currentBanker, language, logAuditAction } = useAppStore();

  const snapshot = useMemo(
    () =>
      buildUnifiedTelemetrySnapshot({
        profileId: config.profile,
        speedMultiplier: config.speedMultiplier,
        accounts,
        customers,
        journalsCount: journals.length,
        alerts,
      }),
    [config.profile, config.speedMultiplier, accounts, customers, journals.length, alerts]
  );
  const isReadOnlyAuditor =
    currentBanker.role === 'AUDITOR' || currentBanker.role === 'MODEL_AUDITOR';

  const [selectedTypology, setSelectedTypology] = useState<AmlTypologyId>('STRUCTURING');
  const [lastScenarioLog, setLastScenarioLog] = useState<string | null>(null);

  useEffect(() => {
    if (!isSimulationRunning) return;
    // Real-time top-tier bank clearing burst cadence (alerts sync inside twin-store)
    const ms = Math.max(60, Math.round(420 / config.speedMultiplier));
    const timer = setInterval(() => {
      stepSimulationBatch();
    }, ms);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSimulationRunning, config.speedMultiplier]);

  const handleStep = () => {
    const batch = stepSimulationBatch();
    toast.success(`Processed ${batch.length} balanced digital twin transactions`);
  };

  const handleInjectScenario = () => {
    if (isReadOnlyAuditor) {
      toast.error('Read-only auditor role cannot inject scenarios.');
      return;
    }
    const result = injectScenario(selectedTypology);
    const catalog = ALL_25_TYPOLOGIES.find((t) => t.id === selectedTypology);
    const msg = `${result.scenarioId} (${catalog?.label}) injected ${result.transactions.length} traceable transfers -> Method: ${catalog?.expectedMethod}`;
    setLastScenarioLog(msg);
    void logAuditAction('TWIN_SCENARIO_INJECTED', msg, result.transactions[0]?.sourceAccountId || 'TWIN');
    toast.success(`Injected scenario ${result.scenarioId}`);
  };

  const handleExportDataset = () => {
    const txs = useTwinStore.getState().transactions;
    const blob = new Blob([JSON.stringify({ config, metrics, transactions: txs }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `intelligent-aml-twin-${config.profile.toLowerCase()}-seed-${config.seed}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Banking Simulation Control Center"
        subtitle="Configure synthetic bank profiles, stream velocity, and all 25 reproducible AML typologies."
        badge={
          <Badge variant={isSimulationRunning ? 'cleared' : 'review'} dot>
            {isSimulationRunning ? `SIMULATION RUNNING (${config.speedMultiplier}x)` : 'SIMULATION MODE · READY'}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {!isSimulationRunning ? (
              <Button variant="primary" size="sm" icon={Play} onClick={startSimulation}>
                Start Stream
              </Button>
            ) : (
              <Button variant="secondary" size="sm" icon={Pause} onClick={pauseSimulation}>
                Pause
              </Button>
            )}
            <Button variant="outline" size="sm" icon={Square} onClick={stopSimulation}>
              Stop
            </Button>
            <Button variant="outline" size="sm" icon={StepForward} onClick={handleStep}>
              Step Batch
            </Button>
            <Button variant="outline" size="sm" icon={RotateCcw} onClick={() => resetDigitalTwin()}>
              Reset
            </Button>
            <Button variant="outline" size="sm" icon={Download} onClick={handleExportDataset}>
              Export Dataset
            </Button>
          </div>
        }
      />

      {/* Observability Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 tabular-aml">
        <KpiTile
          title="Generated Events"
          value={metrics.generatedEvents.toLocaleString()}
          helper={`Tick #${simTickCounter} · ${snapshot.throughputTps.toLocaleString()} tx/s`}
        />
        <KpiTile
          title="Settled Entries"
          value={metrics.settledEvents.toLocaleString()}
          tone="tier-3"
          helper={`Avg ${snapshot.meanLatencyMs.toFixed(2)} ms · Peak ${snapshot.peakLatencyMs.toFixed(2)} ms`}
        />
        <KpiTile
          title="Active Open Alerts"
          value={snapshot.openAlertsCount.toLocaleString()}
          tone="tier-2"
          helper={`${snapshot.tier1HoldsCount} Holds · ${snapshot.tier2ReviewsCount} Review`}
        />
        <KpiTile title="Reversed / Failed" value={`${metrics.reversedEvents} / ${metrics.failedEvents}`} tone="tier-1" />
        <KpiTile
          title="Customers / Accounts"
          value={`${customers.length} / ${accounts.length}`}
          helper={`${snapshot.customerAccounts} Cust + ${snapshot.glControlAccounts} GL`}
        />
        <KpiTile
          title="Ledger Accounting"
          value={lastReconciliation?.isBalanced ? 'Balanced' : 'Unbalanced'}
          tone={lastReconciliation?.isBalanced ? 'tier-3' : 'tier-1'}
          helper={`${lastReconciliation?.totalJournalsChecked ?? 0} journals`}
        />
      </div>

      {/* Profiles & Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-w-0">
        <div className="lg:col-span-7 min-w-0 rounded-xl border border-line bg-panel p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-fg">Institution Scale Profiles</h2>
              <p className="text-muted">Select target institutional operating profile or customize seed parameters.</p>
            </div>
            <SegmentedControl
              ariaLabel="Simulation speed"
              value={String(config.speedMultiplier) as '1' | '2' | '5' | '10'}
              onChange={(v) => updateConfig({ speedMultiplier: Number(v) as 1 | 2 | 5 | 10 })}
              options={[
                { value: '1', label: '1x' },
                { value: '2', label: '2x' },
                { value: '5', label: '5x' },
                { value: '10', label: '10x' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(Object.keys(SIMULATION_PROFILES) as SimulationProfileId[]).map((pid) => {
              const p = SIMULATION_PROFILES[pid];
              const active = config.profile === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  data-card-row="true"
                  onClick={() => configureProfile(pid)}
                  className={`text-left rounded-lg border p-3 cursor-pointer transition-colors ${
                    active ? 'border-accent bg-surface' : 'border-line bg-panel hover:border-line-strong'
                  }`}
                >
                  <div className="font-semibold text-fg">{p.label}</div>
                  <div className="text-muted mt-0.5">{p.targetScaleLabel}</div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <Slider
              label="Batch Size / Tick"
              value={config.batchSize}
              onChange={(v) => updateConfig({ batchSize: v })}
              min={5}
              max={100}
              unit=" tx"
            />
            <Slider
              label="Cross-Border Share"
              value={config.internationalRatioPct}
              onChange={(v) => updateConfig({ internationalRatioPct: v })}
              min={0}
              max={80}
              unit="%"
            />
            <div className="space-y-1.5">
              <Slider
                label="Suspicious Prevalence"
                value={config.suspiciousRatioPct}
                onChange={(v) => updateConfig({ suspiciousRatioPct: v })}
                min={0.1}
                max={20}
                step={0.1}
                unit="%"
              />
              <div className="flex flex-wrap gap-1">
                {[0.1, 0.5, 1, 5, 10].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateConfig({ suspiciousRatioPct: preset })}
                    className={`px-2 py-0.5 rounded text-xs font-mono border cursor-pointer ${
                      config.suspiciousRatioPct === preset
                        ? 'bg-accent text-accent-fg border-accent font-semibold'
                        : 'bg-surface text-muted border-line hover:text-fg'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted">MFS Single-Tx Ceiling:</span>
              {[100000, 300000, 500000].map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => setMfsSingleTxLimitBdt(cap)}
                  className={`px-2 py-0.5 rounded text-xs font-mono border cursor-pointer ${
                    mfsSingleTxLimitBdt === cap
                      ? 'bg-accent/15 text-accent border-accent font-semibold'
                      : 'bg-surface text-muted border-line hover:text-fg'
                  }`}
                >
                  {formatNativeMoney(cap, 'BDT', language)}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 font-mono">
              <span className="text-muted">Seed:</span>
              <span className="px-2 py-1 rounded border border-line bg-surface text-fg">{config.seed}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
            <div className="flex items-center gap-2">
              <span className="text-muted">Dataset Mix:</span>
              <SegmentedControl
                ariaLabel="Dataset mixture mode"
                value={config.mode}
                onChange={(m) => updateConfig({ mode: m })}
                options={[
                  { value: 'MIXED', label: 'Mixed' },
                  { value: 'NORMAL_ONLY', label: 'Normal Only' },
                  { value: 'SUSPICIOUS_ONLY', label: 'Suspicious Only' },
                ]}
              />
            </div>
            <span className="text-xs text-muted font-mono">
              Default 0.5% base-rate (extreme imbalance)
            </span>
          </div>
        </div>

        {/* 25-Typology Scenario Injector */}
        <div className="lg:col-span-5 min-w-0 rounded-xl border border-line bg-panel p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-fg">25-Typology Scenario Engine</h2>
              <p className="text-muted">Inject reproducible financial crime patterns with ground-truth labels.</p>
            </div>
            <Sparkles className="w-4 h-4 text-accent" strokeWidth={1.75} />
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-fg">Select AML Typology ({ALL_25_TYPOLOGIES.length} available)</span>
            <select
              aria-label="Select AML typology scenario"
              value={selectedTypology}
              onChange={(e) => setSelectedTypology(e.target.value as AmlTypologyId)}
              className="h-10 w-full max-w-full min-w-0 rounded-lg border border-line bg-surface px-2.5 text-base text-fg"
            >
              {ALL_25_TYPOLOGIES.map((t, i) => (
                <option key={t.id} value={t.id}>
                  {i + 1}. {t.label} ({t.severity})
                </option>
              ))}
            </select>
          </label>

          {(() => {
            const activeMeta = ALL_25_TYPOLOGIES.find((t) => t.id === selectedTypology);
            if (!activeMeta) return null;
            return (
              <div className="rounded-lg border border-line bg-surface p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-fg">{activeMeta.label}</span>
                  <Badge variant={activeMeta.severity === 'CRITICAL' ? 'critical' : 'review'}>
                    {activeMeta.severity}
                  </Badge>
                </div>
                <p className="text-muted">{activeMeta.description}</p>
                <div className="font-mono text-accent">
                  Detection Method: {activeMeta.expectedMethod}
                </div>
              </div>
            );
          })()}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="danger"
              size="sm"
              icon={ShieldAlert}
              disabled={isReadOnlyAuditor}
              onClick={handleInjectScenario}
            >
              Inject Scenario into Ledger
            </Button>
            <Link href={lastScenarioId ? `/transactions?scenario=${encodeURIComponent(lastScenarioId)}` : '/transactions'}>
              <Button variant="secondary" size="sm" icon={Activity}>
                Inspect Transactions
              </Button>
            </Link>
            <Link href="/triage">
              <Button variant="outline" size="sm">
                Alert Queue ({snapshot.openAlertsCount})
              </Button>
            </Link>
          </div>

          {lastScenarioLog && (
            <div className="rounded-lg border border-tier-3/40 bg-tier3-emerald-bg px-3 py-2 text-tier-3">
              {lastScenarioLog}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
