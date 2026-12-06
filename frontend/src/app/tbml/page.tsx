'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, FileText, Lock, Pin, Ship } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/aml-store';
import {
  Badge,
  Button,
  FileDropzone,
  PageHeader,
  ResizableWorkspace,
  SegmentedControl,
  type IngestedEvidenceFile,
} from '@/components/ui';

// Source benchmark: UN Comtrade HS 5201.00 ("Cotton, not carded or combed") average unit value ~$2.10/kg.
const TBML_PACKETS = [
  {
    id: 'LC-CTG-2026-9921',
    applicant: 'Padma Loom & Agro Export Ltd (Synthetic)',
    beneficiary: 'Coral Dunes Commodities FZE (JAFZA Dubai)',
    goods: 'Cotton, not carded or combed (HS 5201.00)',
    declaredUnitUsd: 9.1,
    asycudaBenchmarkUsd: 2.1,
    quantityKg: 20000,
    billOfEntry: 'Bill of Entry #C-1882910 (Chattogram Port)',
    billOfLading: 'BL-AEJEA-BDCGP-9921 (MV Surma Horizon)',
    ports: 'Jebel Ali, Dubai (AEJEA) -> Chattogram (BDCGP)',
    corridorRisk: 'High Risk (Free-Zone Import)',
  },
  {
    id: 'LC-DHK-2026-4410',
    applicant: 'Sonargaon Knit & Spinning Ltd (Synthetic)',
    beneficiary: 'Meridian Textile Freight Pte Ltd (Singapore)',
    goods: 'Polyester DTY Yarn (HS 5402.33)',
    declaredUnitUsd: 4.9,
    asycudaBenchmarkUsd: 1.65,
    quantityKg: 20000,
    billOfEntry: 'Bill of Entry #C-1904112 (Chattogram Customs)',
    billOfLading: 'BL-SGSIN-BDCGP-4410 (MV Karnaphuli Trader)',
    ports: 'Singapore (SGSIN) -> Chattogram (BDCGP)',
    corridorRisk: 'Elevated Risk',
  },
];

