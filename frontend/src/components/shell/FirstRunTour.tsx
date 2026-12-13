'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, CheckCircle2, Compass, Eye, GitBranch, Lock, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { BrandLogo } from '@/components/brand/BrandLogo';

const TOUR_STORAGE_KEY = 'aml_first_run_tour_v35_dismissed';

const TOUR_STEPS = [
  {
    title: '1. Conformal Alert Sorting',
    body: 'Tier 1 holds risky flows automatically; Tier 2 routes borderline cases with risk bounds; Tier 3 clears safe traffic.',
    href: '/app?scenario=tbml',
    cta: 'Overview',
    icon: ShieldCheck,
  },
  {
    title: '2. Burst & Subgraph Triage',
    body: 'Open any alert drawer to inspect burst timelines, 3-hop paths, and Tier 2 ambiguity explanations.',
    href: '/triage?scenario=tier1',
    cta: 'Open Alert Queue',
    icon: Eye,
  },
  {
    title: '3. Money Flow Topology',
    body: 'Trace multi-hop transfers, circular wash loops, and entity clusters in real time.',
    href: '/graph?node=BDM-0104-48291092&scenario=loop',
    cta: 'Open Flow Map',
    icon: GitBranch,
  },
  {
    title: '4. Typology Injection & Double-Entry Ledger',
    body: 'Inject any of 25 typologies and inspect balanced BDT/FX double-entry journals or replay history.',
    href: '/simulation?scenario=structuring',
    cta: 'Open Simulation',
    icon: Activity,
  },
  {
    title: '5. Governance, Roles & Research Benchmarks',
    body: 'Verify Maker-Checker dual sign-off, SHA-256 tamper audit trail, and 14-dataset empirical results.',
    href: '/governance?tab=research',
    cta: 'Open Research Lab',
    icon: Lock,
  },
];

export function FirstRunTour() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const dismissed = window.localStorage.getItem(TOUR_STORAGE_KEY);
    if (!dismissed) {
      setVisible(true);
    }
  }, []);

  const dismiss = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
    }
    setVisible(false);
  };

  const restartTour = () => {
    setStep(0);
    setVisible(true);
  };

  if (!visible) {
    return (
      <div className="mx-3 sm:mx-4 mt-2 flex justify-end">
        <Button variant="ghost" size="sm" icon={Compass} onClick={restartTour}>
          Start tour
        </Button>
      </div>
    );
  }

  const current = TOUR_STEPS[step] ?? TOUR_STEPS[0]!;
  const Icon = current.icon;

  return (
    <aside
      aria-label="5-step guided workspace tour"
      className="mx-3 sm:mx-4 mt-2 rounded-lg border border-accent/30 bg-panel px-3 py-2 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <BrandLogo variant="symbol" size={20} animated={false} className="hidden sm:inline-flex" />
          <Icon className="w-4 h-4 text-accent shrink-0" strokeWidth={1.75} />
          <p className="text-fg min-w-0">
            <span className="font-semibold">{current.title}:</span>{' '}
            <span className="text-muted">{current.body}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
          <Link href={current.href}>
            <Button variant="outline" size="sm">
              {current.cta}
            </Button>
          </Link>
          {step < TOUR_STEPS.length - 1 ? (
            <Button variant="secondary" size="sm" onClick={() => setStep((s) => s + 1)}>
              Next ({step + 1}/{TOUR_STEPS.length})
            </Button>
          ) : (
            <Button variant="primary" size="sm" icon={CheckCircle2} onClick={dismiss}>
              Finish Tour
            </Button>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss guided tour"
            className="p-1.5 rounded-md text-muted hover:text-fg hover:bg-surface cursor-pointer"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </aside>
  );
}
