'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Calendar,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Globe,
  HelpCircle,
  Menu,
  Moon,
  PlugZap,
  Search,
  Sun,
  Zap,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { DateRangeWindow, useAppStore } from '@/store/aml-store';
import { JURISDICTIONS, JurisdictionCode } from '@/lib/compliance/jurisdictions';
import { formatEnumLabel } from '@/lib/compliance/labels';
import { useJurisdictionUrlSync } from '@/hooks/use-aml-url-sync';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { resolveRouteBreadcrumb } from '@/lib/compliance/routeBreadcrumbs';

const DATE_RANGES: DateRangeWindow[] = ['24H', '7D', '30D', 'QTD'];

export const CommandHeader: React.FC = () => {
  const pathname = usePathname();
  const breadcrumb = resolveRouteBreadcrumb(pathname);
  const { theme, setTheme } = useTheme();
  const {
    currentBanker,
    setRoleModalOpen,
    isStreamRunning,
    toggleStreamRunning,
    streamSpeed,
    setStreamSpeed,
    dateRange,
    setDateRange,
    engineMode,
    refreshEngineHealth,
    setCommandPaletteOpen,
    setNotificationDrawerOpen,
    setConnectorsOpen,
    setShortcutsOpen,
    setMobileNavOpen,
    notifications,
    revealPii,
    remaskPii,
    piiRevealedUntil,
    language,
    toggleLanguage,
    displayCurrency,
    toggleDisplayCurrency,
  } = useAppStore();

  const { activeJurisdiction, updateJurisdiction } = useJurisdictionUrlSync();
  const [isClient, setIsClient] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setIsClient(true);
    void refreshEngineHealth();
  }, [refreshEngineHealth]);

  useEffect(() => {
    if (piiRevealedUntil <= Date.now()) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= piiRevealedUntil) {
        remaskPii();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [piiRevealedUntil, remaskPii]);

  const remainingPiiSec =
    isClient && piiRevealedUntil > now ? Math.ceil((piiRevealedUntil - now) / 1000) : 0;
  const piiActive = remainingPiiSec > 0;
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="w-full h-12 px-2.5 sm:px-4 bg-panel/95 flex items-center justify-between gap-2 shrink-0 select-none max-w-full overflow-hidden">
      {/* Left: Mobile Drawer Trigger, Brand, Breadcrumb & Stream Control */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation drawer"
          className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-line bg-surface text-fg cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <Link
          href="/"
          className="flex items-center gap-2 pr-2 sm:pr-3 border-r border-line cursor-pointer shrink-0"
          aria-label="Intelligent-AML Home"
        >
          <BrandLogo variant="compact" className="hidden sm:inline-flex" />
          <BrandLogo variant="symbol" size={22} className="sm:hidden" />
        </Link>

        {/* Active Breadcrumb Path */}
        <nav
          aria-label="Workspace Breadcrumb"
          className="hidden lg:flex items-center gap-1 text-xs pr-2 border-r border-line shrink-0"
        >
          <span className="text-muted font-medium">{breadcrumb.group}</span>
          <ChevronRight className="w-3.5 h-3.5 text-dim shrink-0" aria-hidden="true" />
          <span className="text-fg font-semibold truncate max-w-[125px]">
            {breadcrumb.label}
          </span>
        </nav>

        {/* Active Execution Mode Pill */}
        <span
          className={`hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border shrink-0 ${
            engineMode === 'fastapi-live'
              ? 'bg-tier3-emerald-bg text-tier-3 border-tier3-emerald-border'
              : 'bg-surface text-accent-2 border-line'
          }`}
          title="Connection mode"
        >
          {engineMode === 'fastapi-live' ? 'Live Server' : 'Demo Mode'}
        </span>

        {/* Global Stream Control Pill */}
        <div className="flex items-center gap-0.5 bg-surface p-0.5 rounded-lg border border-line shrink-0">
          <button
            type="button"
            onClick={toggleStreamRunning}
            className={`px-2 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors flex items-center gap-1 shrink-0 ${
              isStreamRunning
                ? 'bg-tier3-emerald-bg text-tier-3'
                : 'bg-tier2-amber-bg text-tier-2'
            }`}
            title={isStreamRunning ? 'Pause Live Feed' : 'Resume Live Feed'}
          >
            <Zap className="w-3 h-3 shrink-0" strokeWidth={1.75} />
            <span>{isStreamRunning ? 'Live' : 'Paused'}</span>
          </button>

          {isStreamRunning && (
            <div className="hidden 2xl:flex items-center text-xs pr-0.5 text-muted">
              {([1, 2, 5, 10] as const).map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => setStreamSpeed(speed)}
                  className={`min-h-[26px] min-w-[26px] px-1.5 rounded cursor-pointer tabular-aml inline-flex items-center justify-center ${
                    streamSpeed === speed ? 'bg-panel text-accent font-semibold' : 'hover:text-fg'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Center: Command Palette Trigger + Date Range Window */}
      <div className="hidden md:flex items-center gap-1.5 justify-center shrink-0">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Search workspace"
          className="inline-flex 2xl:hidden p-2 rounded-lg bg-surface hover:bg-panel-raised border border-line text-muted hover:text-fg cursor-pointer transition-colors shrink-0"
          title="Search transactions, alerts, accounts (⌘K)"
        >
          <Search className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden 2xl:flex w-52 px-3 py-1.5 rounded-lg bg-surface hover:bg-panel-raised border border-line text-xs text-muted items-center justify-between gap-2 cursor-pointer transition-colors shrink-0"
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-muted shrink-0" strokeWidth={1.75} />
            <span className="text-xs truncate">Search workspace...</span>
          </div>
          <kbd className="px-1.5 py-0.5 rounded text-xs font-mono bg-panel border border-line text-muted shrink-0">
            ⌘K
          </kbd>
        </button>

        <div
          role="group"
          aria-label="Surveillance Date Range"
          className="hidden xl:flex items-center gap-0.5 p-0.5 rounded-lg bg-surface border border-line text-xs shrink-0"
        >
          <Calendar className="w-3.5 h-3.5 text-muted mx-1 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          {DATE_RANGES.map((win) => (
            <button
              key={win}
              type="button"
              onClick={() => setDateRange(win)}
              className={`min-h-[26px] px-1.5 rounded font-mono tabular-aml transition-colors cursor-pointer ${
                dateRange === win
                  ? 'bg-panel text-accent font-semibold border border-accent/30'
                  : 'text-muted hover:text-fg'
              }`}
              title={`Filter analytical horizon: ${win}`}
            >
              {win}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Jurisdiction, Connectors, Currency, i18n, Privacy, Bell, Theme & Persona */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <div className="hidden sm:flex items-center p-0.5 bg-surface rounded-lg border border-line text-xs">
          {(['BD_BFIU', 'US_FINCEN', 'EU_AMLA'] as JurisdictionCode[]).map((jCode) => {
            const jur = JURISDICTIONS[jCode];
            const isSelected = activeJurisdiction === jCode;

            return (
              <button
                key={jCode}
                type="button"
                onClick={() => updateJurisdiction(jCode)}
                className={`min-h-[26px] px-2 rounded-md transition-colors cursor-pointer inline-flex items-center justify-center ${
                  isSelected
                    ? 'bg-panel font-semibold text-accent border border-accent/30'
                    : 'text-muted hover:text-fg'
                }`}
                title={jur.name}
              >
                {jur.shortCode}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggleDisplayCurrency}
          className="hidden 2xl:flex px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface hover:bg-panel-raised text-accent border border-line transition-colors cursor-pointer items-center gap-1 tabular-aml"
          title="Switch currency display (BDT / USD)"
        >
          <span>{displayCurrency === 'BDT' ? '৳ BDT' : '$ USD'}</span>
        </button>

        <button
          type="button"
          onClick={toggleLanguage}
          className="px-2 py-1.5 rounded-lg text-xs font-medium bg-surface hover:bg-panel-raised text-fg border border-line transition-colors cursor-pointer flex items-center gap-1 shrink-0"
          title="Switch English / Bangla"
        >
          <Globe className="w-3.5 h-3.5 text-accent-2" strokeWidth={1.75} aria-hidden="true" />
          <span className="hidden sm:inline">{language === 'en' ? 'EN' : 'বাং'}</span>
          <span className="sr-only">Toggle language</span>
        </button>

        <button
          type="button"
          onClick={() => setConnectorsOpen(true)}
          aria-label="Open Integrations"
          title="Bank Connectors & Data Import"
          className="p-2 rounded-lg bg-surface hover:bg-panel-raised text-muted hover:text-fg border border-line transition-colors cursor-pointer hidden 2xl:inline-flex"
        >
          <PlugZap className="w-3.5 h-3.5 text-accent" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          aria-label="Keyboard Shortcuts"
          title="Keyboard Shortcuts (?)"
          className="p-2 rounded-lg bg-surface hover:bg-panel-raised text-muted hover:text-fg border border-line transition-colors cursor-pointer hidden 2xl:inline-flex"
        >
          <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => (piiActive ? remaskPii() : void revealPii())}
          aria-label={piiActive ? `Visible (${remainingPiiSec}s) — click to hide IDs` : 'Show IDs for 60 seconds'}
          className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors cursor-pointer tabular-aml shrink-0 ${
            piiActive
              ? 'bg-tier2-amber-bg text-tier-2 border-tier2-amber-border'
              : 'bg-surface text-fg border-line hover:bg-panel-raised'
          }`}
          title={
            piiActive
              ? `Full IDs visible (${remainingPiiSec}s remaining)`
              : 'Show full customer IDs for 60 seconds'
          }
        >
          {piiActive ? (
            <EyeOff className="w-3.5 h-3.5 text-tier-2" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Eye className="w-3.5 h-3.5 text-muted" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span className="hidden 2xl:inline">
            {piiActive ? `Visible (${remainingPiiSec}s)` : 'Show IDs'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setNotificationDrawerOpen(true)}
          className="relative p-2 rounded-lg bg-surface hover:bg-panel-raised text-muted hover:text-fg border border-line transition-colors cursor-pointer shrink-0"
        >
          <Bell className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span className="sr-only">Notifications</span>
          {unreadNotifCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-tier-1 text-tier-1-fg font-bold text-xs flex items-center justify-center font-mono tabular-aml">
              {unreadNotifCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          aria-label="Toggle Dark / Light Theme"
          className="p-2 rounded-lg bg-surface hover:bg-panel-raised text-muted hover:text-fg border border-line transition-colors cursor-pointer shrink-0"
          title="Switch Light / Dark Mode"
        >
          {isClient && theme === 'light' ? (
            <Moon className="w-3.5 h-3.5 text-fg" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-tier-2" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setRoleModalOpen(true)}
          className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-surface hover:bg-panel-raised border border-line cursor-pointer transition-colors text-xs shrink-0"
        >
          <div className="w-6 h-6 rounded-full bg-accent text-accent-fg font-bold text-xs flex items-center justify-center shrink-0">
            {currentBanker.avatar}
          </div>
          <span className="font-medium text-fg hidden lg:inline truncate max-w-[120px]">
            {formatEnumLabel(currentBanker.role)}
          </span>
          <span className="sr-only">Switch Role</span>
          <ChevronDown className="w-3 h-3 text-muted shrink-0 hidden sm:block" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      <div aria-live="polite" className="sr-only">
        {notifications[0] ? `Latest compliance alert: ${notifications[0].title}` : ''}
      </div>
    </header>
  );
};
