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
    tabLabel: 'TBML LC Over-Invoicing',
    tier: 'tier-1',
    title: 'SWIFT MT700 Documentary Credit ($48,500)',
    subtitle: 'Meghna Industrial -> Gulf Star FZE (JAFZA)',
    setNotation: 'Γ(u) = { 1 }',
    calibratedScore: 0.984,
    latencyUs: 68,
    statutoryAction: 'Immediate Hold & BFIU STR-1 Docket',
    invariants: [
      { name: 'ASYCUDA Unit Divergence', value: '+333.7%', weight: 96 },
      { name: 'Flow Conservation (Φ)', value: '0.998', weight: 90 },
      { name: 'Hawkes Arrival Burst (λ)', value: '4.82 / hr', weight: 82 },
      { name: 'Corridor Dispersion', value: 'JAFZA Hub', weight: 74 },
    ],
  },
  {
    id: 'structuring',
    tabLabel: '৳954k Cash Structuring',
    tier: 'tier-2',
    title: 'Multi-Branch MFS Cash Split (৳954,000)',
    subtitle: 'Delta River Logistics -> 3 Cash Counters (< 45m)',
    setNotation: 'Γ(u) = { 0, 1 }',
    calibratedScore: 0.642,
    latencyUs: 138,
    statutoryAction: 'Prioritized Analyst Triage + RFI Ready',
    invariants: [
      { name: 'BDT CTR Proximity', value: '95.4% of ৳1M', weight: 88 },
      { name: 'Branch Burst Velocity', value: '3.90 / hr', weight: 72 },
      { name: 'Mass Balance Ratio', value: '0.884', weight: 60 },
      { name: 'Degree Asymmetry (ψ)', value: '0.710', weight: 52 },
    ],
  },
  {
    id: 'payroll',
    tabLabel: 'Corporate Payroll',
    tier: 'tier-3',
    title: 'Verified Monthly Payroll (BEFTN)',
    subtitle: 'Bengal Knitwear -> 412 Verified Staff Accounts',
    setNotation: 'Γ(u) = { 0 }',
    calibratedScore: 0.021,
    latencyUs: 24,
    statutoryAction: 'Auto-Cleared (FNR 0.76% <= α = 0.01)',
    invariants: [
      { name: 'Cadence Regularity', value: '0.990 Monthly', weight: 14 },
      { name: 'Authorized AD License', value: 'KYC L3', weight: 8 },
      { name: 'Passthrough Ratio (Φ)', value: '0.041', weight: 5 },
      { name: 'Burst Intensity (λ)', value: '0.12 / hr', weight: 3 },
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
      {/* Subtle 1px Top Accent Highlight */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-accent/60 to-transparent" />

      <div className="px-4 py-3 bg-surface border-b border-line flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono font-semibold text-fg">
          Live Conformal Triage Preview
        </span>
        <div
          role="tablist"
          aria-label="Conformal prediction preview scenarios"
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
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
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

      <AnimatePresence mode="wait">
        <motion.div
          key={scenario.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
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
              <span className="text-xs font-mono text-muted block">P(Illicit)</span>
              <span className={`text-xl font-mono font-semibold tabular-aml ${scoreColor}`}>
                {scenario.calibratedScore.toFixed(3)}
              </span>
            </div>
            <div className="rounded-lg bg-surface border border-line p-3">
              <span className="text-xs font-mono text-muted block">Conformal Set</span>
              <span className="text-sm font-mono font-semibold text-fg tabular-aml">
                {scenario.setNotation}
              </span>
            </div>
            <div className="rounded-lg bg-surface border border-line p-3">
              <span className="text-xs font-mono text-muted block">FastPath</span>
              <span className="text-sm font-mono font-semibold text-accent-2 tabular-aml">
                {scenario.latencyUs} µs
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-muted">
              <Layers className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
              <span>Top 4 Physical Invariants</span>
            </div>
            {scenario.invariants.map((inv) => (
              <div key={inv.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-fg">{inv.name}</span>
                  <span className="font-semibold text-fg tabular-aml">{inv.value}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${inv.weight}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-line flex items-center justify-between text-xs font-mono">
            <span className="text-muted">Action</span>
            <span className="text-fg font-semibold">{scenario.statutoryAction}</span>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
