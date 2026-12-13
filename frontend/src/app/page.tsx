'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  GitBranch,
  Globe,
  Lock,
  Menu,
  Moon,
  Scale,
  ShieldAlert,
  Sliders,
  Sun,
} from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { ConformalLivePreviewWidget } from '@/components/landing/ConformalLivePreviewWidget';
import { InstitutionalInquiryModal } from '@/components/landing/InstitutionalInquiryModal';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Badge, BentoGrid, BentoTile, Button, GlassPanel, MobileSheet } from '@/components/ui';
import { RESEARCH_RESULTS } from '@/lib/research/results';

const BENTO_MODULES = [
  {
    title: 'Alert Queue',
    href: '/triage',
    icon: ShieldAlert,
    metric: 'Live Seeded Queue',
    desc: 'Sort, filter, and escalate flagged payments fast.',
  },
  {
    title: 'Money Flow Map',
    href: '/graph',
    icon: GitBranch,
    metric: '2D Live Forensics',
    desc: 'Watch live curved fund flows, round-trip loops, and under-review accounts.',
  },
  {
    title: 'SAR Reports',
    href: '/sar',
    icon: FileCheck2,
    metric: 'XML Ready',
    desc: 'Guided report writing with plain-language checks and dual sign-off.',
  },
  {
    title: 'Rule Simulator',
    href: '/rules',
    icon: Sliders,
    metric: 'Safe Test Mode',
    desc: 'Test alert limits before applying changes to live traffic.',
  },
  {
    title: 'System Health',
    href: '/governance',
    icon: Scale,
    metric: `${RESEARCH_RESULTS.headlineMetrics.empiricalBoundCoveragePct}% Target Bound`,
    desc: 'Track detection accuracy, missed-risk limits, and rule compliance.',
  },
  {
    title: 'Audit Trail',
    href: '/governance?tab=audit',
    icon: Lock,
    metric: 'Locked History',
    desc: 'Tamper-checked record of every officer sign-off and case action.',
  },
];

const PIPELINE_STEPS = [
  { step: '01', title: 'Payment Feeds', detail: 'Bank wires, trade bills, and mobile money' },
  { step: '02', title: 'Pattern Checks', detail: 'Cash speed, price checks, and linked flows' },
  { step: '03', title: 'Smart Sorting', detail: 'Separates Hold, Officer Review, and Auto-Clear' },
  { step: '04', title: 'Dual Approval & Filing', detail: 'Two-person sign-off and regulator reports' },
];

const FAQS = [
  {
    q: 'How safe is auto-clearing routine payments?',
    a: 'Fewer than 1 in 100 risky transactions slip through auto-clear, with strict safety limits monitored daily.',
  },
  {
    q: 'Can banks run this inside a private network?',
    a: 'Yes. Everything runs locally on your bank servers with zero external internet calls or cloud tracking.',
  },
  {
    q: 'How does the system block tipping-off in customer emails?',
    a: 'An automatic check blocks sensitive words like SAR or money laundering before any customer message can be sent.',
  },
  {
    q: 'Are the numbers in this demo real customers?',
    a: 'No. Every account and transaction shown here is sample test data with zero real personal details.',
  },
];

