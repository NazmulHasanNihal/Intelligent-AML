'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Building2,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  FileCheck2,
  FileSpreadsheet,
  FlaskConical,
  GitBranch,
  Landmark,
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
import { getOpenAlertsCount } from '@/lib/compliance/labels';
import { MobileSheet } from '@/components/ui';
import { BrandLogo } from '@/components/brand/BrandLogo';

type NavGroup = 'Monitor' | 'Investigate' | 'Report' | 'Govern' | 'Simulate';

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  group: NavGroup;
  icon: React.ElementType;
  badge?: number;
  badgeTone?: 'crimson' | 'amber';
  shortcut: string;
}

const NAV_GROUPS: NavGroup[] = ['Monitor', 'Investigate', 'Report', 'Govern', 'Simulate'];

export const NavigationRail: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const {
    alerts,
    cases,
    screeningRecords,
    hotkeysEnabled,
    currentBanker,
    resetWorkspaceData,
    setRoleModalOpen,
    isMobileNavOpen,
    setMobileNavOpen,
    setShortcutsOpen,
  } = useAppStore();

  const openAlertsCount = getOpenAlertsCount(alerts);
  const pendingScreening = screeningRecords.filter(
    (r) => r.disposition === 'PENDING_REVIEW' || r.disposition === 'ESCALATED_RFI'
  ).length;
  const openCases = cases.filter((c) => c.status === 'INVESTIGATION_OPEN').length;
  const isAuditor = currentBanker.role === 'AUDITOR' || currentBanker.role === 'MODEL_AUDITOR';

  const NAV_ITEMS: NavItem[] = [
    { href: '/app', label: 'Overview', shortLabel: 'Overview', group: 'Monitor', icon: LayoutDashboard, shortcut: '1' },
    {
      href: '/triage',
      label: 'Alert Queue',
      shortLabel: 'Alerts',
      group: 'Monitor',
      icon: ShieldAlert,
      badge: openAlertsCount,
      badgeTone: 'crimson',
      shortcut: '2',
    },
    { href: '/transactions', label: 'Transaction Explorer', shortLabel: 'Txns', group: 'Monitor', icon: Activity, shortcut: 'T' },
    { href: '/core-banking', label: 'Accounts & Ledger', shortLabel: 'Ledger', group: 'Investigate', icon: Landmark, shortcut: 'L' },
    { href: '/customers', label: 'Customer Profiles', shortLabel: 'Customers', group: 'Investigate', icon: Building2, shortcut: '4' },
    {
      href: '/cases',
      label: 'Cases',
      shortLabel: 'Cases',
      group: 'Investigate',
      icon: Briefcase,
      badge: openCases,
      badgeTone: 'amber',
      shortcut: '5',
    },
    { href: '/graph', label: 'Money Flow Map', shortLabel: 'Flow Map', group: 'Investigate', icon: GitBranch, shortcut: '6' },
    {
      href: '/screening',
      label: 'Sanctions & Watchlists',
      shortLabel: 'Screening',
      group: 'Investigate',
      icon: UserCheck,
      badge: pendingScreening,
      badgeTone: 'crimson',
      shortcut: '3',
    },
    { href: '/tbml', label: 'Trade Finance', shortLabel: 'Trade', group: 'Investigate', icon: FileSpreadsheet, shortcut: '7' },
    { href: '/sar', label: 'SAR & Cash Reports', shortLabel: 'Reports', group: 'Report', icon: FileCheck2, shortcut: '8' },
    { href: '/rfi', label: 'Customer Requests', shortLabel: 'Requests', group: 'Report', icon: Mail, shortcut: '9' },
    { href: '/rules', label: 'Rules & Trusted List', shortLabel: 'Rules', group: 'Govern', icon: Sliders, shortcut: '0' },
    { href: '/governance', label: 'System Health & Log', shortLabel: 'Health', group: 'Govern', icon: Scale, shortcut: 'G' },
    { href: '/recourse', label: 'Sensitivity Controls', shortLabel: 'Controls', group: 'Govern', icon: Sliders, shortcut: 'R' },
    { href: '/simulation', label: 'Banking Simulation', shortLabel: 'Simulate', group: 'Simulate', icon: Cpu, shortcut: 'M' },
    { href: '/time-machine', label: 'Transaction Time Machine', shortLabel: 'Replay', group: 'Simulate', icon: Clock, shortcut: 'H' },
    { href: '/stress-lab', label: 'AML Stress Testing', shortLabel: 'Stress', group: 'Simulate', icon: FlaskConical, shortcut: 'X' },
  ];

  // Global keyboard shortcuts (disabled inside text inputs or when turned off in ?)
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

      if (!hotkeysEnabled) return;
      const keyUpper = e.key.toUpperCase();
      const matched = NAV_ITEMS.find((item) => item.shortcut === keyUpper);
      if (matched) {
        e.preventDefault();
        router.push(matched.href);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router, setShortcutsOpen, hotkeysEnabled]);

  const isRouteActive = (href: string) =>
    href === '/app'
      ? pathname === '/app'
      : pathname === href || pathname.startsWith(`${href}/`) || pathname.startsWith(`/app${href}`);

  return (
    <>
      {/* Desktop Collapsible 224px / 64px Left Rail */}
      <aside
        aria-label="Primary AML Module Navigation"
        className={`border-r border-line bg-sidebar hidden md:flex flex-col justify-between transition-[width] duration-200 ease-out select-none z-20 shrink-0 ${
          isCollapsed ? 'w-16' : 'w-56'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-11 px-3 flex items-center justify-between border-b border-line gap-1.5">
            {!isCollapsed ? (
              <span className="text-xs font-semibold uppercase tracking-wider text-muted truncate">
                Workspaces
              </span>
            ) : (
              <Link href="/app" className="mx-auto rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" title="Intelligent-AML Overview">
                <BrandLogo variant="symbol" size={24} />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              aria-label={isCollapsed ? 'Expand Navigation Rail' : 'Collapse Navigation Rail'}
              title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
              className="p-1.5 rounded-md hover:bg-surface text-muted hover:text-fg transition-colors cursor-pointer shrink-0"
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
          </div>

          <nav className="p-1.5 space-y-2">
            {NAV_GROUPS.map((grp) => (
              <div key={grp} className="space-y-0.5">
                {!isCollapsed && (
                  <div className="px-2.5 pt-1 text-xs font-semibold uppercase tracking-wider text-dim">
                    {grp}
                  </div>
                )}
                {NAV_ITEMS.filter((it) => it.group === grp).map((item) => {
                  const active = isRouteActive(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={item.label}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors group ${
                        active
                          ? 'bg-accent/15 text-accent font-semibold border border-accent/30'
                          : 'text-muted hover:text-fg hover:bg-surface border border-transparent'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${active ? 'text-accent' : 'text-muted group-hover:text-fg'}`}
                        strokeWidth={1.75}
                      />
                      {!isCollapsed && (
                        <div className="flex-1 flex items-center justify-between gap-2 overflow-hidden">
                          <span className="truncate">{item.label}</span>
                          {item.badge !== undefined && item.badge > 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-mono font-semibold tabular-aml shrink-0 ${
                                item.badgeTone === 'crimson'
                                  ? 'bg-tier1-crimson-bg text-tier-1 border border-tier1-crimson-border'
                                  : 'bg-tier2-amber-bg text-tier-2 border border-tier2-amber-border'
                              }`}
                            >
                              {item.badge.toLocaleString()}
                            </span>
                          )}
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="p-1.5 border-t border-line bg-surface/50 space-y-1">
          <button
            type="button"
            onClick={() => setRoleModalOpen(true)}
            title="Users & Officer Roles"
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-muted hover:text-fg hover:bg-panel transition-colors cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0 text-accent-2" strokeWidth={1.75} />
            {!isCollapsed && <span className="truncate">Users &amp; Roles</span>}
          </button>
          <button
            type="button"
            disabled={isAuditor}
            onClick={resetWorkspaceData}
            title={isAuditor ? 'Read-Only Auditor cannot reset data' : 'Reset Demo Data'}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-muted hover:text-tier-1 hover:bg-tier1-crimson-bg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            {!isCollapsed && <span className="truncate">Reset Demo Data</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Quick Bar + Drawer (< 768px) */}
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
              <Icon className="w-4 h-4" strokeWidth={1.75} />
              <span className="text-xs font-medium leading-none mt-1">{item.shortLabel}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open all modules menu"
          className="min-h-11 min-w-11 flex flex-col items-center justify-center px-2 rounded-lg text-muted hover:text-fg cursor-pointer"
        >
          <Menu className="w-4 h-4" strokeWidth={1.75} />
          <span className="text-xs font-medium leading-none mt-1">All</span>
        </button>
      </nav>

      <MobileSheet
        open={isMobileNavOpen}
        onOpenChange={setMobileNavOpen}
        title="All Workspaces"
        description="Jump to any section"
      >
        <div className="space-y-3">
          {NAV_GROUPS.map((grp) => (
            <div key={grp} className="space-y-1">
              <div className="px-1 text-xs font-semibold uppercase tracking-wider text-muted">
                {grp}
              </div>
              {NAV_ITEMS.filter((it) => it.group === grp).map((item) => {
                const active = isRouteActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`min-h-10 flex items-center justify-between gap-3 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                      active
                        ? 'bg-accent/15 border-accent/40 text-accent font-semibold'
                        : 'bg-surface border-line text-fg'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-panel border border-line text-xs font-mono tabular-aml">
                        {item.badge.toLocaleString()}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </MobileSheet>
    </>
  );
};
