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
  Shield,
  ShieldAlert,
  Sliders,
  Sun,
} from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { ConformalLivePreviewWidget } from '@/components/landing/ConformalLivePreviewWidget';
import { InstitutionalInquiryModal } from '@/components/landing/InstitutionalInquiryModal';
import { Badge, BentoGrid, BentoTile, Button, GlassPanel, MobileSheet } from '@/components/ui';

const BENTO_MODULES = [
  {
    title: 'Alert Triage',
    href: '/triage',
    icon: ShieldAlert,
    metric: '2,028 Queue',
    desc: 'Virtualized multi-rail queue with faceted filters.',
  },
  {
    title: 'Entity Graph',
    href: '/graph',
    icon: GitBranch,
    metric: '2D + 3D WebGL',
    desc: 'Edge-trust chaff pruning and Hawkes replay.',
  },
  {
    title: 'SAR Workbench',
    href: '/sar',
    icon: FileCheck2,
    metric: 'goAML v4.2',
    desc: '5-step filing with ML-jargon guard and 4-Eyes gate.',
  },
  {
    title: 'Rule Studio',
    href: '/rules',
    icon: Sliders,
    metric: 'Shadow Replay',
    desc: 'Champion vs. Challenger threshold simulation.',
  },
  {
    title: 'Model Governance',
    href: '/governance',
    icon: Scale,
    metric: 'SR 11-7 / 26-2',
    desc: 'KS-drift telemetry and adaptive coverage tracking.',
  },
  {
    title: 'Audit Ledger',
    href: '/governance?tab=audit',
    icon: Lock,
    metric: 'SHA-256 WORM',
    desc: 'Tamper-evident hash chain with 65B export.',
  },
];

const PIPELINE_STEPS = [
  { step: '01', title: 'ISO 20022 / SWIFT Ingest', detail: 'MT700, MT103, BEFTN & MFS' },
  { step: '02', title: '12-D Physical Invariants', detail: 'Flow conservation & Hawkes burst' },
  { step: '03', title: 'Conformal Set Calibration', detail: '3-Tier Hold / Review / Clear' },
  { step: '04', title: '4-Eyes & goAML Filing', detail: 'Maker-Checker cryptographic seal' },
];

