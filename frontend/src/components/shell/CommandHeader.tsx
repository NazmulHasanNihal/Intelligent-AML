'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  ChevronDown,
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
import { useAppStore } from '@/store/aml-store';
import { JURISDICTIONS, JurisdictionCode } from '@/lib/compliance/jurisdictions';
import { useJurisdictionUrlSync } from '@/hooks/use-aml-url-sync';

export const CommandHeader: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const {
    currentBanker,
    setRoleModalOpen,
    isStreamRunning,
    toggleStreamRunning,
    streamSpeed,
    setStreamSpeed,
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
    <header className="w-full h-14 px-3 sm:px-4 border-b border-line bg-panel/95 backdrop-blur-md flex items-center justify-between gap-2 shrink-0 select-none max-w-full overflow-hidden">
      {/* Left: Mobile Drawer Trigger, Brand + v3.5, Engine Mode & Live Stream */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation drawer"
          className="md:hidden min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg border border-line bg-surface text-fg cursor-pointer"
        >
          <Menu className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <Link
          href="/"
          className="flex items-center gap-2 pr-2 sm:pr-3 border-r border-line cursor-pointer"
        >
          <div className="w-2 h-2 rounded-full bg-accent shrink-0" />
          <span className="font-semibold text-xs tracking-tight text-fg hidden sm:inline">
            Intelligent-AML
          </span>
          <span className="px-1.5 py-0.5 rounded text-xs font-mono text-muted bg-surface border border-line">
            v3.5
          </span>
        </Link>

        {/* Active BFF Engine Mode Pill */}
        <span
          className={`hidden xl:inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono border ${
            engineMode === 'fastapi-live'
              ? 'bg-tier3-emerald-bg text-tier-3 border-tier3-emerald-border'
              : 'bg-surface text-accent-2 border-line'
          }`}
          title="Active Backend Execution Mode (X-AML-Engine-Mode)"
        >
          {engineMode === 'fastapi-live' ? 'FASTAPI LIVE' : 'SERVERLESS DEMO'}
        </span>

        {/* Global Stream Control Pill */}
        <div className="flex items-center gap-1 bg-surface p-0.5 rounded-lg border border-line">
          <button
            type="button"
            onClick={toggleStreamRunning}
            className={`px-2 py-1 rounded text-xs font-mono font-medium cursor-pointer transition-colors flex items-center gap-1 shrink-0 ${
              isStreamRunning
                ? 'bg-tier3-emerald-bg text-tier-3'
                : 'bg-tier2-amber-bg text-tier-2'
            }`}
            title={isStreamRunning ? 'Pause Ingestion Stream' : 'Resume Ingestion Stream'}
          >
            <Zap className="w-3 h-3 shrink-0" strokeWidth={1.5} />
            <span>{isStreamRunning ? 'LIVE' : 'PAUSED'}</span>
          </button>

          {isStreamRunning && (
            <div className="hidden lg:flex items-center text-xs font-mono pr-1 text-muted">
              {([1, 2, 5] as const).map((speed) => (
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

      {/* Center: Command Palette Trigger */}
      <button
        type="button"
        onClick={() => setCommandPaletteOpen(true)}
        className="flex-1 max-w-xs px-3 py-1.5 rounded-lg bg-surface hover:bg-panel-raised border border-line text-xs text-muted items-center justify-between gap-2 cursor-pointer transition-colors hidden md:flex"
      >
        <div className="flex items-center gap-2 truncate">
          <Search className="w-3.5 h-3.5 text-muted shrink-0" strokeWidth={1.5} />
          <span className="font-mono text-xs truncate">Search alerts, BICs...</span>
        </div>
        <kbd className="px-1.5 py-0.5 rounded text-xs font-mono bg-panel border border-line text-muted shrink-0">
          ⌘K
        </kbd>
      </button>

      {/* Right: Jurisdiction, Connectors, Shortcuts, Currency, i18n, PII, Bell, Theme & Persona */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Dynamic Jurisdiction Switcher (nuqs URL-synced) */}
        <div className="hidden sm:flex items-center p-0.5 bg-surface rounded-lg border border-line text-xs font-mono">
          {(['BD_BFIU', 'US_FINCEN', 'EU_AMLA'] as JurisdictionCode[]).map((jCode) => {
            const jur = JURISDICTIONS[jCode];
            const isSelected = activeJurisdiction === jCode;

            return (
              <button
                key={jCode}
                type="button"
                onClick={() => updateJurisdiction(jCode)}
                className={`min-h-[26px] px-2 rounded transition-colors cursor-pointer inline-flex items-center justify-center ${
                  isSelected
                    ? 'bg-panel font-semibold text-accent border border-accent/30'
                    : 'text-muted hover:text-fg'
                }`}
                title={`${jur.name} (${jur.statutoryAct})`}
              >
                {jur.shortCode}
              </button>
            );
          })}
        </div>

        {/* Currency Switcher */}
        <button
          type="button"
          onClick={toggleDisplayCurrency}
          className="hidden lg:flex px-2 py-1 rounded-lg text-xs font-mono font-semibold bg-surface hover:bg-panel-raised text-accent border border-line transition-colors cursor-pointer items-center gap-1 tabular-aml"
          title="Toggle BDT / USD display currency"
        >
          <span>{displayCurrency === 'BDT' ? '৳ BDT' : '$ USD'}</span>
        </button>

        {/* Language Switcher (EN / BN) */}
        <button
          type="button"
          onClick={toggleLanguage}
          className="px-2 py-1 rounded-lg text-xs font-mono font-semibold bg-surface hover:bg-panel-raised text-fg border border-line transition-colors cursor-pointer flex items-center gap-1"
          title="Toggle English / Bangla"
        >
          <Globe className="w-3.5 h-3.5 text-accent-2" strokeWidth={1.5} aria-hidden="true" />
          <span>{language === 'en' ? 'EN' : 'বাং'}</span>
          <span className="sr-only">Toggle language</span>
        </button>

        {/* Connectors Hub Drawer Trigger */}
        <button
          type="button"
          onClick={() => setConnectorsOpen(true)}
          aria-label="Open Connectors Hub"
          title="Open Connectors Hub (Webhooks, Watchlists, Bulk CSV/JSON Import)"
          className="p-2 rounded-lg bg-surface hover:bg-panel-raised text-muted hover:text-fg border border-line transition-colors cursor-pointer hidden sm:inline-flex"
        >
          <PlugZap className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
        </button>

        {/* Keyboard Shortcuts Sheet Trigger */}
        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          aria-label="Open Keyboard Shortcuts"
          title="Keyboard Shortcuts (?)"
          className="p-2 rounded-lg bg-surface hover:bg-panel-raised text-muted hover:text-fg border border-line transition-colors cursor-pointer hidden lg:inline-flex"
        >
          <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        {/* Audited 60-Second PII Reveal Button */}
        <button
          type="button"
          onClick={() => (piiActive ? remaskPii() : void revealPii())}
          className={`px-2 py-1 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer tabular-aml ${
            piiActive
              ? 'bg-tier2-amber-bg text-tier-2 border-tier2-amber-border'
              : 'bg-surface text-fg border-line hover:bg-panel-raised'
          }`}
          title={
            piiActive
              ? `PII unmasked (${remainingPiiSec}s remaining)`
              : 'Reveal PII globally for 60 seconds (Audited to WORM Ledger)'
          }
        >
          {piiActive ? (
            <EyeOff className="w-3.5 h-3.5 text-tier-2" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Eye className="w-3.5 h-3.5 text-muted" strokeWidth={1.5} aria-hidden="true" />
          )}
          <span className="hidden xl:inline">
            {piiActive ? `PII (${remainingPiiSec}s)` : 'Reveal PII'}
          </span>
          <span className="sr-only">
            {piiActive ? 'Re-mask PII immediately' : 'Reveal PII for 60 seconds (Audited)'}
          </span>
        </button>

        {/* Operational Notification Bell */}
        <button
          type="button"
          onClick={() => setNotificationDrawerOpen(true)}
          className="relative p-2 rounded-lg bg-surface hover:bg-panel-raised text-muted hover:text-fg border border-line transition-colors cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
          <span className="sr-only">Open Operational Notifications</span>
          {unreadNotifCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-tier-1 text-tier-1-fg font-bold text-xs flex items-center justify-center font-mono tabular-aml">
              {unreadNotifCount}
            </span>
          )}
        </button>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          aria-label="Toggle Night Ledger Dark or Federal Paper Light Theme"
          className="p-2 rounded-lg bg-surface hover:bg-panel-raised text-muted hover:text-fg border border-line transition-colors cursor-pointer"
          title="Toggle Dark / Light Theme"
        >
          {isClient && theme === 'light' ? (
            <Moon className="w-3.5 h-3.5 text-fg" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-tier-2" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>

        {/* Officer Persona Switcher */}
        <button
          type="button"
          onClick={() => setRoleModalOpen(true)}
          className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-surface hover:bg-panel-raised border border-line cursor-pointer transition-colors text-xs font-mono shrink-0"
        >
          <div className="w-5 h-5 rounded-full bg-accent/20 border border-accent/40 text-accent font-bold text-xs flex items-center justify-center shrink-0">
            {currentBanker.avatar}
          </div>
          <span className="font-semibold text-fg hidden sm:inline truncate max-w-[100px]">
            {currentBanker.role}
          </span>
          <span className="sr-only">Switch Officer Persona</span>
          <ChevronDown className="w-3 h-3 text-muted shrink-0" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
};
