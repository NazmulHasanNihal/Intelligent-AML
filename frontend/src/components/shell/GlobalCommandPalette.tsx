'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import { motion } from 'motion/react';
import {
  Activity,
  Briefcase,
  Building2,
  Clock,
  Cpu,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FlaskConical,
  GitBranch,
  HelpCircle,
  Landmark,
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
import { useTwinStore } from '@/store/twin-store';
import { MOTION_PRESETS } from '@/lib/motion';

export function GlobalCommandPalette() {
  const router = useRouter();
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    alerts,
    cases,
    customers,
    screeningRecords,
    toggleStreamRunning,
    revealPii,
    resetWorkspaceData,
    setConnectorsOpen,
    setShortcutsOpen,
  } = useAppStore();

  const { transactions, accounts, rules } = useTwinStore();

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
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-20 px-4"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <motion.div
        {...MOTION_PRESETS.modal}
        className="w-full max-w-2xl bg-panel border border-line rounded-xl shadow-2xl overflow-hidden text-fg"
        onClick={(e) => e.stopPropagation()}
      >
        <Command className="w-full bg-transparent">
          <div className="flex items-center px-4 border-b border-line bg-surface/60">
            <Search className="w-4 h-4 text-accent mr-3 shrink-0" strokeWidth={1.75} />
            <Command.Input
              autoFocus
              placeholder="Search transactions, accounts, alerts, cases, customers, rules, or routes..."
              className="w-full h-12 bg-transparent text-base text-fg placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-xs font-mono text-muted bg-panel border border-line rounded">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[420px] overflow-y-auto p-2 space-y-2 text-xs">
            <Command.Empty className="py-10 text-center text-muted font-mono">
              No matching records, rules, or workspaces found.
            </Command.Empty>

            <Command.Group heading="Workspaces" className="px-2 py-1 text-xs font-mono text-muted uppercase">
              {[
                { href: '/app', label: 'Overview & Live Command', icon: LayoutDashboard },
                { href: '/triage', label: 'Alert Queue', icon: ShieldAlert },
                { href: '/transactions', label: 'Transaction Explorer', icon: Activity },
                { href: '/core-banking', label: 'Accounts & Double-Entry Ledger', icon: Landmark },
                { href: '/customers', label: 'Customer Profiles (KYC/EDD)', icon: Building2 },
                { href: '/cases', label: 'Investigation Cases', icon: Briefcase },
                { href: '/graph', label: 'Money Flow Map (2D Forensics)', icon: GitBranch },
                { href: '/screening', label: 'Sanctions & PEP Watchlists', icon: UserCheck },
                { href: '/tbml', label: 'Trade Finance Checks', icon: FileSpreadsheet },
                { href: '/sar', label: 'SAR / STR / CTR Reports', icon: FileCheck2 },
                { href: '/rfi', label: 'Customer Information Requests', icon: Mail },
                { href: '/rules', label: 'Rules & Trusted List', icon: Sliders },
                { href: '/governance', label: 'Audit & System Health', icon: Scale },
                { href: '/recourse', label: 'Internal Sensitivity Controls', icon: Sliders },
                { href: '/simulation', label: 'Banking Simulation Engine', icon: Cpu },
                { href: '/time-machine', label: 'Transaction Time Machine', icon: Clock },
                { href: '/stress-lab', label: 'AML Stress Testing Lab', icon: FlaskConical },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Command.Item
                    key={item.href}
                    value={`${item.label} ${item.href}`}
                    onSelect={() => navigateTo(item.href)}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                  >
                    <Icon className="w-4 h-4 text-accent shrink-0" strokeWidth={1.6} />
                    <span className="flex-1 font-medium">{item.label}</span>
                    <span className="font-mono text-xs text-muted">{item.href}</span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group heading="Quick Actions" className="px-2 py-1 text-xs font-mono text-muted uppercase">
              <Command.Item
                value="Connectors Hub Webhooks Import"
                onSelect={() => {
                  setCommandPaletteOpen(false);
                  setConnectorsOpen(true);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
              >
                <PlugZap className="w-4 h-4 text-accent" strokeWidth={1.6} />
                <span className="flex-1">Open Connectors Hub (Webhooks &amp; Import)</span>
              </Command.Item>

              <Command.Item
                value="Keyboard Shortcuts"
                onSelect={() => {
                  setCommandPaletteOpen(false);
                  setShortcutsOpen(true);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
              >
                <HelpCircle className="w-4 h-4 text-accent-2" strokeWidth={1.6} />
                <span className="flex-1">Open Keyboard Shortcuts Sheet (?)</span>
              </Command.Item>

              <Command.Item
                value="Reveal PII Show Full IDs"
                onSelect={() => {
                  void revealPii();
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-tier-2 aria-selected:bg-surface"
              >
                <Eye className="w-4 h-4" strokeWidth={1.6} />
                <span className="flex-1">Show Full Customer IDs for 60s (Audited)</span>
              </Command.Item>

              <Command.Item
                value="Toggle Live Stream Simulation"
                onSelect={() => {
                  toggleStreamRunning();
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
              >
                <Zap className="w-4 h-4 text-accent" strokeWidth={1.6} />
                <span className="flex-1">Toggle Live Ingestion Stream</span>
              </Command.Item>

              <Command.Item
                value="Reset Sandbox Data Baseline"
                onSelect={() => {
                  resetWorkspaceData();
                  setCommandPaletteOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-tier-1 aria-selected:bg-surface"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.6} />
                <span className="flex-1">Reset Sandbox Data to Baseline</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Priority Alerts" className="px-2 py-1 text-xs font-mono text-muted uppercase">
              {alerts.slice(0, 6).map((alert) => (
                <Command.Item
                  key={alert.id}
                  value={`${alert.id} ${alert.entityName} ${alert.rail} ${alert.bic}`}
                  onSelect={() => navigateTo(`/triage?alert=${alert.id}`)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                >
                  <ShieldAlert className="w-4 h-4 text-tier-1 shrink-0" strokeWidth={1.6} />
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

            <Command.Group heading="Live Transactions" className="px-2 py-1 text-xs font-mono text-muted uppercase">
              {transactions.slice(0, 8).map((tx) => (
                <Command.Item
                  key={tx.id}
                  value={`${tx.id} ${tx.rail} ${tx.channel} ${tx.typology || ''} ${tx.sourceAccountId}`}
                  onSelect={() => navigateTo(`/transactions?tx=${tx.id}`)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                >
                  <Activity className="w-4 h-4 text-accent-2 shrink-0" strokeWidth={1.6} />
                  <div className="flex-1 truncate">
                    <span className="font-mono font-semibold text-fg">{tx.id}</span>
                    <span className="text-muted ml-2">{tx.rail}</span>
                    {tx.typology && (
                      <span className="ml-2 text-xs font-mono text-tier-2">{tx.typology}</span>
                    )}
                  </div>
                  <span className="font-mono text-fg tabular-aml shrink-0">
                    ${tx.convertedAmountUsd.toLocaleString()}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Accounts & Cases" className="px-2 py-1 text-xs font-mono text-muted uppercase">
              {accounts.slice(0, 6).map((acc) => (
                <Command.Item
                  key={acc.id}
                  value={`${acc.id} ${acc.type} ${acc.currency} ${acc.status}`}
                  onSelect={() => navigateTo(`/core-banking?account=${acc.id}`)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                >
                  <Landmark className="w-4 h-4 text-accent shrink-0" strokeWidth={1.6} />
                  <div className="flex-1 truncate">
                    <span className="font-mono font-semibold text-fg">{acc.id}</span>
                    <span className="text-muted ml-2">
                      {acc.type} ({acc.currency})
                    </span>
                  </div>
                  <span className="font-mono text-xs text-muted tabular-aml shrink-0">
                    {acc.status}
                  </span>
                </Command.Item>
              ))}
              {cases.slice(0, 5).map((c) => (
                <Command.Item
                  key={c.id}
                  value={`${c.id} ${c.entityName} ${c.status}`}
                  onSelect={() => navigateTo(`/cases/${c.id}`)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                >
                  <Briefcase className="w-4 h-4 text-tier-2 shrink-0" strokeWidth={1.6} />
                  <div className="flex-1 truncate">
                    <span className="font-mono font-semibold text-fg">{c.id}</span>
                    <span className="text-muted ml-2 truncate">{c.entityName}</span>
                  </div>
                  <span className="font-mono text-xs text-tier-2 shrink-0">{c.status}</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Customers, Watchlists & Rules" className="px-2 py-1 text-xs font-mono text-muted uppercase">
              {customers.slice(0, 5).map((cust) => (
                <Command.Item
                  key={cust.id}
                  value={`${cust.id} ${cust.name} ${cust.riskRating}`}
                  onSelect={() => navigateTo(`/customers?customerId=${cust.id}`)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                >
                  <Building2 className="w-4 h-4 text-accent-2 shrink-0" strokeWidth={1.6} />
                  <div className="flex-1 truncate">
                    <span className="font-semibold text-fg">{cust.name}</span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-xs font-mono bg-tier1-crimson-bg text-tier-1">
                    {cust.riskRating}
                  </span>
                </Command.Item>
              ))}
              {screeningRecords.slice(0, 4).map((hit) => (
                <Command.Item
                  key={hit.id}
                  value={`${hit.id} ${hit.screenedName} ${hit.watchlistSource}`}
                  onSelect={() => navigateTo(`/screening?record=${hit.id}`)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                >
                  <UserCheck className="w-4 h-4 text-tier-1 shrink-0" strokeWidth={1.6} />
                  <div className="flex-1 truncate">
                    <span className="font-semibold text-fg">{hit.screenedName}</span>
                    <span className="text-muted ml-2">{hit.watchlistSource}</span>
                  </div>
                  <span className="font-mono text-xs text-tier-1 tabular-aml">
                    {hit.matchScore}%
                  </span>
                </Command.Item>
              ))}
              {rules.slice(0, 5).map((r) => (
                <Command.Item
                  key={r.id}
                  value={`${r.id} ${r.name} ${r.category}`}
                  onSelect={() => navigateTo(`/rules?rule=${r.id}`)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer hover:bg-surface text-fg aria-selected:bg-surface"
                >
                  <Sliders className="w-4 h-4 text-accent shrink-0" strokeWidth={1.6} />
                  <div className="flex-1 truncate">
                    <span className="font-mono text-fg">{r.id}</span>
                    <span className="text-muted ml-2 truncate">{r.name}</span>
                  </div>
                  <span className="font-mono text-xs text-muted">{r.severity}</span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </motion.div>
    </div>
  );
}
