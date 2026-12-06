'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Lock, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { BrandLogo } from '@/components/brand/BrandLogo';

const TOUR_STORAGE_KEY = 'aml_first_run_tour_v35_dismissed';

const TOUR_STEPS = [
  {
    title: 'Three-Level Alert Sorting',
    body: 'High-risk transfers hold automatically; uncertain ones go to analysts; safe transfers clear instantly.',
    icon: ShieldCheck,
  },
  {
    title: 'Protected Customer Privacy',
    body: 'Account IDs stay masked by default. Showing IDs or approving a freeze records an audit entry.',
    icon: Eye,
  },
  {
    title: 'Instant Search',
    body: 'Press Ctrl+K or / anywhere to jump between pages, alerts, or customer accounts.',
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
      aria-label="Workspace quick tips"
      className="mx-3 sm:mx-4 mt-2 rounded-lg border border-accent/30 bg-panel px-3 py-1.5 text-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo variant="symbol" size={20} animated={false} className="hidden sm:inline-flex" />
          <Icon className="w-4 h-4 text-accent shrink-0" strokeWidth={1.75} />
          <p className="truncate text-fg">
            <span className="font-semibold">{current.title}:</span>{' '}
            <span className="text-muted">{current.body}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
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
            aria-label="Dismiss quick tips"
            className="p-1.5 rounded-md text-muted hover:text-fg hover:bg-surface cursor-pointer"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </aside>
  );
}
