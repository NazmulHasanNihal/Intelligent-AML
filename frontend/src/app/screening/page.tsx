'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Lock,
  Search,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/aml-store';
import { formatEnumLabel } from '@/lib/compliance/labels';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  PageHeader,
  PiiText,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ResizableWorkspace,
  SegmentedControl,
} from '@/components/ui';

export default function SanctionsScreeningPage() {
  const {
    screeningRecords,
    dispositionScreening,
    addScreeningSearch,
    freezeAccount,
    setFourEyesModalOpen,
    logAuditAction,
  } = useAppStore();

  const [filter, setFilter] = useState<
    'ALL' | 'PENDING_REVIEW' | 'ESCALATED_RFI' | 'CONFIRMED_TRUE_HIT' | 'DISMISSED_FALSE_POSITIVE'
  >('ALL');
  const [selectedId, setSelectedId] = useState<string>(screeningRecords[0]?.id || '');
  const [adHocName, setAdHocName] = useState('');
  const [adHocCountry, setAdHocCountry] = useState('United Arab Emirates');
  const [isSearching, setIsSearching] = useState(false);

  const counts = useMemo(
    () => ({
      ALL: screeningRecords.length,
      PENDING_REVIEW: screeningRecords.filter((r) => r.disposition === 'PENDING_REVIEW').length,
      ESCALATED_RFI: screeningRecords.filter((r) => r.disposition === 'ESCALATED_RFI').length,
      CONFIRMED_TRUE_HIT: screeningRecords.filter((r) => r.disposition === 'CONFIRMED_TRUE_HIT').length,
      DISMISSED_FALSE_POSITIVE: screeningRecords.filter(
        (r) => r.disposition === 'DISMISSED_FALSE_POSITIVE'
      ).length,
    }),
    [screeningRecords]
  );

  const filtered = useMemo(() => {
    if (filter === 'ALL') return screeningRecords;
    return screeningRecords.filter((r) => r.disposition === filter);
  }, [screeningRecords, filter]);

  const selected = useMemo(
    () => screeningRecords.find((r) => r.id === selectedId) || filtered[0] || null,
    [screeningRecords, filtered, selectedId]
  );

  const handleAdHocScreen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adHocName.trim()) return;
    setIsSearching(true);
    try {
      const rec = addScreeningSearch(adHocName.trim(), 'ADHOC-SCREEN', adHocCountry);
      setSelectedId(rec.id);
      await logAuditAction(
        'ADHOC_WATCHLIST_SCREEN',
        `Screened candidate "${adHocName.trim()}" across OFAC/UN/EU/UK HMT/BFIU PEP lists (${rec.matchScore}%).`,
        rec.id
      );
      toast.info('Screening Complete', {
        description: `${rec.screenedName}: ${rec.matchScore}% match (${rec.disposition})`,
      });
      setAdHocName('');
    } finally {
      setIsSearching(false);
    }
  };

  const handleDisposition = async (
    id: string,
    disp: 'CONFIRMED_TRUE_HIT' | 'DISMISSED_FALSE_POSITIVE'
  ) => {
    dispositionScreening(id, disp);
    await logAuditAction(
      `SCREENING_${disp}`,
      `Screening record ${id} dispositioned as ${disp}.`,
      id
    );
  };

  const leftPane = (
    <div className="space-y-4">
      <form onSubmit={handleAdHocScreen} className="rounded-xl bg-surface border border-line p-3 space-y-2.5">
        <span className="text-xs font-semibold text-fg block">Ad-Hoc Multi-Bureau Screening</span>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <div className="sm:col-span-2">
            <Input
              aria-label="Entity or person name"
              placeholder="Screen entity or PEP name (e.g. Coral Dunes Commodities)..."
              value={adHocName}
              onChange={(e) => setAdHocName(e.target.value)}
            />
          </div>
          <select
            aria-label="Country or jurisdiction"
            value={adHocCountry}
            onChange={(e) => setAdHocCountry(e.target.value)}
            className="h-9 rounded-lg bg-panel border border-line px-2.5 text-xs text-fg"
          >
            <option value="United Arab Emirates">UAE / Dubai</option>
            <option value="Bangladesh">Bangladesh</option>
            <option value="Singapore">Singapore</option>
            <option value="Cayman Islands">Cayman Islands</option>
            <option value="United Kingdom">United Kingdom</option>
            <option value="Global">Global Lists</option>
          </select>
          <Button type="submit" variant="primary" size="md" icon={Search} loading={isSearching}>
            Screen Name
          </Button>
        </div>
      </form>

      <SegmentedControl
        ariaLabel="Filter screening queue"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'ALL', label: `All (${counts.ALL})` },
          { value: 'PENDING_REVIEW', label: `Pending (${counts.PENDING_REVIEW})` },
          { value: 'ESCALATED_RFI', label: `Escalated (${counts.ESCALATED_RFI})` },
          { value: 'CONFIRMED_TRUE_HIT', label: `True Hit (${counts.CONFIRMED_TRUE_HIT})` },
          { value: 'DISMISSED_FALSE_POSITIVE', label: `Cleared (${counts.DISMISSED_FALSE_POSITIVE})` },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState title="No Screening Hits" description="No watchlist matches in this view." />
      ) : (
        <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
          {filtered.map((rec) => {
            const active = selected?.id === rec.id;
            return (
              <button
                key={rec.id}
                type="button"
                onClick={() => setSelectedId(rec.id)}
                className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                  active
                    ? 'bg-panel border-accent ring-1 ring-accent/30'
                    : 'bg-surface border-line hover:bg-panel-raised'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-fg truncate">
                    {rec.screenedName}
                  </span>
                  <Badge
                    variant={
                      rec.disposition === 'CONFIRMED_TRUE_HIT'
                        ? 'critical'
                        : rec.disposition === 'PENDING_REVIEW'
                          ? 'review'
                          : 'cleared'
                    }
                  >
                    {rec.matchScore.toFixed(1)}%
                  </Badge>
                </div>
                <div className="text-xs text-muted mt-1 flex items-center justify-between gap-2">
                  <span className="truncate">{rec.watchlistSource}</span>
                  <span className="text-xs">{formatEnumLabel(rec.disposition)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const rightPane = selected ? (
    <div className="space-y-4 text-xs">
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-line">
        <div>
          <span className="font-mono text-muted">{selected.id}</span>
          <h2 className="text-base font-semibold text-fg mt-0.5">{selected.screenedName}</h2>
          <p className="text-muted mt-0.5">
            Matched: <strong className="text-fg">{selected.matchedEntity}</strong>
          </p>
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" icon={HelpCircle}>
              Match Details
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 space-y-2 text-xs">
            <div className="font-semibold text-fg">Why This Name Matched</div>
            <div className="space-y-1 tabular-aml text-muted">
              <div className="flex justify-between">
                <span>Spelling Match:</span>
                <span className="font-mono text-fg">{selected.algorithmBreakdown?.jaroWinklerScore ?? selected.matchScore}%</span>
              </div>
              <div className="flex justify-between">
                <span>Word Overlap:</span>
                <span className="font-mono text-fg">{selected.algorithmBreakdown?.tokenSetScore ?? selected.matchScore}%</span>
              </div>
              <div className="flex justify-between">
                <span>Sound Match:</span>
                <span className="font-mono text-fg">{selected.algorithmBreakdown?.phoneticScore ?? 88}%</span>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono tabular-aml">
        <div className="rounded-lg bg-panel border border-line p-3">
          <span className="text-muted block">Composite Score</span>
          <span className="text-xl font-semibold text-tier-1">
            {selected.matchScore.toFixed(1)}%
          </span>
        </div>
        <div className="rounded-lg bg-panel border border-line p-3">
          <span className="text-muted block">Watchlist Feed</span>
          <span className="text-xs font-semibold text-fg">{selected.watchlistSource}</span>
        </div>
        <div className="rounded-lg bg-panel border border-line p-3">
          <span className="text-muted block">Account</span>
          <PiiText value={selected.screenedAccount} type="account" />
        </div>
      </div>

      <div className="rounded-xl bg-panel border border-line p-3.5 space-y-2">
        <span className="font-semibold text-fg block">Token Overlap Diff</span>
        <div className="flex flex-wrap gap-1.5">
          {selected.tokenDiffs.screenedTokens.map((tok, i) => {
            const common = selected.tokenDiffs.commonTokens.includes(tok);
            return (
              <span
                key={`${tok}-${i}`}
                className={`px-2 py-0.5 rounded font-mono text-xs border ${
                  common
                    ? 'bg-tier1-crimson-bg text-tier-1 border-tier1-crimson-border font-semibold'
                    : 'bg-surface text-muted border-line'
                }`}
              >
                {tok}
              </span>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
        <Button
          variant="danger"
          size="sm"
          icon={Lock}
          onClick={() => {
            void handleDisposition(selected.id, 'CONFIRMED_TRUE_HIT');
            setFourEyesModalOpen(true, {
              actionType: 'SANCTIONS_INTERDICTION',
              actionTitle: `True Match Freeze: ${selected.screenedName}`,
              targetId: selected.screenedAccount,
              onApproved: () => {
                void freezeAccount(
                  selected.screenedAccount,
                  `Watchlist match confirmed on ${selected.id} (${selected.matchedEntity})`
                );
              },
            });
          }}
        >
          True Match / Escalate (4-Eyes)
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon={CheckCircle2}
          onClick={() => void handleDisposition(selected.id, 'DISMISSED_FALSE_POSITIVE')}
        >
          Dismiss False Positive
        </Button>
      </div>
    </div>
  ) : (
    <EmptyState title="Select a Record" description="Choose a screening hit to inspect fuzzy scores." />
  );

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Sanctions & Watchlist Screening"
        subtitle="Check names against global sanctions and PEP watchlists."
        badge={<Badge variant="accent" dot>5 Watchlists</Badge>}
      />

      <ResizableWorkspace
        storageKey="screening_split"
        leftPane={leftPane}
        rightPane={rightPane}
        rightTitle="Match Details"
      />
    </div>
  );
}
