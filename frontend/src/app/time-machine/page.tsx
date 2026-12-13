'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Clock, GitFork, Pause, Play, RotateCcw } from 'lucide-react';
import { useTwinStore } from '@/store/twin-store';
import { useAppStore } from '@/store/aml-store';
import { formatEnumLabel } from '@/lib/compliance/labels';
import { formatNativeMoney, formatSignedMoneyDelta } from '@/lib/i18n/money';
import { Badge, Button, KpiTile, PageHeader, SegmentedControl, Slider } from '@/components/ui';

export default function TransactionTimeMachinePage() {
  const { transactions, accounts } = useTwinStore();
  const { language } = useAppStore();
  const customerAccounts = useMemo(() => accounts.filter((a) => a.type !== 'INTERNAL_GL'), [accounts]);

  const sortedTxs = useMemo(
    () =>
      [...transactions].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      ),
    [transactions]
  );

  const [cursorIndex, setCursorIndex] = useState<number>(Math.max(1, sortedTxs.length));
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<'1' | '2' | '5'>('2');
  const [focusAccount, setFocusAccount] = useState<string>('BDM-0104-48291092');

  const safeMax = Math.max(1, sortedTxs.length);
  const boundedIndex = Math.min(safeMax, Math.max(1, cursorIndex));

  useEffect(() => {
    if (!isPlaying) return;
    const delay = speed === '5' ? 65 : speed === '2' ? 160 : 380;
    const timer = setInterval(() => {
      setCursorIndex((prev) => (prev >= safeMax ? 1 : prev + 1));
    }, delay);
    return () => clearInterval(timer);
  }, [isPlaying, speed, safeMax]);

  const sliceUpToNow = useMemo(() => sortedTxs.slice(0, boundedIndex), [sortedTxs, boundedIndex]);
  const activeTx = sliceUpToNow[sliceUpToNow.length - 1] || null;

  const accountTimeline = useMemo(() => {
    let netDeltaUsd = 0;
    let preAvgUsd = 0;
    let postAvgUsd = 0;
    const matching = sliceUpToNow.filter(
      (t) => t.sourceAccountId === focusAccount || t.destinationAccountId === focusAccount
    );
    for (const tx of matching) {
      if (tx.destinationAccountId === focusAccount) netDeltaUsd += tx.convertedAmountUsd;
      if (tx.sourceAccountId === focusAccount) netDeltaUsd -= tx.convertedAmountUsd;
    }
    const split = Math.max(1, Math.floor(matching.length / 2));
    const pre = matching.slice(0, split);
    const post = matching.slice(split);
    if (pre.length > 0) preAvgUsd = pre.reduce((s, t) => s + t.convertedAmountUsd, 0) / pre.length;
    if (post.length > 0) postAvgUsd = post.reduce((s, t) => s + t.convertedAmountUsd, 0) / post.length;
    return { matching, netDeltaUsd, preAvgUsd, postAvgUsd };
  }, [sliceUpToNow, focusAccount]);

  const alertsUpToCursor = useMemo(
    () => sliceUpToNow.filter((t) => t.decisionTier === 1 || t.decisionTier === 2),
    [sliceUpToNow]
  );

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Transaction Time Machine"
        subtitle="Deterministically replay stored ledger history to inspect exact balance changes, alerts, and behavioral shifts."
        badge={<Badge variant="accent" dot>Stored Event Replay ({sortedTxs.length} records)</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              icon={isPlaying ? Pause : Play}
              onClick={() => setIsPlaying((v) => !v)}
            >
              {isPlaying ? 'Pause Replay' : 'Replay History'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={RotateCcw}
              onClick={() => {
                setIsPlaying(false);
                setCursorIndex(1);
              }}
            >
              Rewind
            </Button>
            <SegmentedControl
              ariaLabel="Time machine playback speed"
              value={speed}
              onChange={setSpeed}
              options={[
                { value: '1', label: '1x' },
                { value: '2', label: '2x' },
                { value: '5', label: '5x' },
              ]}
            />
          </div>
        }
      />

      <div className="rounded-xl border border-line bg-panel p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-fg">
            <Clock className="w-4 h-4 text-accent" />
            <span>
              Event #{boundedIndex} of {safeMax} · Moment:{' '}
              {activeTx ? activeTx.timestamp.replace('T', ' ').slice(0, 19) + ' UTC' : 'Initial'}
            </span>
          </div>
          <Link href={`/graph?node=${encodeURIComponent(focusAccount)}`}>
            <Button variant="secondary" size="sm" icon={GitFork}>
              Inspect Flow Map
            </Button>
          </Link>
        </div>

        <Slider
          label="Historical Event Cursor"
          value={boundedIndex}
          onChange={(v) => {
            setIsPlaying(false);
            setCursorIndex(v);
          }}
          min={1}
          max={safeMax}
          unit=""
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 tabular-aml">
        <KpiTile
          title="Cumulative Volume at Cursor"
          value={formatNativeMoney(
            sliceUpToNow.reduce((s, t) => s + t.convertedAmountUsd, 0),
            'USD',
            language
          )}
        />
        <KpiTile title="Alerts Generated by Cursor" value={alertsUpToCursor.length} tone="tier-2" />
        <KpiTile
          title="Focus Account Net Flow"
          value={formatSignedMoneyDelta(accountTimeline.netDeltaUsd, 'USD', language)}
          helper={`${accountTimeline.matching.length} matching tx`}
        />
        <KpiTile
          title="Pre vs Post Ticket Avg"
          value={`${formatNativeMoney(accountTimeline.preAvgUsd, 'USD', language)} → ${formatNativeMoney(accountTimeline.postAvgUsd, 'USD', language)}`}
          tone={accountTimeline.postAvgUsd > accountTimeline.preAvgUsd * 1.5 ? 'tier-1' : 'tier-3'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
        <div className="lg:col-span-5 rounded-xl border border-line bg-panel p-4 space-y-3">
          <label className="block space-y-1">
            <span className="font-semibold text-fg">
              Track Account Balance Trajectory ({customerAccounts.length} Customer Accounts)
            </span>
            <select
              aria-label="Focus account for time machine"
              value={focusAccount}
              onChange={(e) => setFocusAccount(e.target.value)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-2.5 text-base text-fg font-mono"
            >
              {customerAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} ({formatNativeMoney(a.ledgerBalance, a.currency, language)})
                </option>
              ))}
            </select>
          </label>

          {activeTx && (
            <div className="rounded-lg border border-accent/40 bg-surface p-3 space-y-1">
              <div className="font-mono font-semibold text-accent">
                Active Event: {activeTx.id} · {formatEnumLabel(activeTx.rail)}
              </div>
              <div className="text-fg">
                {activeTx.sourceAccountId} → {activeTx.destinationAccountId}
              </div>
              <div className="text-muted font-mono tabular-aml">
                {formatNativeMoney(activeTx.convertedAmountUsd, 'USD', language)} · Status: {formatEnumLabel(activeTx.lifecycleState)}
              </div>
              <p className="text-muted pt-1 border-t border-line">{activeTx.explanationSummary}</p>
            </div>
          )}
        </div>

        <div
          tabIndex={0}
          aria-label="Reconstructed transaction timeline up to cursor"
          className="lg:col-span-7 rounded-xl border border-line bg-panel p-4 space-y-2 max-h-[380px] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <h2 className="text-sm font-semibold text-fg">
            Reconstructed Timeline up to Cursor ({sliceUpToNow.length} events)
          </h2>
          {sliceUpToNow
            .slice(-14)
            .reverse()
            .map((tx) => (
              <div
                key={tx.id}
                className="rounded-lg border border-line bg-surface px-3 py-2 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <span className="font-mono text-accent font-semibold">{tx.id}</span>
                  <span className="text-muted ml-2">
                    {tx.sourceAccountId} → {tx.destinationAccountId}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-fg">${tx.convertedAmountUsd.toFixed(2)}</span>
                  <Badge variant={tx.decisionTier === 1 ? 'critical' : tx.decisionTier === 2 ? 'review' : 'cleared'}>
                    Tier {tx.decisionTier}
                  </Badge>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
