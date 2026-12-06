'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Bell,
  FileText,
  MailQuestion,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { scanTextForTippingOff } from '@/lib/compliance/tippingOff';
import { formatEnumLabel } from '@/lib/compliance/labels';
import { getRelativeTimestamp } from '@/lib/data/commercialSeed';
import { useAppStore } from '@/store/aml-store';
import {
  Badge,
  Button,
  FileDropzone,
  Input,
  PageHeader,
  PiiText,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ResizableWorkspace,
  Skeleton,
  type IngestedEvidenceFile,
} from '@/components/ui';

interface RfiItem {
  id: string;
  caseId: string;
  targetEntity: string;
  accountNumber: string;
  reason: string;
  status: 'ISSUED_PENDING' | 'REMINDER_DISPATCHED' | 'DOCUMENT_UPLOADED';
  issuedAt: string;
}

const NEUTRAL_TEMPLATES = [
  {
    label: 'LC Commercial Invoice Refresh',
    text: 'Routine institutional documentation refresh for commercial invoice and customs bill of entry verification.',
  },
  {
    label: 'Annual KYC Turnover Update',
    text: 'Periodic customer due diligence update and trade license renewal pursuant to standard banking terms.',
  },
  {
    label: 'MFS Settlement Reconciliation',
    text: 'Standard merchant settlement statement verification for monthly account reconciliation.',
  },
];

