'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Lock, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui';

const TOUR_STORAGE_KEY = 'aml_first_run_tour_v35_dismissed';

const TOUR_STEPS = [
  {
    title: '1. Conformal 3-Tier Risk Control',
    body: 'Tier 1 holds high-confidence alerts, Tier 2 routes calibrated uncertain items to analysts, and Tier 3 clears routine transfers with bounded FNR <= alpha = 0.01.',
    icon: ShieldCheck,
  },
  {
    title: '2. Audited 60s PII & 4-Eyes Sign-Off',
    body: 'Customer identifiers stay masked by default. Unmasking or executing high-consequence actions appends a WebCrypto SHA-256 block to the WORM audit ledger.',
    icon: Eye,
  },
  {
    title: '3. URL Deep-Links & Hybrid BFF Bridge',
    body: 'Shareable nuqs query URLs preserve triage filters and active cases. All /api/v1/* endpoints proxy to FastAPI when configured or run deterministically locally.',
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

  if (!visible) return null;

  const current = TOUR_STEPS[step] ?? TOUR_STEPS[0]!;
  const Icon = current.icon;

  return (
    <aside
      aria-label="First-run workstation orientation"
      className="mx-4 mt-4 rounded-xl border border-accent/35 bg-panel px-4 py-3 text-xs shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4 text-accent" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-fg">{current.title}</span>
              <span className="font-mono text-xs text-muted tabular-aml">
                Step {step + 1} / {TOUR_STEPS.length}
              </span>
            </div>
            <p className="text-muted mt-0.5 leading-relaxed">{current.body}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {step < TOUR_STEPS.length - 1 ? (
            <Button variant="secondary" size="sm" onClick={() => setStep((s) => s + 1)}>
              Next Tip
            </Button>
          ) : (
            <Button variant="primary" size="sm" icon={CheckCircle2} onClick={dismiss}>
              Got It
            </Button>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss orientation tour"
            className="p-1.5 rounded-md text-muted hover:text-fg hover:bg-surface cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </aside>
  );
}
