'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Layers } from 'lucide-react';
import { RiskPill, type RiskTier } from '@/components/ui';

interface Scenario {
  id: 'tbml' | 'structuring' | 'payroll';
  tabLabel: string;
  tier: RiskTier;
  title: string;
  subtitle: string;
  setNotation: string;
  calibratedScore: number;
  latencyUs: number;
  statutoryAction: string;
  invariants: { name: string; value: string; weight: number }[];
}

const SCENARIOS: Scenario[] = [
  {
    id: 'tbml',
    tabLabel: 'Overpriced Trade',
    tier: 'tier-1',
    title: 'International Trade Bill ($48,500)',
    subtitle: 'Padma Loom & Agro -> Coral Dunes FZE (Dubai)',
    setNotation: 'Urgent Hold',
    calibratedScore: 0.984,
    latencyUs: 68,
    statutoryAction: 'Freeze Transfer & Draft SAR Report',
    invariants: [
      { name: 'Declared Price Overcharge', value: '+333.3%', weight: 96 },
      { name: 'Pass-Through Money Flow', value: '99.8%', weight: 90 },
      { name: 'Rapid Transfer Burst', value: '4.8 / hr', weight: 82 },
      { name: 'Corridor Risk', value: 'Dubai Free Zone', weight: 74 },
    ],
  },
  {
    id: 'structuring',
    tabLabel: 'Split Cash Deposits',
    tier: 'tier-2',
    title: 'Multi-Branch Cash Deposits (৳9,54,000)',
    subtitle: 'Surma River Logistics -> 3 Counters under 45 mins',
    setNotation: 'Officer Review',
    calibratedScore: 0.642,
    latencyUs: 138,
    statutoryAction: 'Send to Analyst + Request Invoice',
    invariants: [
      { name: 'Near Cash Reporting Limit', value: '95.4% of ৳1M', weight: 88 },
      { name: 'Deposit Speed', value: '3.9 / hr', weight: 72 },
      { name: 'Immediate Cash Outflow', value: '88.4%', weight: 60 },
      { name: 'One-Way Transfer Pattern', value: 'High', weight: 52 },
    ],
  },
  {
    id: 'payroll',
    tabLabel: 'Staff Payroll',
    tier: 'tier-3',
    title: 'Monthly Staff Payroll (Bank Batch)',
    subtitle: 'Bengal Knitwear -> 412 Verified Employees',
    setNotation: 'Auto-Cleared',
    calibratedScore: 0.021,
    latencyUs: 24,
    statutoryAction: 'Cleared Automatically (Safe)',
    invariants: [
      { name: 'Monthly Schedule Match', value: 'Consistent', weight: 14 },
      { name: 'Verified Business Account', value: 'Full KYC', weight: 8 },
      { name: 'Pass-Through Ratio', value: '4.1%', weight: 5 },
      { name: 'Transfer Speed', value: '0.1 / hr', weight: 3 },
    ],
  },
];

export const ConformalLivePreviewWidget: React.FC = () => {
  const [activeId, setActiveId] = useState<Scenario['id']>('tbml');
  const scenario = SCENARIOS.find((s) => s.id === activeId) ?? SCENARIOS[0]!;

  const barColor =
    scenario.tier === 'tier-1'
      ? 'bg-tier-1'
      : scenario.tier === 'tier-2'
        ? 'bg-tier-2'
        : 'bg-tier-3';

  const scoreColor =
    scenario.tier === 'tier-1'
      ? 'text-tier-1'
      : scenario.tier === 'tier-2'
        ? 'text-tier-2'
        : 'text-tier-3';

  return (
    <div className="relative rounded-2xl bg-panel border border-line shadow-xl overflow-hidden text-fg">
      <div className="h-px w-full bg-gradient-to-r from-transparent via-accent/60 to-transparent" />

      <div className="px-4 py-3 bg-surface border-b border-line flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-fg">Live Risk Check Preview</span>
        <div
          role="tablist"
          aria-label="Live risk preview scenarios"
          className="flex flex-wrap items-center gap-1"
        >
          {SCENARIOS.map((sc) => {
            const active = sc.id === activeId;
            return (
              <button
                key={sc.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveId(sc.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-panel text-accent font-semibold border border-accent/40'
                    : 'text-muted hover:text-fg'
                }`}
              >
                {sc.tabLabel}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={scenario.id}
          initial={{ opacity: 0.94 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0.94 }}
          transition={{ duration: 0.1 }}
          className="p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-fg">{scenario.title}</div>
              <div className="text-xs text-muted mt-0.5">{scenario.subtitle}</div>
            </div>
            <RiskPill tier={scenario.tier} />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg bg-surface border border-line p-3">
              <span className="text-xs text-muted block">Risk Score</span>
              <span className={`text-xl font-mono font-semibold tabular-aml ${scoreColor}`}>
                {Math.round(scenario.calibratedScore * 100)}%
              </span>
            </div>
            <div className="rounded-lg bg-surface border border-line p-3">
              <span className="text-xs text-muted block">Decision</span>
              <span className="text-sm font-semibold text-fg">{scenario.setNotation}</span>
            </div>
            <div className="rounded-lg bg-surface border border-line p-3">
              <span className="text-xs text-muted block">Check Speed</span>
              <span className="text-sm font-mono font-semibold text-accent-2 tabular-aml">
                {scenario.latencyUs} µs
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted">
              <Layers className="w-3.5 h-3.5 text-accent" strokeWidth={1.75} />
              <span>Why This Was Flagged</span>
            </div>
            {scenario.invariants.map((inv) => (
              <div key={inv.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-fg">{inv.name}</span>
                  <span className="font-mono font-semibold text-fg tabular-aml">{inv.value}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${barColor}`}
                    style={{ width: `${inv.weight}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-line flex items-center justify-between gap-2 text-xs">
            <span className="text-muted">Next Step</span>
            <span className="text-fg font-semibold text-right">{scenario.statutoryAction}</span>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