function RfiHubInner() {
  const searchParams = useSearchParams();
  const { addAuditEntry, attachCaseEvidence } = useAppStore();
  const [rfis, setRfis] = useState<RfiItem[]>([
    {
      id: 'RFI-2026-0042',
      caseId: 'CASE-2026-0881',
      targetEntity: 'Padma Loom & Agro Export Ltd (Synthetic)',
      accountNumber: 'BDM-0104-48291092',
      reason: 'Routine institutional documentation refresh for LC-CTG-2026-9921 commercial invoice verification.',
      status: 'ISSUED_PENDING',
      issuedAt: getRelativeTimestamp(3, 0),
    },
    {
      id: 'RFI-2026-0043',
      caseId: 'CASE-2026-0894',
      targetEntity: 'Surma River Logistics & Freight (Synthetic)',
      accountNumber: 'MTC-0208-99123341',
      reason: 'Periodic customer due diligence update and agent commission settlement statement review.',
      status: 'ISSUED_PENDING',
      issuedAt: getRelativeTimestamp(1, 45),
    },
  ]);

  const [selectedRfiId, setSelectedRfiId] = useState('RFI-2026-0042');
  const [targetEntity, setTargetEntity] = useState('Padma Loom & Agro Export Ltd (Synthetic)');
  const [accountNumber, setAccountNumber] = useState('BDM-0104-48291092');
  const [linkedCaseId, setLinkedCaseId] = useState('CASE-2026-0881');
  const [rfiMessage, setRfiMessage] = useState(NEUTRAL_TEMPLATES[0]!.text);
  const [files, setFiles] = useState<IngestedEvidenceFile[]>([]);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    const qEntity = searchParams?.get('entity');
    const qAccount = searchParams?.get('account');
    const qCaseId = searchParams?.get('caseId');
    if (qEntity) setTargetEntity(qEntity);
    if (qAccount) setAccountNumber(qAccount);
    if (qCaseId) setLinkedCaseId(qCaseId);
  }, [searchParams]);

  const scan = scanTextForTippingOff(rfiMessage);
  const selectedRfi = rfis.find((r) => r.id === selectedRfiId) || rfis[0];

  const handleRewriteNeutral = () => {
    setRfiMessage(NEUTRAL_TEMPLATES[0]!.text);
    toast.success('Rewritten to Neutral Commercial Language');
  };

  const handleDispatchRfi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (scan.containsTippingOff) return;
    setIsSending(true);
    try {
      const res = await fetch('/api/v1/rfi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: linkedCaseId,
          targetEntity,
          accountNumber,
          reason: rfiMessage,
          deadlineDays: 7,
          requiredDocuments: ['Commercial Invoice', 'Customs Bill of Entry'],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error('RFI Blocked', { description: data.message || 'Tipping-off violation' });
        return;
      }
      const nextItem: RfiItem = {
        id: data?.rfi?.id || `RFI-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        caseId: linkedCaseId,
        targetEntity,
        accountNumber,
        reason: rfiMessage,
        status: 'ISSUED_PENDING',
        issuedAt: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
      };
      setRfis((prev) => [nextItem, ...prev]);
      setSelectedRfiId(nextItem.id);
      await addAuditEntry('RFI_DISPATCHED', `Neutral RFI ${nextItem.id} sent to ${targetEntity}.`, accountNumber);
      toast.success('Neutral RFI Dispatched', { description: `${nextItem.id} sent cleanly.` });
    } finally {
      setIsSending(false);
    }
  };

  const handleTriggerReminder = async (id: string) => {
    setRfis((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'REMINDER_DISPATCHED' } : r))
    );
    await addAuditEntry(
      'RFI_REMINDER_DISPATCHED',
      `Neutral reminder notice sent for ${id} (${selectedRfi?.targetEntity || targetEntity}).`,
      selectedRfi?.accountNumber || accountNumber
    );
    toast.success(`Reminder logged & dispatched for ${id}`);
  };

  const leftPane = (
    <div className="space-y-3 text-xs">
      <div className="font-semibold text-fg">Active RFI Inbox ({rfis.length})</div>
      <div className="space-y-2">
        {rfis.map((item) => (
          <div
            key={item.id}
            className={`w-full rounded-xl border p-3 transition-colors ${
              selectedRfi?.id === item.id
                ? 'bg-surface border-accent ring-1 ring-accent/30'
                : 'bg-panel border-line hover:bg-surface'
            }`}
          >
            <button
              type="button"
              onClick={() => setSelectedRfiId(item.id)}
              className="w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-semibold text-accent">{item.id}</span>
                <Badge
                  variant={
                    item.status === 'DOCUMENT_UPLOADED'
                      ? 'cleared'
                      : item.status === 'REMINDER_DISPATCHED'
                        ? 'review'
                        : 'neutral'
                  }
                >
                  {formatEnumLabel(item.status)}
                </Badge>
              </div>
              <div className="font-medium text-fg mt-1">{item.targetEntity}</div>
            </button>
            <PiiText value={item.accountNumber} type="account" className="text-muted mt-1" />
          </div>
        ))}
      </div>

      {selectedRfi && (
        <div className="rounded-xl bg-surface border border-line p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-semibold text-fg">Lifecycle Controls ({selectedRfi.id})</span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                icon={Bell}
                onClick={() => void handleTriggerReminder(selectedRfi.id)}
              >
                Send Reminder
              </Button>
            </div>
          </div>
          <p className="text-muted">{selectedRfi.reason}</p>
        </div>
      )}
    </div>
  );

  const rightPane = (
    <div className="space-y-4 text-xs">
      <form onSubmit={handleDispatchRfi} className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-semibold text-fg flex items-center gap-1.5">
            <MailQuestion className="w-4 h-4 text-accent" strokeWidth={1.5} />
            Compose Anti-Tipping-Off Protected RFI
          </span>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" icon={FileText}>
                Neutral Templates
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 space-y-1.5">
              {NEUTRAL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => setRfiMessage(tpl.text)}
                  className="w-full text-left rounded-md px-2.5 py-2 text-xs hover:bg-surface text-fg cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </PopoverContent>
          </Popover>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Input label="Recipient Entity" value={targetEntity} onChange={(e) => setTargetEntity(e.target.value)} />
          <Input label="Account" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
        </div>

        <textarea
          rows={4}
          value={rfiMessage}
          onChange={(e) => setRfiMessage(e.target.value)}
          aria-label="RFI message body"
          className={`w-full rounded-xl border p-3 text-xs text-fg bg-panel focus-visible:outline-none focus-visible:ring-2 ${
            scan.containsTippingOff
              ? 'border-tier-1 focus-visible:ring-tier-1'
              : 'border-line focus-visible:ring-accent'
          }`}
        />

        {scan.containsTippingOff && (
          <div
            role="alert"
            className="rounded-xl border border-tier1-crimson-border bg-tier1-crimson-bg p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-semibold text-tier-1 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                Criminal Anti-Tipping-Off Lock (MLPA 2012 § 6 / 31 U.S.C. § 5318(g)(2))
              </span>
              <Button variant="danger" size="sm" icon={Sparkles} onClick={handleRewriteNeutral}>
                Rewrite to Neutral Commercial Language
              </Button>
            </div>
            <p className="text-tier-1 font-mono">
              Prohibited phrases: {scan.matchedPhrases.join(', ')}
            </p>
          </div>
        )}

        <Button
          type="submit"
          variant={scan.containsTippingOff ? 'danger' : 'primary'}
          size="md"
          icon={Send}
          disabled={scan.containsTippingOff}
          loading={isSending}
          className="w-full"
        >
          {scan.containsTippingOff ? 'Dispatch Blocked (Tipping-Off Detected)' : 'Dispatch Neutral RFI'}
        </Button>
      </form>

      <FileDropzone
        files={files}
        onFilesAdded={(added) => {
          setFiles((prev) => [...prev, ...added]);
          if (selectedRfi) {
            setRfis((prev) =>
              prev.map((r) => (r.id === selectedRfi.id ? { ...r, status: 'DOCUMENT_UPLOADED' } : r))
            );
            added.forEach((f) =>
              attachCaseEvidence(selectedRfi.caseId, {
                name: f.name,
                type: f.mimeType || 'Customer RFI Response',
                sha256: f.sha256,
                size: `${(f.size / 1024).toFixed(1)} KB`,
              })
            );
          }
          toast.success('Customer Response Hashed & Logged to Case Vault');
        }}
        onRemoveFile={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
        label="Customer Portal Response Dropzone (Live SHA-256)"
      />
    </div>
  );

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Customer Document Requests"
        subtitle="Send neutral document requests without revealing internal investigations."
        badge={<Badge variant="accent" dot>Privacy Guard Active</Badge>}
      />

      <ResizableWorkspace
        storageKey="rfi_inbox"
        leftPane={leftPane}
        rightPane={rightPane}
        rightTitle="Compose Request & Upload"
      />
    </div>
  );
}

export default function RfiHubPage() {
  return (
    <Suspense fallback={<div className="p-6"><Skeleton className="h-96 w-full" /></div>}>
      <RfiHubInner />
    </Suspense>
  );
}