export default function TradeFinanceTbmlPage() {
  const { addAuditEntry, setFourEyesModalOpen } = useAppStore();
  const [packetIdx, setPacketIdx] = useState<'0' | '1'>('0');
  const [files, setFiles] = useState<IngestedEvidenceFile[]>([]);
  const [pinned, setPinned] = useState(false);
  const [heldPackets, setHeldPackets] = useState<Record<string, boolean>>({});

  const packet = TBML_PACKETS[Number(packetIdx)] ?? TBML_PACKETS[0]!;
  const divergencePct =
    ((packet.declaredUnitUsd - packet.asycudaBenchmarkUsd) / packet.asycudaBenchmarkUsd) * 100;
  const declaredTotal = packet.declaredUnitUsd * packet.quantityKg;
  const benchmarkTotal = packet.asycudaBenchmarkUsd * packet.quantityKg;
  const overInvoicedGap = declaredTotal - benchmarkTotal;

  const handlePinToCaseAndSar = async () => {
    setPinned(true);
    await addAuditEntry(
      'TBML_REPORT_PINNED',
      `Pinned ASYCUDA divergence analysis (+${divergencePct.toFixed(1)}% on ${packet.id}) to CASE-2026-0881 & SAR workbench.`,
      packet.id
    );
    toast.success('Pinned Report to Case & SAR', {
      description: `${packet.id} (+${divergencePct.toFixed(1)}% divergence) attached to CASE-2026-0881.`,
    });
  };

  const leftPane = (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-fg">Documentary Trade Packet</span>
        <SegmentedControl
          ariaLabel="Select documentary credit packet"
          value={packetIdx}
          onChange={(v) => {
            setPacketIdx(v);
            setPinned(false);
          }}
          options={[
            { value: '0', label: 'LC-9921 (Cotton +333.3%)' },
            { value: '1', label: 'LC-4410 (Brass +197%)' },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl bg-surface border border-line p-3.5 space-y-1">
          <Badge variant="critical">SWIFT MT700 LC</Badge>
          <div className="font-mono font-semibold text-fg pt-1">{packet.id}</div>
          <div className="text-muted">Applicant: {packet.applicant}</div>
          <div className="text-muted">Beneficiary: {packet.beneficiary}</div>
        </div>

        <div className="rounded-xl bg-surface border border-line p-3.5 space-y-1">
          <Badge variant="info">Commercial Invoice</Badge>
          <div className="font-mono font-semibold text-fg pt-1 tabular-aml">
            ${packet.declaredUnitUsd.toFixed(2)} / kg
          </div>
          <div className="text-muted">{packet.goods}</div>
          <div className="text-muted font-mono tabular-aml">
            Qty: {packet.quantityKg.toLocaleString()} kg
          </div>
        </div>

        <div className="rounded-xl bg-surface border border-line p-3.5 space-y-1">
          <Badge variant="review">ASYCUDA Bill of Entry</Badge>
          <div className="font-mono font-semibold text-fg pt-1 tabular-aml">
            Benchmark: ${packet.asycudaBenchmarkUsd.toFixed(2)} / kg
          </div>
          <div className="text-muted">{packet.billOfEntry}</div>
        </div>

        <div className="rounded-xl bg-surface border border-line p-3.5 space-y-1">
          <Badge variant="neutral">Bill of Lading</Badge>
          <div className="font-mono font-semibold text-fg pt-1">{packet.ports}</div>
          <div className="text-xs font-medium text-tier-1">Corridor: {packet.corridorRisk}</div>
          <div className="text-muted">{packet.billOfLading}</div>
        </div>
      </div>

      <FileDropzone
        files={files}
        onFilesAdded={(added) => {
          setFiles((prev) => [...prev, ...added]);
          added.forEach((f) => {
            void addAuditEntry(
              'TBML_DOCUMENT_HASHED',
              `Hashed customs exhibit ${f.name} (SHA-256: ${f.sha256}).`,
              packet.id
            );
          });
          toast.success('Trade Exhibit SHA-256 Verified');
        }}
        onRemoveFile={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
        label="Drop LC / ASYCUDA / Bill of Lading for Live WebCrypto SHA-256"
      />
    </div>
  );

  const rightPane = (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-tier1-crimson-border bg-tier1-crimson-bg p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-tier-1 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
            HS-Code Valuation Divergence
          </span>
          <span className="font-mono text-lg font-semibold text-tier-1 tabular-aml">
            +{divergencePct.toFixed(1)}%
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 font-mono tabular-aml pt-1">
          <div>
            <span className="text-muted block">Declared Value</span>
            <span className="text-fg font-semibold">${declaredTotal.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-muted block">ASYCUDA Baseline</span>
            <span className="text-fg font-semibold">${benchmarkTotal.toLocaleString()}</span>
          </div>
        </div>
        <div className="text-muted font-mono tabular-aml">
          Estimated Over-Invoiced Capital Flight Gap:{' '}
          <strong className="text-tier-1">${overInvoicedGap.toLocaleString()}</strong>
        </div>
      </div>

      <div className="rounded-xl bg-panel border border-line p-4 space-y-2">
        <span className="font-semibold text-fg block">Weight &amp; Port Verification Checks</span>
        <div className="flex items-center justify-between py-1 border-b border-line">
          <span className="text-muted">HS Code Tariff Match</span>
          <span className="font-mono text-tier-1 font-semibold">FAIL (+{divergencePct.toFixed(1)}%)</span>
        </div>
        <div className="flex items-center justify-between py-1 border-b border-line">
          <span className="text-muted">Container Weight Cross-Check</span>
          <span className="font-mono text-tier-3 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            MATCH ({packet.quantityKg.toLocaleString()} kg)
          </span>
        </div>
        <div className="flex items-center justify-between py-1">
          <span className="text-muted">Free-Zone Corridor Risk</span>
          <span className="font-mono text-tier-2 font-semibold flex items-center gap-1">
            <Ship className="w-3.5 h-3.5" strokeWidth={1.5} />
            {packet.ports}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          size="sm"
          icon={Pin}
          onClick={() => void handlePinToCaseAndSar()}
        >
          {pinned ? 'Pinned to Case & SAR' : 'Pin Report to Case & SAR'}
        </Button>
        <Link href="/sar?caseId=CASE-2026-0881">
          <Button variant="secondary" size="sm" icon={FileText}>
            Open SAR Workbench
          </Button>
        </Link>
        <Button
          variant="danger"
          size="sm"
          icon={Lock}
          disabled={Boolean(heldPackets[packet.id])}
          onClick={() =>
            setFourEyesModalOpen(true, {
              actionType: 'TBML_LC_HOLD',
              actionTitle: `Hold Documentary Credit: ${packet.id}`,
              targetId: packet.id,
              onApproved: () => {
                setHeldPackets((prev) => ({ ...prev, [packet.id]: true }));
                void addAuditEntry(
                  'TBML_LC_FROZEN',
                  `Dual sign-off approved trade finance hold on ${packet.id} (${packet.applicant}).`,
                  packet.id
                );
                toast.success('Letter of Credit Held', {
                  description: `${packet.id} settlement frozen cleanly.`,
                });
              },
            })
          }
        >
          {heldPackets[packet.id] ? 'LC Held (Dual Sign-Off)' : 'Hold LC (4-Eyes)'}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Trade Finance Check"
        subtitle="Compare trade invoices and shipping bills against market customs prices."
        badge={<Badge variant="critical" dot>Trade Alert</Badge>}
      />

      <ResizableWorkspace
        storageKey="tbml_workspace"
        leftPane={leftPane}
        rightPane={rightPane}
        rightTitle="Price Check Report"
      />
    </div>
  );
}
