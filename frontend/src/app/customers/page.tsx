'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  FileText,
  GitFork,
  MailQuestion,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/aml-store';
import { useTwinStore } from '@/store/twin-store';
import { formatEnumLabel, getKycExpiryInfo } from '@/lib/compliance/labels';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  EmptyState,
  FileDropzone,
  PageHeader,
  PiiText,
  SegmentedControl,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type IngestedEvidenceFile,
} from '@/components/ui';

function CustomerDirectoryInner() {
  const searchParams = useSearchParams();
  const {
    customers,
    alerts,
    screeningRecords,
    updateCustomerRiskRating,
    triggerEddRefresh,
    setFourEyesModalOpen,
  } = useAppStore();

  const { accounts: twinAccounts } = useTwinStore();
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'HIGH_EDD' | 'MEDIUM' | 'LOW'>('ALL');
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [newRating, setNewRating] = useState<'HIGH_EDD' | 'MEDIUM' | 'LOW'>('HIGH_EDD');
  const [ratingMemo, setRatingMemo] = useState('');
  const [kycFiles, setKycFiles] = useState<IngestedEvidenceFile[]>([]);

  useEffect(() => {
    const qId = searchParams?.get('customerId');
    if (qId && customers.some((c) => c.id === qId)) {
      setSelectedCustomerId(qId);
    }
  }, [searchParams, customers]);

  const filteredCustomers = useMemo(() => {
    return customers.filter((cust) => {
      const matchesRisk = riskFilter === 'ALL' || cust.riskRating === riskFilter;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        cust.name.toLowerCase().includes(q) ||
        cust.id.toLowerCase().includes(q) ||
        cust.accountNumber.toLowerCase().includes(q);
      return matchesRisk && matchesSearch;
    });
  }, [customers, riskFilter, searchQuery]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || filteredCustomers[0] || null,
    [customers, filteredCustomers, selectedCustomerId]
  );

  const customerAlerts = useMemo(() => {
    if (!selectedCustomer) return [];
    return alerts.filter((a) => a.account === selectedCustomer.accountNumber).slice(0, 10);
  }, [alerts, selectedCustomer]);

  const handleUpdateRating = () => {
    if (!selectedCustomer) return;
    updateCustomerRiskRating(
      selectedCustomer.id,
      newRating,
      ratingMemo || 'Supervisory risk re-assessment.'
    );
    setRatingModalOpen(false);
    setRatingMemo('');
  };

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Customer Profiles"
        subtitle="Account ownership, KYC expiry dates, and expected vs. actual monthly volume."
        badge={<Badge variant="accent" dot>{customers.length} Customers</Badge>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Searchable Customer List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SegmentedControl
              ariaLabel="Filter customers by risk rating"
              value={riskFilter}
              onChange={setRiskFilter}
              options={[
                { value: 'ALL', label: 'All' },
                { value: 'HIGH_EDD', label: 'High EDD' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'LOW', label: 'Low' },
              ]}
            />
            <div className="relative flex-1 min-w-[160px]">
              <Search
                className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2"
                strokeWidth={1.5}
              />
              <input
                type="search"
                placeholder="Search entity or account..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-lg border border-line bg-panel pl-8 pr-3 text-xs text-fg placeholder:text-muted"
              />
            </div>
          </div>

          {filteredCustomers.length === 0 ? (
            <EmptyState
              title="No Customers Found"
              description="No KYC records match your filter."
              actionLabel="Reset Filter"
              onAction={() => {
                setRiskFilter('ALL');
                setSearchQuery('');
              }}
            />
          ) : (
            <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
              {filteredCustomers.map((cust) => {
                const isSelected = selectedCustomer?.id === cust.id;
                const variancePct =
                  ((cust.actualMonthlyTurnoverUsd - cust.declaredMonthlyTurnoverUsd) /
                    Math.max(1, cust.declaredMonthlyTurnoverUsd)) *
                  100;
                return (
                  <button
                    key={cust.id}
                    type="button"
                    onClick={() => setSelectedCustomerId(cust.id)}
                    className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-panel border-accent ring-1 ring-accent/30'
                        : 'bg-panel border-line hover:bg-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-fg truncate">{cust.name}</span>
                      <Badge
                        variant={
                          cust.riskRating === 'HIGH_EDD' || cust.riskRating === 'PROHIBITED'
                            ? 'critical'
                            : cust.riskRating === 'MEDIUM'
                              ? 'review'
                              : 'cleared'
                        }
                      >
                        {formatEnumLabel(cust.riskRating)}
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-muted font-mono tabular-aml">
                      <span>{cust.type}</span>
                      <span className={variancePct > 50 ? 'text-tier-1 font-semibold' : 'text-tier-3'}>
                        {variancePct > 0 ? `+${variancePct.toFixed(0)}%` : `${variancePct.toFixed(0)}%`} Variance
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Tabbed 360° Dossier */}
        <div className="lg:col-span-7 rounded-xl bg-panel border border-line p-5">
          {selectedCustomer ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-line">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-semibold text-fg">{selectedCustomer.name}</h2>
                    <Badge
                      variant={
                        selectedCustomer.accountStatus === 'FROZEN' || selectedCustomer.accountStatus === 'DEBIT_HOLD'
                          ? 'critical'
                          : 'cleared'
                      }
                      dot
                    >
                      {formatEnumLabel(selectedCustomer.accountStatus)}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted mt-1 flex flex-wrap items-center gap-x-2">
                    <PiiText value={selectedCustomer.accountNumber} type="account" />
                    <span>•</span>
                    <span className="font-mono tabular-aml">
                      KYC: {getKycExpiryInfo(selectedCustomer.nextReviewDate).detail} ({selectedCustomer.nextReviewDate})
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={RefreshCw}
                    onClick={() => triggerEddRefresh(selectedCustomer.id)}
                  >
                    Refresh EDD
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={SlidersHorizontal}
                    onClick={() => {
                      setNewRating(
                        selectedCustomer.riskRating === 'LOW'
                          ? 'LOW'
                          : selectedCustomer.riskRating === 'MEDIUM'
                            ? 'MEDIUM'
                            : 'HIGH_EDD'
                      );
                      setRatingModalOpen(true);
                    }}
                  >
                    Risk Rating
                  </Button>
                </div>
              </div>

              <Tabs defaultValue="overview">
                <TabsList className="w-full overflow-x-auto">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="accounts">Accounts</TabsTrigger>
                  <TabsTrigger value="alerts">Alerts ({customerAlerts.length})</TabsTrigger>
                  <TabsTrigger value="network">Network</TabsTrigger>
                  <TabsTrigger value="documents">Documents</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
                    <div className="rounded-lg bg-surface border border-line p-3">
                      <span className="text-muted block">Registration</span>
                      <span className="font-semibold text-fg mt-0.5 block">
                        {selectedCustomer.registrationNo}
                      </span>
                    </div>
                    <div className="rounded-lg bg-surface border border-line p-3">
                      <span className="text-muted block">NID / TIN</span>
                      <PiiText value={selectedCustomer.actualNidTin} type="id" className="mt-0.5" />
                    </div>
                    <div className="rounded-lg bg-surface border border-line p-3">
                      <span className="text-muted block">KYC Status</span>
                      <span className="font-semibold text-accent mt-0.5 block">
                        {getKycExpiryInfo(selectedCustomer.nextReviewDate).label}
                      </span>
                    </div>
                  </div>

                  {/* Declared vs Actual Monthly Turnover Variance */}
                  <div className="rounded-xl bg-surface border border-line p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-fg">
                        Declared vs. Actual Monthly Turnover
                      </span>
                      <span className="font-mono text-tier-1 font-semibold tabular-aml">
                        {selectedCustomer.turnoverVarianceMultiplier.toFixed(1)}x Declared
                      </span>
                    </div>

                    <div className="flex items-center justify-between font-mono tabular-aml">
                      <span className="text-muted">
                        Declared: ${selectedCustomer.declaredMonthlyTurnoverUsd.toLocaleString()}
                      </span>
                      <span className="text-fg font-semibold">
                        Actual: ${selectedCustomer.actualMonthlyTurnoverUsd.toLocaleString()}
                      </span>
                    </div>

                    <div className="h-3 w-full rounded-full bg-panel overflow-hidden flex border border-line">
                      <div
                        className="bg-accent-2 h-full"
                        style={{
                          width: `${Math.min(
                            100,
                            (selectedCustomer.declaredMonthlyTurnoverUsd /
                              Math.max(1, selectedCustomer.actualMonthlyTurnoverUsd)) *
                              100
                          )}%`,
                        }}
                      />
                      <div className="bg-tier-1 h-full flex-1" />
                    </div>
                  </div>

                  {/* UBO Hierarchy */}
                  <div className="space-y-2">
                    <span className="font-semibold text-fg block">
                      Ultimate Beneficial Ownership (UBO)
                    </span>
                    {selectedCustomer.uboHierarchy.map((owner, idx) => {
                      const unresolvedPep =
                        owner.pepStatus &&
                        screeningRecords.some(
                          (s) =>
                            s.screenedName.toLowerCase() === owner.name.toLowerCase() &&
                            (s.disposition === 'ESCALATED_RFI' || s.disposition === 'PENDING_REVIEW')
                        );
                      return (
                        <div
                          key={idx}
                          className="rounded-lg bg-surface border border-line p-3 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold text-fg">{owner.name}</div>
                            <div className="text-muted font-mono flex flex-wrap items-center gap-2">
                              <span>{owner.jurisdiction}</span>
                              <span>·</span>
                              {owner.entityRiskFlag ? (
                                <span className="text-tier-1 font-semibold">{owner.entityRiskFlag}</span>
                              ) : unresolvedPep ? (
                                <span className="text-tier-2 font-semibold">PEP match pending review</span>
                              ) : (
                                <span>{owner.pepStatus ? 'PEP' : 'Non-PEP'}</span>
                              )}
                            </div>
                          </div>
                          <span className="font-mono font-semibold text-accent tabular-aml shrink-0">
                            {owner.shareholdingPct}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </TabsContent>

                <TabsContent value="accounts" className="space-y-2.5 text-xs">
                  <div className="rounded-lg bg-surface border border-line p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-fg block">Primary Clearing Account</span>
                      <PiiText value={selectedCustomer.accountNumber} type="account" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={selectedCustomer.accountStatus === 'FROZEN' ? 'critical' : 'cleared'}>
                        {formatEnumLabel(selectedCustomer.accountStatus)}
                      </Badge>
                      <Link href="/core-banking">
                        <Button variant="outline" size="sm">
                          Inspect Ledger
                        </Button>
                      </Link>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-muted pt-1">
                    Linked Core Banking Accounts ({twinAccounts.filter((a) => a.type !== 'INTERNAL_GL').slice(0, 3).length})
                  </div>
                  {twinAccounts
                    .filter((a) => a.type !== 'INTERNAL_GL')
                    .slice(0, 3)
                    .map((acc) => (
                      <div
                        key={acc.id}
                        className="rounded-lg bg-surface border border-line p-3 flex flex-wrap items-center justify-between gap-2 font-mono"
                      >
                        <div>
                          <div className="text-fg font-semibold">{acc.id}</div>
                          <div className="text-muted">
                            {formatEnumLabel(acc.type)} · {acc.currency}
                          </div>
                        </div>
                        <div className="text-right tabular-aml">
                          <div className="text-fg font-semibold">
                            Avail: {acc.currency} {acc.availableBalance.toLocaleString()}
                          </div>
                          <div className="text-muted">
                            Pending: {acc.pendingBalance.toLocaleString()} · {formatEnumLabel(acc.status)}
                          </div>
                        </div>
                      </div>
                    ))}
                </TabsContent>

                <TabsContent value="alerts" className="space-y-2 text-xs">
                  {customerAlerts.length === 0 ? (
                    <EmptyState title="No Linked Alerts" description="No active alerts on this account." />
                  ) : (
                    customerAlerts.map((a) => (
                      <Link
                        key={a.id}
                        href={`/triage?alert=${a.id}`}
                        className="flex items-center justify-between rounded-lg bg-surface border border-line p-3 hover:border-accent/50"
                      >
                        <div>
                          <span className="font-mono font-semibold text-accent">{a.id}</span>
                          <span className="text-fg ml-2">{a.typology}</span>
                        </div>
                        <span className="font-mono font-semibold tabular-aml">
                          ${a.amount.toLocaleString()}
                        </span>
                      </Link>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="network" className="space-y-3 text-xs">
                  <p className="text-muted">
                    View connected accounts, transfer speeds, and linked payment chains for this customer.
                  </p>
                  <Link href={`/graph?node=${encodeURIComponent(selectedCustomer.accountNumber)}`}>
                    <Button variant="primary" size="sm" icon={GitFork}>
                      Open Money Flow Map
                    </Button>
                  </Link>
                </TabsContent>

                <TabsContent value="documents" className="space-y-3 text-xs">
                  <div className="rounded-lg bg-surface border border-line p-3 flex items-center justify-between">
                    <span className="flex items-center gap-2 font-mono text-fg">
                      <FileText className="w-4 h-4 text-accent" strokeWidth={1.5} />
                      Trade License &amp; RJSC Charter ({selectedCustomer.registrationNo})
                    </span>
                    <Badge variant="cleared">Verified</Badge>
                  </div>
                  <FileDropzone
                    files={kycFiles}
                    onFilesAdded={(added) => {
                      setKycFiles((prev) => [...prev, ...added]);
                      toast.success(`KYC Document Sealed (${added.length} file)`);
                    }}
                    onRemoveFile={(id) => setKycFiles((prev) => prev.filter((f) => f.id !== id))}
                    label="Upload Updated Trade License / TIN / KYC Proof (SHA-256)"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/rfi?entity=${encodeURIComponent(selectedCustomer.name)}&account=${encodeURIComponent(selectedCustomer.accountNumber)}`}
                    >
                      <Button variant="secondary" size="sm" icon={MailQuestion}>
                        Request Updated KYC (RFI)
                      </Button>
                    </Link>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={ShieldCheck}
                      onClick={() =>
                        setFourEyesModalOpen(true, {
                          actionType: 'EDD_REVIEW_SIGNOFF',
                          actionTitle: `EDD Sign-Off: ${selectedCustomer.name}`,
                          targetId: selectedCustomer.id,
                          onApproved: () => {
                            triggerEddRefresh(selectedCustomer.id);
                            toast.success(`EDD Refreshed for ${selectedCustomer.name}`);
                          },
                        })
                      }
                    >
                      Execute EDD Sign-Off (4-Eyes)
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          ) : (
            <EmptyState title="Select a Customer" description="Choose an entity from the directory." />
          )}
        </div>
      </div>

      <Dialog open={ratingModalOpen} onOpenChange={setRatingModalOpen}>
        <DialogContent
          title="Adjust Customer Risk Rating"
          description={`Update risk tier for ${selectedCustomer?.name || 'Entity'} (recorded in audit trail).`}
        >
          <div className="space-y-3 text-xs">
            <select
              value={newRating}
              onChange={(e) => setNewRating(e.target.value as 'HIGH_EDD' | 'MEDIUM' | 'LOW')}
              className="h-9 w-full rounded-lg bg-surface border border-line px-3 text-fg"
            >
              <option value="HIGH_EDD">HIGH EDD (Quarterly Review)</option>
              <option value="MEDIUM">MEDIUM (Annual Review)</option>
              <option value="LOW">LOW (Simplified Due Diligence)</option>
            </select>
            <textarea
              rows={3}
              value={ratingMemo}
              onChange={(e) => setRatingMemo(e.target.value)}
              placeholder="Compliance rationale..."
              className="w-full rounded-lg bg-surface border border-line p-3 text-fg"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setRatingModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleUpdateRating}>
                Save Rating
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function CustomerDirectoryPage() {
  return (
    <Suspense fallback={<div className="p-6"><Skeleton className="h-96 w-full" /></div>}>
      <CustomerDirectoryInner />
    </Suspense>
  );
}