const FAQS = [
  {
    q: 'What is guaranteed by Conformal Tier 3?',
    a: 'Empirical Missed-Illicit Rate (FNR) is 0.76%, bounded within FNR <= alpha = 0.01.',
  },
  {
    q: 'Does Intelligent-AML run fully air-gapped?',
    a: 'Yes. Zero external font, CDN, or telemetry calls. Next.js standalone builds deploy offline.',
  },
  {
    q: 'How is tipping-off prevented on RFIs?',
    a: 'A real-time statutory scanner blocks AML/SAR/STR terms before customer dispatch.',
  },
  {
    q: 'Which jurisdictions are supported?',
    a: 'BD_BFIU (MLPA 2012), US_FINCEN (BSA / FRE 902), and EU_AMLA (6AMLD) switch dynamically.',
  },
  {
    q: 'Are sandbox numbers live bank accounts?',
    a: 'No. Public sandboxes run deterministic synthetic commercial records with zero real PII.',
  },
  {
    q: 'How is dual control enforced?',
    a: 'Freezes, SAR filings, and rule publications require distinct Maker != Checker plus 6-digit MFA.',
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
    <div className="min-h-screen bg-canvas text-fg flex flex-col">
      {/* Subtle Aurora Backdrop (Public Route Only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-gradient-to-b from-accent/10 via-accent-2/5 to-transparent blur-3xl -z-10"
      />

      {/* Sticky Glass Navigation */}
      <header className="sticky top-0 z-40 h-14 border-b border-line bg-glass backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-md bg-panel border border-line flex items-center justify-center">
              <Shield className="w-4 h-4 text-accent" strokeWidth={1.5} />
            </div>
            <span className="font-semibold text-sm tracking-tight text-fg">Intelligent-AML</span>
            <Badge variant="neutral">v3.5</Badge>
          </Link>

          <nav className="hidden lg:flex items-center gap-4 text-xs text-muted">
            <a href="#pipeline" className="inline-flex items-center min-h-[28px] px-1.5 hover:text-fg transition-colors">
              Pipeline
            </a>
            <a href="#bento" className="inline-flex items-center min-h-[28px] px-1.5 hover:text-fg transition-colors">
              Modules
            </a>
            <a href="#transparency" className="inline-flex items-center min-h-[28px] px-1.5 hover:text-fg transition-colors">
              Transparency
            </a>
            <a href="#pricing" className="inline-flex items-center min-h-[28px] px-1.5 hover:text-fg transition-colors">
              Deployment
            </a>
            <Link href="/governance" className="inline-flex items-center min-h-[28px] px-1.5 text-fg font-medium hover:text-accent transition-colors">
              Model Card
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
            { href: '#pipeline', label: 'Pipeline' },
            { href: '#bento', label: 'Modules' },
            { href: '#transparency', label: 'Honest Transparency' },
            { href: '#pricing', label: 'Deployment Plans' },
            { href: '/governance', label: 'Model Card (/governance)' },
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
      <section className="py-12 lg:py-16 border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <Badge variant="accent" dot>
              C-STGB v3.2 Engine · Air-Gap Ready
            </Badge>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-fg leading-tight">
              Cut AML alert noise by 84% with bounded conformal guarantees.
            </h1>

            <p className="text-sm text-muted max-w-xl">
              Calibrated 3-tier risk control, 12-D graph invariants, and 4-Eyes goAML v4.2 workflows for central and commercial banks.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-accent text-accent-fg hover:opacity-90 transition-opacity"
              >
                <span>Open live demo</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </Link>
              <Link
                href="/governance"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-panel border border-line text-fg hover:bg-surface transition-colors"
              >
                <Scale className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
                <span>Model Card</span>
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-line">
              <div>
                <div className="text-lg font-mono font-semibold text-fg tabular-aml">94.5%</div>
                <div className="text-xs text-muted">Macro F1</div>
              </div>
              <div>
                <div className="text-lg font-mono font-semibold text-accent tabular-aml">84.2%</div>
                <div className="text-xs text-muted">Noise Reduction</div>
              </div>
              <div>
                <div className="text-lg font-mono font-semibold text-fg tabular-aml">&lt; 200 µs</div>
                <div className="text-xs text-muted">FastPath P50</div>
              </div>
              <div>
                <div className="text-lg font-mono font-semibold text-fg tabular-aml">0.76%</div>
                <div className="text-xs text-muted">Tier-3 FNR</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <ConformalLivePreviewWidget />
          </div>
        </div>
      </section>

      {/* 4-Step Pipeline Strip */}
      <section id="pipeline" className="py-12 border-b border-line bg-surface/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <h2 className="text-lg font-semibold text-fg">Real-Time Surveillance Pipeline</h2>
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
      <section id="bento" className="py-12 border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <h2 className="text-lg font-semibold text-fg">Unified Compliance Workstations</h2>
          <BentoGrid className="lg:grid-cols-3">
            {BENTO_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link key={mod.title} href={mod.href} className="group">
                  <BentoTile className="h-full hover:border-accent/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <Icon className="w-4 h-4 text-accent" strokeWidth={1.5} />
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

      {/* Honest Transparency Block */}
      <section id="transparency" className="py-12 border-b border-line bg-surface/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <GlassPanel beam className="p-5 space-y-2">
            <Badge variant="info">Honest Transparency</Badge>
            <h2 className="text-base font-semibold text-fg">Simulated vs. Production Reality</h2>
            <p className="text-xs text-muted leading-relaxed">
              This public workspace runs deterministic synthetic Bangladesh &amp; cross-border banking records. In production, it proxies live FastAPI inference with zero external network egress.
            </p>
          </GlassPanel>
          <GlassPanel className="p-5 space-y-2">
            <Badge variant="accent">Conformal Math Guarantee</Badge>
            <h2 className="text-base font-semibold text-fg">Bounded Tail-Risk Control</h2>
            <p className="text-xs text-muted leading-relaxed font-mono tabular-aml">
              Empirical Missed-Illicit Rate (FNR): 0.76% (bounded FNR &lt;= alpha = 0.01) · OWASP ASVS Level 2 Aligned Architecture.
            </p>
          </GlassPanel>
        </div>
      </section>

      {/* Pricing & Deployment Plans */}
      <section id="pricing" className="py-12 border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <h2 className="text-lg font-semibold text-fg">Deployment Options</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <BentoTile className="space-y-4">
              <div>
                <span className="text-xs font-mono text-muted">Tier 1 · Sandbox</span>
                <h3 className="text-base font-semibold text-fg mt-1">Evaluation Sandbox</h3>
                <p className="text-xs text-muted mt-1">Synthetic 2,028-alert validation bench.</p>
              </div>
              <Link href="/app">
                <Button variant="secondary" size="md" className="w-full">
                  Open Sandbox
                </Button>
              </Link>
            </BentoTile>

            <BentoTile className="space-y-4 border-accent/40">
              <div>
                <span className="text-xs font-mono text-accent">Tier 2 · Commercial Bank</span>
                <h3 className="text-base font-semibold text-fg mt-1">Bank On-Premises</h3>
                <p className="text-xs text-muted mt-1">Air-gapped Kubernetes + ISO 20022 feeds.</p>
              </div>
              <Button
                variant="primary"
                size="md"
                className="w-full"
                onClick={() => openInquiry('BANK_POC')}
              >
                Request Bank PoC
              </Button>
            </BentoTile>

            <BentoTile className="space-y-4">
              <div>
                <span className="text-xs font-mono text-accent-2">Tier 3 · Regulator</span>
                <h3 className="text-base font-semibold text-fg mt-1">National FIU / Central Bank</h3>
                <p className="text-xs text-muted mt-1">Federated cross-bank graph &amp; HSM custody.</p>
              </div>
              <Button
                variant="outline"
                size="md"
                className="w-full"
                onClick={() => openInquiry('SOVEREIGN')}
              >
                Request FIU Brief
              </Button>
            </BentoTile>
          </div>
        </div>
      </section>

      {/* 6-Item Concise FAQ */}
      <section className="py-12 border-b border-line bg-surface/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <h2 className="text-lg font-semibold text-fg">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="rounded-xl border border-line bg-panel p-4 text-xs group"
              >
                <summary className="font-semibold text-fg cursor-pointer list-none flex items-center justify-between gap-2">
                  <span>{item.q}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={1.5} />
                </summary>
                <p className="text-muted mt-2 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-canvas text-xs font-mono text-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-fg">
            <Briefcase className="w-4 h-4 text-accent" strokeWidth={1.5} />
            <span>Intelligent-AML Platform v3.5 · C-STGB v3.2 Engine</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/privacy" className="inline-flex items-center min-h-[28px] hover:text-fg">
              Privacy (Draft — requires counsel review)
            </Link>
            <Link href="/terms" className="inline-flex items-center min-h-[28px] hover:text-fg">
              Terms (Draft — requires counsel review)
            </Link>
            <Link href="/cookies" className="inline-flex items-center min-h-[28px] hover:text-fg">
              Cookies (Draft — requires counsel review)
            </Link>
            <Link href="/governance" className="inline-flex items-center min-h-[28px] text-accent hover:underline">
              SR 11-7 Model Card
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
