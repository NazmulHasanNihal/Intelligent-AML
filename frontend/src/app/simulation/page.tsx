'use client';

import React, { useEffect, useState } from 'react';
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
    lastReconciliation,
    configureProfile,
    updateConfig,
    startSimulation,
    pauseSimulation,
    stopSimulation,
    resetDigitalTwin,
    stepSimulationBatch,
    injectScenario,
  } = useTwinStore();

  const { currentBanker, injectAlert, logAuditAction } = useAppStore();
  const isReadOnlyAuditor =
    currentBanker.role === 'AUDITOR' || currentBanker.role === 'MODEL_AUDITOR';

  const [selectedTypology, setSelectedTypology] = useState<AmlTypologyId>('STRUCTURING');
  const [lastScenarioLog, setLastScenarioLog] = useState<string | null>(null);

  const pushFlaggedTwinAlerts = (txs: ReturnType<typeof stepSimulationBatch>) => {
    const flagged = txs.filter((t) => t.decisionTier === 1 || t.decisionTier === 2).slice(0, 3);
    for (const f of flagged) {
      injectAlert({
        id: `ALT-${f.id.slice(-6)}`,
        timestamp: f.timestamp.replace('T', ' ').slice(0, 19) + ' UTC',
        account: f.sourceAccountId,
        entityName:
          customers.find((c) => c.id === f.customerId)?.name || 'Synthetic Twin Account',
        amount: f.convertedAmountUsd,
        amountBdt: f.convertedAmountBdt,
        rail: f.rail,
        bic: 'BDMKBDDH',
        counterparty: f.destinationAccountId,
        counterpartyName: f.destinationAccountId,
        counterpartyBic: f.counterpartyBankBic,
        counterpartyCountry: f.destinationCountry === 'ARE' ? 'United Arab Emirates' : f.destinationCountry,
        tier: f.decisionTier === 1 ? 'Tier 1 Hold' : 'Tier 2 Review',
        tierCode: f.decisionTier,
        riskScore: f.riskScore,
        status: f.decisionTier === 1 ? 'QUARANTINED' : 'PENDING_TRIAGE',
        assignee: 'Amina Rahman, CFE',
        typology: f.typology || 'Digital Twin Rule Trigger',
        typologyBadge: f.typology || 'Rule Trigger',
        decisionSet: f.decisionTier === 1 ? 'Urgent Hold' : 'Officer Review',
        slaMinutesLeft: f.decisionTier === 1 ? 45 : 160,
        whyFlagged: f.explanationSummary,
        flowConservationRatio: 0.96,
        velocityBurstScore: f.decisionTier === 1 ? 4.3 : 2.5,
      });
    }
  };

  useEffect(() => {
    if (!isSimulationRunning) return;
    // Real-time top-tier bank clearing burst cadence
    const ms = Math.max(60, Math.round(420 / config.speedMultiplier));
    const timer = setInterval(() => {
      const batch = stepSimulationBatch();
      pushFlaggedTwinAlerts(batch);
    }, ms);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSimulationRunning, config.speedMultiplier]);

  const handleStep = () => {
    const batch = stepSimulationBatch();
    pushFlaggedTwinAlerts(batch);
    toast.success(`Processed ${batch.length} balanced digital twin transactions`);
  };

  const handleInjectScenario = () => {
    if (isReadOnlyAuditor) {
      toast.error('Read-only auditor role cannot inject scenarios.');
      return;
    }
    const result = injectScenario(selectedTypology);
    pushFlaggedTwinAlerts(result.transactions);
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
          helper={`Tick #${simTickCounter} · ${Math.round((config.batchSize * 1000) / Math.max(60, Math.round(420 / config.speedMultiplier))).toLocaleString()} tx/s`}
        />
        <KpiTile
          title="Settled Entries"
          value={metrics.settledEvents.toLocaleString()}
          tone="tier-3"
          helper={`Avg ${metrics.avgLatencyMs.toFixed(2)} ms/tx`}
        />
        <KpiTile title="Pending / On Hold" value={metrics.pendingEvents.toLocaleString()} tone="tier-2" />
        <KpiTile title="Reversed / Failed" value={`${metrics.reversedEvents} / ${metrics.failedEvents}`} tone="tier-1" />
        <KpiTile title="Customers / Accounts" value={`${customers.length} / ${accounts.length}`} helper={`${branches.length} branches`} />
        <KpiTile
          title="Ledger Accounting"
          value={lastReconciliation?.isBalanced ? 'Balanced' : 'Unbalanced'}
          tone={lastReconciliation?.isBalanced ? 'tier-3' : 'tier-1'}
          helper={`${lastReconciliation?.totalJournalsChecked ?? 0} journals`}
        />
      </div>

      {/* Profiles & Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 rounded-xl border border-line bg-panel p-4 space-y-4 text-xs">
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
            <Slider
              label="Suspicious Prevalence"
              value={config.suspiciousRatioPct}
              onChange={(v) => updateConfig({ suspiciousRatioPct: v })}
              min={0}
              max={40}
              unit="%"
            />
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
            <div className="flex items-center gap-2 font-mono">
              <span className="text-muted">Seed:</span>
              <span className="px-2 py-1 rounded border border-line bg-surface text-fg">{config.seed}</span>
            </div>
          </div>
        </div>

        {/* 25-Typology Scenario Injector */}
        <div className="lg:col-span-5 rounded-xl border border-line bg-panel p-4 space-y-3 text-xs">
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
              className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-fg"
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
            <Link href="/transactions">
              <Button variant="secondary" size="sm" icon={Activity}>
                Inspect Transactions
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
