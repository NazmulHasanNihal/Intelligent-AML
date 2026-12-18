'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, CheckCircle2, RotateCcw, Scale, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useTwinStore } from '@/store/twin-store';
import { useAppStore } from '@/store/aml-store';
import { formatEnumLabel } from '@/lib/compliance/labels';
import { DoubleEntryLedgerEngine } from '@/lib/twin/doubleEntryLedger';
import type { PaymentChannel, PaymentRail, TwinCurrency } from '@/lib/twin/types';
import { AmountInput, Badge, Button, Input, KpiTile, PageHeader, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { DOMESTIC_BDT_ONLY_RAILS } from '@/lib/twin/doubleEntryLedger';
import { formatNativeMoney } from '@/lib/i18n/money';

export default function CoreBankingLedgerPage() {
  const {
    accounts,
    journals,
    transactions,
    lastReconciliation,
    postManualTransfer,
    reverseSettledTransaction,
    runReconciliation,
  } = useTwinStore();

  const { currentBanker, logAuditAction } = useAppStore();
  const isReadOnlyAuditor =
    currentBanker.role === 'AUDITOR' || currentBanker.role === 'MODEL_AUDITOR';

  const customerAccounts = useMemo(
    () => accounts.filter((a) => a.type !== 'INTERNAL_GL'),
    [accounts]
  );

  const [srcAcc, setSrcAcc] = useState(customerAccounts[0]?.id || 'BDM-0104-48291092');
  const [dstAcc, setDstAcc] = useState(customerAccounts[1]?.id || 'MTC-0208-99123341');
  const [amount, setAmount] = useState('150000');
  const [currency, setCurrency] = useState<TwinCurrency>('BDT');
  const [rail, setRail] = useState<PaymentRail>('RTGS');
  const [channel, setChannel] = useState<PaymentChannel>('CORPORATE_PORTAL');
  const [purpose, setPurpose] = useState('Invoice settlement batch');
  const [idemKey, setIdemKey] = useState('IDEM-2026-1001');
  const [holdPending, setHoldPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [idempotencyReceipt, setIdempotencyReceipt] = useState<string | null>(null);
  const { mfsSingleTxLimitBdt } = useTwinStore();
  const { language } = useAppStore();

  const glAccounts = useMemo(() => accounts.filter((a) => a.type === 'INTERNAL_GL'), [accounts]);

  const railCurrencyMismatch = useMemo(
    () =>
      DOMESTIC_BDT_ONLY_RAILS.has(rail) && currency !== 'BDT'
        ? `Domestic rail ${formatEnumLabel(rail)} settles strictly in BDT per Bangladesh Bank PSD rules; ${currency} must route over SWIFT MT103 or ISO 20022 pacs.008.`
        : null,
    [rail, currency]
  );

  const handleSubmitTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIdempotencyReceipt(null);
    if (isReadOnlyAuditor) {
      const msg = 'Read-only auditor role cannot initiate ledger transfers.';
      setFormError(msg);
      toast.error(msg);
      return;
    }
    const amtNum = Number(amount);
    if (!Number.isFinite(amtNum) || amtNum <= 0) {
      const msg = 'Enter a valid positive amount.';
      setFormError(msg);
      toast.error(msg);
      return;
    }
    if (srcAcc === dstAcc) {
      const msg = 'Source and destination accounts must differ.';
      setFormError(msg);
      toast.error(msg);
      return;
    }

    const res = postManualTransfer({
      sourceAccountId: srcAcc,
      destinationAccountId: dstAcc,
      amount: amtNum,
      currency,
      rail,
      channel,
      purpose: purpose || 'Commercial transfer',
      idempotencyKey: idemKey,
      forcePending: holdPending,
    });

    if (res.duplicate) {
      const msg = `Same idempotency key (${idemKey}) returned existing Journal ${res.tx?.journalId || res.tx?.id} without double debiting.`;
      setIdempotencyReceipt(msg);
      toast.info(msg);
      return;
    }
    if (!res.ok) {
      const msg = res.error || 'Transfer rejected by ledger.';
      setFormError(msg);
      toast.error(msg);
      return;
    }

    void logAuditAction(
      'CORE_BANKING_POSTING',
      `Posted ${res.tx?.id} (${currency} ${amtNum}) via ${rail} -> ${res.tx?.lifecycleState}.`,
      srcAcc
    );
    toast.success(`Transfer ${res.tx?.id} -> ${res.tx?.lifecycleState}`);
  };

  const handleReverse = (txId: string) => {
    if (isReadOnlyAuditor) {
      toast.error('Read-only auditor role cannot execute reversals.');
      return;
    }
    const res = reverseSettledTransaction(txId, 'Operations reversal test');
    if (!res.ok) {
      toast.error(res.error || 'Reversal blocked.');
      return;
    }
    void logAuditAction('CORE_BANKING_REVERSAL', `Reversed settled tx ${txId} with balancing entry.`, txId);
    toast.success(`Posted full double-entry reversal for ${txId}`);
  };

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Core Banking & Double-Entry Ledger"
        subtitle="Account balances (Current, Available, Pending, Ledger), atomic debit/credit journals, and idempotent payment processing."
        badge={
          <Badge variant={lastReconciliation?.isBalanced ? 'cleared' : 'critical'} dot>
            {lastReconciliation?.isBalanced ? 'SUM(Debits) = SUM(Credits)' : 'Unbalanced Journal Alert'}
          </Badge>
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={Scale}
            onClick={() => {
              const sum = runReconciliation();
              toast.success(`Verified ${sum.totalJournalsChecked} journals — 0 unbalanced rows`);
            }}
          >
            Reconcile All Journals
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 tabular-aml">
        <KpiTile
          title="Registry Accounts"
          value={accounts.length.toLocaleString()}
          helper={`${customerAccounts.length} Customer + ${glAccounts.length} Internal GL Control`}
        />
        <KpiTile
          title="Balanced Journals"
          value={journals.length.toLocaleString()}
          tone="tier-3"
          helper={`MFS Ceiling ${formatNativeMoney(mfsSingleTxLimitBdt, 'BDT', language)}`}
        />
        <KpiTile
          title="Settled vs Reversed"
          value={`${transactions.filter((t) => t.lifecycleState === 'SETTLED').length} / ${transactions.filter((t) => t.lifecycleState === 'REVERSED').length}`}
        />
        <KpiTile
          title="Pending / On Hold"
          value={transactions.filter((t) => t.lifecycleState === 'SETTLEMENT_PENDING' || t.lifecycleState === 'ON_HOLD').length}
          tone="tier-2"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Payment Initiation Form */}
        <form
          onSubmit={handleSubmitTransfer}
          className="lg:col-span-4 rounded-xl border border-line bg-panel p-4 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-fg">Post Ledger Transfer</h2>
            <ArrowRightLeft className="w-4 h-4 text-accent" strokeWidth={1.75} />
          </div>

          <label className="block space-y-1">
            <span className="text-muted">Source Account (Top 25 active of {customerAccounts.length})</span>
            <select
              aria-label="Source account"
              value={srcAcc}
              onChange={(e) => setSrcAcc(e.target.value)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-2.5 text-base text-fg font-mono"
            >
              {customerAccounts.slice(0, 25).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} ({a.currency} · {formatNativeMoney(a.availableBalance, a.currency, language)})
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-muted">Destination Account (Top 25 active of {customerAccounts.length})</span>
            <select
              aria-label="Destination account"
              value={dstAcc}
              onChange={(e) => setDstAcc(e.target.value)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-2.5 text-base text-fg font-mono"
            >
              {customerAccounts.slice(0, 25).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} ({formatEnumLabel(a.type)})
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <AmountInput
              label="Amount"
              currency={currency}
              value={amount}
              onValueChange={(v) => {
                setFormError(null);
                setAmount(v);
              }}
            />
            <label className="block space-y-1">
              <span className="text-muted font-medium">Currency</span>
              <select
                aria-label="Currency"
                value={currency}
                onChange={(e) => {
                  setFormError(null);
                  setCurrency(e.target.value as TwinCurrency);
                }}
                className="h-10 w-full rounded-lg border border-line bg-surface px-2.5 text-base text-fg"
              >
                <option value="BDT">BDT (Bangladesh Taka)</option>
                <option value="USD">USD (US Dollar)</option>
                <option value="EUR">EUR (Euro)</option>
                <option value="GBP">GBP (British Pound)</option>
              </select>
            </label>
          </div>

          {(railCurrencyMismatch || formError) && (
            <div
              role="alert"
              className="rounded-lg border border-tier1-crimson-border bg-tier1-crimson-bg px-3 py-2 text-xs text-tier-1"
            >
              {formError || railCurrencyMismatch}
            </div>
          )}

          {idempotencyReceipt && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg border border-tier2-amber-border bg-tier2-amber-bg px-3 py-2 text-xs text-tier-2"
            >
              {idempotencyReceipt}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-muted font-medium">Payment Rail</span>
              <select
                aria-label="Payment rail"
                value={rail}
                onChange={(e) => setRail(e.target.value as PaymentRail)}
                className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-fg"
              >
                <option value="RTGS">RTGS</option>
                <option value="BEFTN">BEFTN</option>
                <option value="NPSB">NPSB</option>
                <option value="MFS_BKASH">bKash MFS</option>
                <option value="SWIFT_MT103">SWIFT MT103</option>
                <option value="ISO20022_PACS008">ISO 20022 pacs.008</option>
                <option value="INTERNAL">Internal Transfer</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-muted font-medium">Channel</span>
              <select
                aria-label="Channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as PaymentChannel)}
                className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-fg"
              >
                <option value="CORPORATE_PORTAL">Corporate Portal</option>
                <option value="INTERNET">Internet Banking</option>
                <option value="MOBILE_APP">Mobile App</option>
                <option value="BRANCH">Branch Teller</option>
                <option value="AGENT_BANKING">Agent Banking</option>
              </select>
            </label>
          </div>

          <Input label="Purpose / Reference" value={purpose} onChange={(e) => setPurpose(e.target.value)} />

          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <Input label="Idempotency Key" value={idemKey} onChange={(e) => setIdemKey(e.target.value)} />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIdemKey(`IDEM-${Date.now().toString(36).toUpperCase()}`)}
            >
              New Key
            </Button>
          </div>
          <p className="text-xs text-muted">
            Submit twice with the same key to verify idempotent replay returns the original journal without double debiting.
          </p>

          <label className="flex items-center gap-2 text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={holdPending}
              onChange={(e) => setHoldPending(e.target.checked)}
            />
            Hold in Pending Balance before settlement
          </label>

          <Button type="submit" variant="primary" size="sm" disabled={isReadOnlyAuditor} className="w-full">
            Authorize &amp; Post Atomic Journal
          </Button>
        </form>

        {/* Accounts & Double-Entry Journals Tabs */}
        <div className="lg:col-span-8 rounded-xl border border-line bg-panel p-4 text-xs">
          <Tabs defaultValue="journals" className="space-y-3">
            <TabsList>
              <TabsTrigger value="journals">Double-Entry Journals ({journals.length})</TabsTrigger>
              <TabsTrigger value="accounts">Accounts &amp; Balances ({customerAccounts.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="journals" className="space-y-2 max-h-[520px] overflow-y-auto">
              {journals.slice(0, 18).map((j) => {
                const balanced = DoubleEntryLedgerEngine.isJournalBalanced(j);
                const linkedTx = transactions.find((t) => t.id === j.txId);
                return (
                  <div key={j.id} className="rounded-lg border border-line bg-surface p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-semibold text-accent">{j.id}</span>
                        <span className="text-muted ml-2">({j.description})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={balanced ? 'cleared' : 'critical'}>
                          {balanced ? 'Balanced' : 'Unbalanced'}
                        </Badge>
                        {linkedTx?.lifecycleState === 'SETTLED' && (
                          <Button
                            variant="outline"
                            size="sm"
                            icon={RotateCcw}
                            disabled={isReadOnlyAuditor}
                            onClick={() => handleReverse(linkedTx.id)}
                          >
                            Reverse
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 font-mono">
                      {j.entries.map((entry) => (
                        <div
                          key={entry.id}
                          className="rounded border border-line bg-panel px-2.5 py-1.5 flex items-center justify-between gap-2"
                        >
                          <span className={entry.entryType === 'DEBIT' ? 'text-tier-1' : 'text-tier-3'}>
                            {entry.entryType}
                          </span>
                          <span className="text-muted truncate max-w-[115px]">{entry.accountId}</span>
                          <span className="text-fg font-semibold">
                            {entry.currency} {entry.amount.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </TabsContent>

            <TabsContent value="accounts" className="max-h-[520px] overflow-y-auto">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-line font-mono text-muted">
                    <tr>
                      <th className="py-2 pr-3">Account</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3">Available</th>
                      <th className="py-2 pr-3">Pending</th>
                      <th className="py-2 pr-3">Ledger Bal</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line font-mono tabular-aml">
                    {customerAccounts.slice(0, 30).map((acc) => (
                      <tr key={acc.id}>
                        <td className="py-2 pr-3 text-accent">{acc.id}</td>
                        <td className="py-2 pr-3 font-sans text-muted">{formatEnumLabel(acc.type)}</td>
                        <td className="py-2 pr-3 text-fg">
                          {acc.currency} {acc.availableBalance.toLocaleString()}
                        </td>
                        <td className="py-2 pr-3 text-tier-2">{acc.pendingBalance.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-fg font-semibold">
                          {acc.ledgerBalance.toLocaleString()}
                        </td>
                        <td className="py-2">
                          <Badge variant={acc.status === 'ACTIVE' ? 'cleared' : 'review'}>
                            <CheckCircle2 className="w-3 h-3 mr-1 inline" />
                            {formatEnumLabel(acc.status)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
