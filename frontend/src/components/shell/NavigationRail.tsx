'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileSpreadsheet,
  GitBranch,
  LayoutDashboard,
  Mail,
  Menu,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sliders,
  UserCheck,
} from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { MobileSheet } from '@/components/ui';

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ElementType;
  badge?: number;
  badgeTone?: 'crimson' | 'amber';
  shortcut: string;
}

export const NavigationRail: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const {
    alerts,
    cases,
    screeningRecords,
    resetWorkspaceData,
    isMobileNavOpen,
    setMobileNavOpen,
    setShortcutsOpen,
  } = useAppStore();

  const tier1Count = alerts.filter(
    (a) => a.tierCode === 1 && a.status !== 'FALSE_POSITIVE_DISMISSED'
  ).length;
  const pendingScreening = screeningRecords.filter(
    (r) => r.disposition === 'PENDING_REVIEW'
  ).length;
  const openCases = cases.filter((c) => c.status === 'INVESTIGATION_OPEN').length;

  const NAV_ITEMS: NavItem[] = [
    { href: '/app', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard, shortcut: '1' },
    {
      href: '/triage',
      label: 'Alert Triage',
      shortLabel: 'Triage',
      icon: ShieldAlert,
      badge: tier1Count,
      badgeTone: 'crimson',
      shortcut: '2',
    },
    {
      href: '/screening',
      label: 'Sanctions & PEP',
      shortLabel: 'Screening',
      icon: UserCheck,
      badge: pendingScreening,
      badgeTone: 'crimson',
      shortcut: '3',
    },
    { href: '/customers', label: 'Customers (KYC)', shortLabel: 'Customers', icon: Building2, shortcut: '4' },
    {
      href: '/cases',
      label: 'Cases',
      shortLabel: 'Cases',
      icon: Briefcase,
      badge: openCases,
      badgeTone: 'amber',
      shortcut: '5',
    },
    { href: '/graph', label: 'Flow Graph', shortLabel: 'Graph', icon: GitBranch, shortcut: '6' },
    { href: '/tbml', label: 'Trade Finance', shortLabel: 'TBML', icon: FileSpreadsheet, shortcut: '7' },
    { href: '/sar', label: 'SAR & CTR', shortLabel: 'SAR/CTR', icon: FileCheck2, shortcut: '8' },
    { href: '/rfi', label: 'RFI Hub', shortLabel: 'RFI', icon: Mail, shortcut: '9' },
    { href: '/rules', label: 'Rule Studio', shortLabel: 'Rules', icon: Sliders, shortcut: '0' },
    { href: '/governance', label: 'Governance', shortLabel: 'Gov', icon: Scale, shortcut: 'G' },
  ];

  // Global keyboard shortcuts: 1-9, 0, G, ?
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }

      const keyUpper = e.key.toUpperCase();
      const matched = NAV_ITEMS.find((item) => item.shortcut === keyUpper);
      if (matched) {
        e.preventDefault();
        router.push(matched.href);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router, setShortcutsOpen]);

  const isRouteActive = (href: string) =>
    href === '/app'
      ? pathname === '/app'
      : pathname === href || pathname.startsWith(`${href}/`) || pathname.startsWith(`/app${href}`);

  return (
    <>
      {/* Desktop Collapsible 240px / 64px Left Rail */}
      <aside
        aria-label="Primary AML Module Navigation"
        className={`border-r border-line bg-panel hidden md:flex flex-col justify-between transition-all duration-200 select-none z-20 shrink-0 ${
          isCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-10 px-3 flex items-center justify-between border-b border-line">
            {!isCollapsed && (
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted">
                Compliance Desk
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              aria-label={isCollapsed ? 'Expand Navigation Rail' : 'Collapse Navigation Rail'}
              className="p-1.5 rounded-md hover:bg-surface text-muted hover:text-fg transition-colors cursor-pointer ml-auto"
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>

          <nav className="p-2 space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={`${item.label} (Shortcut: ${item.shortcut})`}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono font-medium transition-colors group ${
                    active
                      ? 'bg-accent/15 text-accent font-semibold border border-accent/30'
                      : 'text-muted hover:text-fg hover:bg-surface border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-accent' : 'text-muted group-hover:text-fg'}`}
                    strokeWidth={1.5}
                  />
                  {!isCollapsed && (
                    <div className="flex-1 flex items-center justify-between gap-2 overflow-hidden">
                      <span className="truncate">{item.label}</span>
                      {item.badge !== undefined && item.badge > 0 ? (
                        <span
                          className={`px-1.5 py-0.5 rounded text-xs font-semibold tabular-aml shrink-0 ${
                            item.badgeTone === 'crimson'
                              ? 'bg-tier1-crimson-bg text-tier-1 border border-tier1-crimson-border'
                              : 'bg-tier2-amber-bg text-tier-2 border border-tier2-amber-border'
                          }`}
                        >
                          {item.badge.toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-xs text-muted opacity-50">{item.shortcut}</span>
                      )}
                    </div>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-2 border-t border-line bg-surface/50">
          <button
            type="button"
            onClick={resetWorkspaceData}
            title="Reset Sandbox Data"
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-mono text-muted hover:text-tier-1 hover:bg-tier1-crimson-bg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
            {!isCollapsed && <span className="truncate">Reset Sandbox Data</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Quick Bar + Vaul Drawer (< 768px) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 h-14 bg-panel border-t border-line flex items-center justify-around z-30 px-1 select-none"
      >
        {NAV_ITEMS.slice(0, 4).map((item) => {
          const active = isRouteActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`min-h-11 min-w-11 flex flex-col items-center justify-center px-2 rounded-lg transition-colors ${
                active ? 'text-accent font-semibold' : 'text-muted'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={1.5} />
              <span className="text-xs font-mono leading-none mt-1">{item.shortLabel}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open all modules menu"
          className="min-h-11 min-w-11 flex flex-col items-center justify-center px-2 rounded-lg text-muted hover:text-fg cursor-pointer"
        >
          <Menu className="w-4 h-4" strokeWidth={1.5} />
          <span className="text-xs font-mono leading-none mt-1">All</span>
        </button>
      </nav>

      <MobileSheet
        open={isMobileNavOpen}
        onOpenChange={setMobileNavOpen}
        title="Compliance Modules"
        description="Jump across all 11 Intelligent-AML workstations"
      >
        <div className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`min-h-11 flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-xs font-mono transition-colors ${
                  active
                    ? 'bg-accent/15 border-accent/40 text-accent font-semibold'
                    : 'bg-surface border-line text-fg'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-panel border border-line text-xs tabular-aml">
                    {item.badge.toLocaleString()}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </MobileSheet>
    </>
  );
};
