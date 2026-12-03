'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import {
  Briefcase,
  Building2,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  GitBranch,
  HelpCircle,
  LayoutDashboard,
  Mail,
  PlugZap,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  Sliders,
  UserCheck,
  Zap,
} from 'lucide-react';
import { useAppStore } from '@/store/aml-store';

export function GlobalCommandPalette() {
  const router = useRouter();
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    alerts,
    customers,
    toggleStreamRunning,
    revealPii,
    resetWorkspaceData,
    setConnectorsOpen,
    setShortcutsOpen,
  } = useAppStore();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || e.key === '/') {
        if (
          (e.target instanceof HTMLElement && e.target.isContentEditable) ||
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement
        ) {
          return;
        }
        e.preventDefault();
        setCommandPaletteOpen(!isCommandPaletteOpen);
      }
      if (e.key === 'Escape' && isCommandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [isCommandPaletteOpen, setCommandPaletteOpen]);

  const navigateTo = (path: string) => {
    setCommandPaletteOpen(false);
    router.push(path);
  };

  if (!isCommandPaletteOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Palette"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-panel border border-line rounded-xl shadow-2xl overflow-hidden text-fg"
        onClick={(e) => e.stopPropagation()}
      >
        <Command className="w-full bg-transparent">
          <div className="flex items-center px-4 border-b border-line">
            <Search className="w-4 h-4 text-muted mr-3 shrink-0" strokeWidth={1.5} />
            <Command.Input
              autoFocus
              placeholder="Search alerts (ALT-994821), cases, accounts, or type module..."
              className="w-full h-12 bg-transparent text-xs text-fg placeholder:text-muted focus:outline-none"
            />
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-xs font-mono text-muted bg-surface border border-line rounded">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-96 overflow-y-auto p-2 space-y-2 text-xs">
            <Command.Empty className="py-8 text-center text-muted font-mono">
              No matching compliance commands or records found.
            </Command.Empty>

            <Command.Group heading="Compliance Modules" className="px-2 py-1 text-xs font-mono text-muted uppercase">
              {[
                { href: '/app', label: '1. Executive Surveillance & SLA Overview', icon: LayoutDashboard, key: '1' },
                { href: '/triage', label: '2. Alert Triage Queue (2,028 Rows)', icon: ShieldAlert, key: '2' },
                { href: '/screening', label: '3. Sanctions & PEP Screening', icon: UserCheck, key: '3' },
                { href: '/customers', label: '4. Customer 360 KYC/EDD Dossier', icon: Building2, key: '4' },
                { href: '/cases', label: '5. Institutional Cases Docket', icon: Briefcase, key: '5' },
                { href: '/graph', label: '6. Forensic Cash Flow Studio (2D/3D)', icon: GitBranch, key: '6' },
                { href: '/tbml', label: '7. Trade Finance TBML Workspace', icon: FileSpreadsheet, key: '7' },
                { href: '/sar', label: '8. SAR Filings & CTR Aggregator', icon: FileCheck2, key: '8' },
                { href: '/rfi', label: '9. Compliance RFI Hub', icon: Mail, key: '9' },
                { href: '/rules', label: '10. Rule Studio & Whitelisting', icon: Sliders, key: '0' },
                { href: '/governance', label: '11. Model Ops & WORM Audit Ledger', icon: Scale, key: 'G' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Command.Item
                    key={item.href}
                    onSelect={() => navigateTo(item.href)}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                  >
                    <Icon className="w-4 h-4 text-accent shrink-0" strokeWidth={1.5} />
                    <span className="flex-1 font-medium">{item.label}</span>
                    <kbd className="font-mono text-xs text-muted">{item.key}</kbd>
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group heading="Quick Actions" className="px-2 py-1 text-xs font-mono text-muted uppercase">
              <Command.Item
                onSelect={() => {
                  setCommandPaletteOpen(false);
                  setConnectorsOpen(true);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
              >
                <PlugZap className="w-4 h-4 text-accent" strokeWidth={1.5} />
                <span className="flex-1">Open Connectors Hub (Webhooks &amp; Bulk Import)</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  setCommandPaletteOpen(false);
                  setShortcutsOpen(true);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
              >
                <HelpCircle className="w-4 h-4 text-accent-2" strokeWidth={1.5} />
                <span className="flex-1">Open Keyboard Shortcuts Sheet (?)</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  void revealPii();
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-tier-2 aria-selected:bg-surface"
              >
                <Eye className="w-4 h-4" strokeWidth={1.5} />
                <span className="flex-1">Reveal PII Globally for 60 Seconds (Audited)</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  toggleStreamRunning();
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
              >
                <Zap className="w-4 h-4 text-accent" strokeWidth={1.5} />
                <span className="flex-1">Toggle Live Ingestion Stream</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  resetWorkspaceData();
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-tier-1 aria-selected:bg-surface"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
                <span className="flex-1">Reset Sandbox Data to Certified Baseline</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Priority Alerts" className="px-2 py-1 text-xs font-mono text-muted uppercase">
              {alerts.slice(0, 4).map((alert) => (
                <Command.Item
                  key={alert.id}
                  onSelect={() => navigateTo(`/triage?alert=${alert.id}`)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                >
                  <ShieldAlert className="w-4 h-4 text-tier-1 shrink-0" strokeWidth={1.5} />
                  <div className="flex-1 truncate">
                    <span className="font-mono font-semibold text-fg">{alert.id}</span>
                    <span className="text-muted ml-2 truncate">{alert.entityName}</span>
                  </div>
                  <span className="font-mono font-semibold text-tier-1 tabular-aml shrink-0">
                    ${alert.amount.toLocaleString()}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Customer Directory" className="px-2 py-1 text-xs font-mono text-muted uppercase">
              {customers.map((cust) => (
                <Command.Item
                  key={cust.id}
                  onSelect={() => navigateTo(`/customers?customerId=${cust.id}`)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                >
                  <Building2 className="w-4 h-4 text-accent-2 shrink-0" strokeWidth={1.5} />
                  <div className="flex-1 truncate">
                    <span className="font-semibold text-fg">{cust.name}</span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-xs font-mono bg-tier1-crimson-bg text-tier-1">
                    {cust.riskRating}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