export default function EnterpriseLandingPage() {
  const { theme, setTheme } = useTheme();
  const { language, toggleLanguage } = useAppStore();

  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryType, setInquiryType] = useState<'EVALUATION' | 'BANK_POC' | 'SOVEREIGN'>('BANK_POC');
  const [cookieChoice, setCookieChoice] = useState<string | null>('pending');

  useEffect(() => {
    setMounted(true);
    const saved = window.localStorage.getItem('aml_cookie_consent');
    setCookieChoice(saved);
  }, []);

  const handleCookieSelect = (choice: 'accepted' | 'essential') => {
    window.localStorage.setItem('aml_cookie_consent', choice);
    document.cookie = `aml_cookie_consent=${choice}; path=/; max-age=31536000; SameSite=Lax`;
    setCookieChoice(choice);
  };

  const openInquiry = (type: 'EVALUATION' | 'BANK_POC' | 'SOVEREIGN') => {
    setInquiryType(type);
    setInquiryOpen(true);
  };

  return (
    <div className="min-h-screen-safe bg-canvas text-fg flex flex-col">
      {/* Subtle Eased OKLab Hero Wash (Public Route Only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-eased-hero -z-10"
      />

      {/* Sticky Glass Navigation */}
      <header className="sticky top-0 z-40 h-14 border-b border-line bg-glass backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-full flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <Link href="/" className="flex items-center shrink-0 min-w-0" aria-label="Intelligent-AML Home">
            <BrandLogo variant="compact" size={22} showDescriptor={false} className="sm:hidden" />
            <BrandLogo variant="primary" animated showDescriptor={false} className="hidden sm:inline-flex" />
          </Link>

          <nav className="hidden lg:flex items-center gap-5 text-xs font-medium text-muted">
            <a href="#pipeline" className="inline-flex items-center min-h-[28px] px-1 hover:text-fg transition-colors">
              How It Works
            </a>
            <a href="#bento" className="inline-flex items-center min-h-[28px] px-1 hover:text-fg transition-colors">
              Workspace
            </a>
            <a href="#pricing" className="inline-flex items-center min-h-[28px] px-1 hover:text-fg transition-colors">
              Deployment
            </a>
            <Link href="/governance" className="inline-flex items-center min-h-[28px] px-1 text-fg hover:text-accent transition-colors">
              System Health
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              aria-label="Toggle theme"
              className="p-2 rounded-lg bg-panel border border-line text-muted hover:text-fg cursor-pointer"
            >
              {mounted && theme === 'light' ? (
                <Moon className="w-3.5 h-3.5" strokeWidth={1.5} />
              ) : (
                <Sun className="w-3.5 h-3.5 text-tier-2" strokeWidth={1.5} />
              )}
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 rounded-lg bg-panel border border-line text-xs font-mono text-fg flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-accent-2" strokeWidth={1.5} aria-hidden="true" />
              <span>{language === 'en' ? 'EN' : 'বাং'}</span>
              <span className="sr-only">Toggle language</span>
            </button>

            <Link
              href="/app"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-accent-fg hover:opacity-90 transition-opacity"
            >
              <span>Open live demo</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open mobile menu"
              className="lg:hidden min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg bg-panel border border-line text-fg cursor-pointer"
            >
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      <MobileSheet
        open={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
        title="Navigation"
        description="Intelligent-AML Platform v3.5"
      >
          <div className="space-y-2 text-xs">
          {[
            { href: '#pipeline', label: 'How It Works' },
            { href: '#bento', label: 'Workspace' },
            { href: '#pricing', label: 'Deployment Plans' },
            { href: '/governance', label: 'System Health & Log' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-11 flex items-center px-3 rounded-lg bg-surface border border-line text-fg font-medium"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/app"
            onClick={() => setMobileMenuOpen(false)}
            className="min-h-11 flex items-center justify-center gap-2 rounded-lg bg-accent text-accent-fg font-semibold"
          >
            <span>Open live demo</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      </MobileSheet>

      {/* Hero Section */}
      <section className="py-6 lg:py-8 border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 space-y-5 flex flex-col justify-center">
            <Badge variant="accent" dot>
              Simulated Bank AML Demo · Synthetic Data
            </Badge>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-fg leading-tight">
              Conformal AML triage built for extreme-imbalance banking networks.
            </h1>

            <p className="text-sm sm:text-base text-muted max-w-xl leading-relaxed">
              Designed for Bangladesh &amp; international bank compliance teams. Combine double-entry digital twin simulation with risk-controlled alert tiers, two-person approval, and BFIU-aligned STR &amp; CTR workflows.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-accent text-accent-fg hover:opacity-90 transition-opacity"
              >
                <span>Open Live Demo</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </Link>
              <Link
                href="/governance"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-panel border border-line text-fg hover:bg-surface transition-colors"
              >
                <Scale className="w-3.5 h-3.5 text-accent" strokeWidth={1.75} />
                <span>System Health</span>
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-line">
              <div>
                <div className="text-lg font-mono font-semibold text-fg tabular-aml">
                  {RESEARCH_RESULTS.headlineMetrics.macroAverageF1Pct}%
                </div>
                <div className="text-xs text-muted">Macro F1 (14 Networks)</div>
              </div>
              <div>
                <div className="text-lg font-mono font-semibold text-accent tabular-aml">
                  {RESEARCH_RESULTS.headlineMetrics.calibratedFalsePositiveRatePct}%
                </div>
                <div className="text-xs text-muted">Calibrated FP Rate (Bench.)</div>
              </div>
              <div>
                <div className="text-lg font-mono font-semibold text-fg tabular-aml">
                  {RESEARCH_RESULTS.headlineMetrics.scorerP50LatencyMs} ms
                </div>
                <div className="text-xs text-muted">Scorer p50 (In-Process)</div>
              </div>
              <div>
                <div className="text-lg font-mono font-semibold text-fg tabular-aml">
                  {RESEARCH_RESULTS.headlineMetrics.empiricalBoundCoveragePct}%
                </div>
                <div className="text-xs text-muted">Empirical Bound (1 − α)</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center min-w-0 overflow-hidden">
            <ConformalLivePreviewWidget />
          </div>
        </div>
      </section>

      {/* 4-Step Pipeline Strip */}
      <section id="pipeline" className="py-7 border-b border-line bg-surface/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <h2 className="text-lg font-semibold text-fg">How Payments Are Checked</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PIPELINE_STEPS.map((item) => (
              <GlassPanel key={item.step} className="p-4 space-y-1">
                <span className="text-xs font-mono text-accent tabular-aml">{item.step}</span>
                <div className="text-sm font-semibold text-fg">{item.title}</div>
                <div className="text-xs text-muted">{item.detail}</div>
              </GlassPanel>
            ))}
          </div>
        </div>
      </section>

      {/* 6-Tile Product Bento */}
      <section id="bento" className="py-7 border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <h2 className="text-lg font-semibold text-fg">Compliance Workspace</h2>
          <BentoGrid className="lg:grid-cols-3">
            {BENTO_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link key={mod.title} href={mod.href} className="group">
                  <BentoTile className="h-full hover:border-accent/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <Icon className="w-4 h-4 text-accent" strokeWidth={1.75} />
                      <span className="text-xs font-mono text-muted tabular-aml">{mod.metric}</span>
                    </div>
                    <div className="text-sm font-semibold text-fg group-hover:text-accent transition-colors">
                      {mod.title}
                    </div>
                    <p className="text-xs text-muted">{mod.desc}</p>
                  </BentoTile>
                </Link>
              );
            })}
          </BentoGrid>
        </div>
      </section>

      {/* Pricing & Deployment Plans */}
      <section id="pricing" className="py-7 border-b border-line bg-surface/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <h2 className="text-lg font-semibold text-fg">Deployment Options</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <BentoTile className="space-y-4">
              <div>
                <span className="text-xs font-medium text-muted">Sandbox</span>
                <h3 className="text-base font-semibold text-fg mt-1">Evaluation Demo</h3>
                <p className="text-xs text-muted mt-1">Explore 2,028 sample banking alerts right in your browser.</p>
              </div>
              <Link href="/app">
                <Button variant="secondary" size="md" className="w-full">
                  Open Demo
                </Button>
              </Link>
            </BentoTile>

            <BentoTile className="space-y-4 border-accent/40">
              <div>
                <span className="text-xs font-medium text-accent">Commercial Bank</span>
                <h3 className="text-base font-semibold text-fg mt-1">On-Premises Setup</h3>
                <p className="text-xs text-muted mt-1">Run privately inside your bank servers connected to live wires.</p>
              </div>
              <Button
                variant="primary"
                size="md"
                className="w-full"
                onClick={() => openInquiry('BANK_POC')}
              >
                Request Bank Demo
              </Button>
            </BentoTile>

            <BentoTile className="space-y-4">
              <div>
                <span className="text-xs font-medium text-accent-2">Regulator</span>
                <h3 className="text-base font-semibold text-fg mt-1">Central Bank &amp; FIU</h3>
                <p className="text-xs text-muted mt-1">Cross-bank network monitoring with full audit control.</p>
              </div>
              <Button
                variant="outline"
                size="md"
                className="w-full"
                onClick={() => openInquiry('SOVEREIGN')}
              >
                Request Regulator Brief
              </Button>
            </BentoTile>
          </div>
        </div>
      </section>

      {/* Concise FAQ */}
      <section className="py-7 border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <h2 className="text-lg font-semibold text-fg">Quick Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="rounded-xl border border-line bg-panel p-4 text-xs group"
              >
                <summary className="font-semibold text-fg cursor-pointer list-none flex items-center justify-between gap-2">
                  <span>{item.q}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={1.75} />
                </summary>
                <p className="text-muted mt-2 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-6 bg-canvas text-xs text-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-fg font-medium">
            <Briefcase className="w-4 h-4 text-accent" strokeWidth={1.75} />
            <span>Intelligent-AML Platform · Synthetic Demo — Not affiliated with BFIU, FinCEN, or AMLA</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/privacy" className="inline-flex items-center min-h-[28px] hover:text-fg">
              Privacy
            </Link>
            <Link href="/terms" className="inline-flex items-center min-h-[28px] hover:text-fg">
              Terms
            </Link>
            <Link href="/cookies" className="inline-flex items-center min-h-[28px] hover:text-fg">
              Cookies
            </Link>
            <Link href="/governance" className="inline-flex items-center min-h-[28px] text-accent hover:underline">
              System Health
            </Link>
          </div>
        </div>
      </footer>

      <InstitutionalInquiryModal
        isOpen={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        inquiryType={inquiryType}
      />

      {/* CLS = 0 Fixed Cookie Consent Banner */}
      {cookieChoice === null && (
        <div
          role="region"
          aria-label="Cookie consent"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-40 rounded-xl bg-panel border border-line p-4 shadow-2xl text-xs"
        >
          <div className="flex items-center gap-2 font-semibold text-fg">
            <Lock className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
            <span>Cookie &amp; Storage Preference</span>
          </div>
          <p className="text-muted mt-1 leading-relaxed">
            Uses local essential storage (`aml_cookie_consent`, theme, IndexedDB workspace). Zero third-party trackers.
          </p>
          <div className="flex items-center justify-end gap-2 mt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleCookieSelect('essential')}
            >
              Essential
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleCookieSelect('accepted')}
            >
              Accept
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
