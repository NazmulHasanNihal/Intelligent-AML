'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Download,
  FileCheck2,
  GitCompare,
  Hash,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/aml-store';
import { computeSha256 } from '@/lib/audit/hashChain';
import {
  Badge,
  Button,
  FileDropzone,
  Input,
  PageHeader,
  PiiText,
  ResizableWorkspace,
  SegmentedControl,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type IngestedEvidenceFile,
} from '@/components/ui';

const ML_JARGON_REGEX =
  /\b(GNN|GCN|softmax|neural(?:\s+network)?|conformal(?:\s+set)?|Hawkes|SHAP|embedding|lambda_u|C-STGB)\b/gi;

const SWARM_STEPS = [
  { agent: '1. Data Reader', detail: 'Read SWIFT LC-CTG-2026-9921 ($182,000.00 LC / $48,500.00 Tranche 1).' },
  { agent: '2. Transfer Tracer', detail: 'Verified Jebel Ali (AEJEA) -> Chattogram (BDCGP) route with 99.8% pass-through.' },
  { agent: '3. Report Writer', detail: 'Summarized MLPA 2012 § 25 facts and +333.3% cotton price gap (HS 5201.00).' },
  { agent: '4. Language Guard', detail: 'Confirmed plain legal wording with no technical jargon.' },
];

type TemplateMode = 'BFIU_STR1' | 'FINCEN_111' | 'GOAML_XML';

const TEMPLATE_TEXT: Record<TemplateMode, string> = {
  BFIU_STR1: `CONFIDENTIAL SUSPICIOUS TRANSACTION REPORT (BFIU STR-1 · SYNTHETIC DEMO)
STATUTORY BASIS: Money Laundering Prevention Act 2012 § 25 | Anti-Tipping-Off § 6
REPORTING INSTITUTION: Bengal Delta Merchants Bank (BIC: BDMDBDDH), Dhaka
SUBJECT: Padma Loom & Agro Export Ltd (Account: BDM-0104-48291092)

FACTUAL SUMMARY:
Documentary Credit LC-CTG-2026-9921 ($182,000.00 across 20,000 kg; $48,500.00 initial drawdown) declared raw cotton (HS 5201.00) at $9.10/kg versus UN Comtrade customs benchmark of $2.10/kg (+333.3% price gap, $140,000.00 overcharge) routed from Coral Dunes Commodities FZE (Jebel Ali, Dubai).`,
  FINCEN_111: `CONFIDENTIAL SUSPICIOUS ACTIVITY REPORT (FINCEN FORM 111 · SYNTHETIC DEMO)
STATUTORY BASIS: Bank Secrecy Act 31 U.S.C. § 5318(g) | 31 CFR § 1020.320
FILING INSTITUTION: Correspondent Settlement Review Desk
SUBJECT: Padma Loom & Agro Export Ltd

FACTUAL SUMMARY:
Cross-border trade settlement ($48,500.00 USD initial tranche) exhibited +333.3% invoice over-valuation against customs benchmarks and rapid pass-through transfers to free-zone intermediaries.`,
  GOAML_XML: `CONFIDENTIAL UNODC goAML v4.2 SUSPICIOUS TRANSACTION DOSSIER (SYNTHETIC DEMO)
REPORT CODE: STR | LOCAL CURRENCY: BDT | STATUTORY REF: MLPA 2012 § 25
SUBJECT: Padma Loom & Agro Export Ltd (BDM-0104-48291092)

FACTUAL SUMMARY:
Structured documentary trade packet LC-CTG-2026-9921 flagged for +333.3% customs unit-price divergence on HS 5201.00 raw cotton routed from Jebel Ali (AEJEA) to Chattogram (BDCGP).`,
};

function SarWorkbenchInner() {
  const searchParams = useSearchParams();
  const caseId = searchParams?.get('caseId') || 'CASE-2026-0881';
  const {
    ctrRecords,
    currentBanker,
    activeJurisdiction,
    setFourEyesModalOpen,
    addAuditEntry,
    draftAndSubmitSar,
    signOffCase,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'sar' | 'ctr'>('sar');
  const [stepIdx, setStepIdx] = useState(2);
  const [templateMode, setTemplateMode] = useState<TemplateMode>('BFIU_STR1');
  const [subjectEntity, setSubjectEntity] = useState('Padma Loom & Agro Export Ltd (Synthetic)');
  const [accountNumber, setAccountNumber] = useState('BDM-0104-48291092');
  const [baselineNarrative, setBaselineNarrative] = useState(TEMPLATE_TEXT.BFIU_STR1);
  const [narrative, setNarrative] = useState(TEMPLATE_TEXT.BFIU_STR1);
  const [showDiff, setShowDiff] = useState(false);
  const [swarmVisibleCount, setSwarmVisibleCount] = useState(4);
  const [isStreamingSwarm, setIsStreamingSwarm] = useState(false);
  const [attachments, setAttachments] = useState<IngestedEvidenceFile[]>([
    {
      id: 'ATT-001',
      name: 'Commercial_Invoice_LC-CTG-2026-9921.pdf',
      size: 184200,
      mimeType: 'application/pdf',
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      ingestedAt: '2026-12-03T08:22:00Z',
    },
  ]);
  const [merkleRoot, setMerkleRoot] = useState('');
  const [fourEyesSigned, setFourEyesSigned] = useState(false);
  const [filingReceipt, setFilingReceipt] = useState<{
    filingId: string;
    schema: string;
    submittedAt: string;
  } | null>(null);

  const steps = ['Subject', 'Activity', 'Narrative', 'Review', 'Export'];

  const jargonMatches = useMemo(() => {
    const found = narrative.match(ML_JARGON_REGEX) || [];
    return Array.from(new Set(found));
  }, [narrative]);

  // Real WebCrypto 4-leaf SHA-256 Merkle Root
  useEffect(() => {
    let active = true;
    async function compute4LeafMerkle() {
      try {
        const leaf1 = await computeSha256(`${caseId}|${subjectEntity}|${accountNumber}`);
        const leaf2 = await computeSha256(narrative);
        const leaf3 = await computeSha256(attachments.map((a) => a.sha256).join('|') || 'EMPTY');
        const leaf4 = await computeSha256(`${templateMode}|${currentBanker.id}|${fourEyesSigned}`);
        const nodeA = await computeSha256(`${leaf1}${leaf2}`);
        const nodeB = await computeSha256(`${leaf3}${leaf4}`);
        const root = await computeSha256(`${nodeA}${nodeB}`);
        if (active) setMerkleRoot(root);
      } catch {
        // Fallback for non-WebCrypto envs
      }
    }
    void compute4LeafMerkle();
    return () => {
      active = false;
    };
  }, [caseId, subjectEntity, accountNumber, narrative, attachments, templateMode, currentBanker.id, fourEyesSigned]);

  const handleTemplateSwitch = (next: TemplateMode) => {
    setTemplateMode(next);
    setBaselineNarrative(TEMPLATE_TEXT[next]);
    setNarrative(TEMPLATE_TEXT[next]);
  };

  const handleSanitizeJargon = () => {
    const cleaned = narrative.replace(ML_JARGON_REGEX, 'calibrated institutional risk indicator');
    setNarrative(cleaned);
    toast.success('ML Jargon Sanitized', {
      description: 'Replaced internal algorithmic terms with statutory compliance phrasing.',
    });
  };

  const handleReplaySwarm = () => {
    setIsStreamingSwarm(true);
    setSwarmVisibleCount(1);
    let count = 1;
    const timer = setInterval(() => {
      count += 1;
      setSwarmVisibleCount(count);
      if (count >= SWARM_STEPS.length) {
        clearInterval(timer);
        setIsStreamingSwarm(false);
        toast.success('4-Agent Forensic Swarm Complete');
      }
    }, 350);
  };

  const handleDownloadXml = () => {
    if (jargonMatches.length > 0) {
      toast.error('Blocked: ML-Jargon Leakage Detected', {
        description: `Sanitize terms (${jargonMatches.join(', ')}) before exporting XML.`,
      });
      return;
    }
    if (!fourEyesSigned) {
      toast.error('4-Eyes Filing Gate Required', {
        description: 'Complete Maker-Checker sign-off before exporting goAML XML.',
      });
      return;
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<report xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <schema_version>goAML v4.2</schema_version>
  <template>${templateMode}</template>
  <case_reference>${caseId}</case_reference>
  <subject_entity>${subjectEntity}</subject_entity>
  <merkle_root_sha256>${merkleRoot}</merkle_root_sha256>
  <narrative>${narrative.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</narrative>
</report>`;

    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${templateMode}-${caseId}.xml`;
    a.click();
    URL.revokeObjectURL(url);
    void addAuditEntry('GOAML_XML_EXPORTED', `Exported ${templateMode} XML (Merkle: ${merkleRoot}).`, caseId);
    toast.success('Valid goAML v4.2 XML Downloaded');
  };

  const diffRows = useMemo(() => {
    const baseLines = baselineNarrative.split('\n');
    const currLines = narrative.split('\n');
    const maxLen = Math.max(baseLines.length, currLines.length);
    return Array.from({ length: maxLen }, (_, i) => ({
      line: i + 1,
      oldText: baseLines[i] ?? '',
      newText: currLines[i] ?? '',
      changed: (baseLines[i] ?? '') !== (currLines[i] ?? ''),
    }));
  }, [baselineNarrative, narrative]);

  const leftPane = (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl
          ariaLabel="Jurisdiction SAR Template"
          value={templateMode}
          onChange={handleTemplateSwitch}
          options={[
            { value: 'BFIU_STR1', label: 'BFIU STR-1' },
            { value: 'FINCEN_111', label: 'FinCEN 111' },
            { value: 'GOAML_XML', label: 'goAML v4.2' },
          ]}
        />
        <Button variant="outline" size="sm" icon={GitCompare} onClick={() => setShowDiff(!showDiff)}>
          {showDiff ? 'Edit Narrative' : 'Show Officer Edit Diff'}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Input label="Subject Entity" value={subjectEntity} onChange={(e) => setSubjectEntity(e.target.value)} />
        <Input label="Account Number" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
      </div>

      {jargonMatches.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-tier1-crimson-border bg-tier1-crimson-bg p-3 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="text-tier-1 font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            ML-Jargon Leakage Blocked: {jargonMatches.join(', ')}
          </span>
          <Button variant="danger" size="sm" icon={Sparkles} onClick={handleSanitizeJargon}>
            1-Click Sanitize
          </Button>
        </div>
      )}

      {showDiff ? (
        <div className="rounded-xl border border-line bg-surface p-3 font-mono space-y-1 max-h-80 overflow-y-auto">
          {diffRows.map((row) => (
            <div
              key={row.line}
              className={`px-2 py-1 rounded ${
                row.changed ? 'bg-tier2-amber-bg text-tier-2' : 'text-muted'
              }`}
            >
              <span className="mr-2 opacity-60 tabular-aml">{row.line}:</span>
              <span>{row.newText || '(empty)'}</span>
            </div>
          ))}
        </div>
      ) : (
        <textarea
          rows={12}
          value={narrative}
          onChange={(e) => setNarrative(e.target.value)}
          aria-label="Statutory SAR narrative"
          className="w-full rounded-xl border border-line bg-surface p-3.5 font-mono text-xs text-fg leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
        <div className="flex items-center gap-1.5 font-mono text-muted">
          <Hash className="w-3.5 h-3.5 text-accent" strokeWidth={1.75} />
          <span className="tabular-aml">
            Seal Hash: {merkleRoot ? `${merkleRoot.slice(0, 16)}...` : 'Computing...'}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const res = draftAndSubmitSar(caseId, narrative, false);
              if (res.ok) setStepIdx(3);
            }}
          >
            Save SAR Draft
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={Lock}
            onClick={() =>
              setFourEyesModalOpen(true, {
                actionType: 'SAR_FILING_4EYES',
                actionTitle: `Certify Simulated ${templateMode} Submission: ${caseId}`,
                targetId: caseId,
                onApproved: async () => {
                  const resApproval = signOffCase(caseId, 'CLOSED');
                  if (!resApproval.ok) return;
                  setFourEyesSigned(true);
                  setStepIdx(4);
                  const filingType =
                    templateMode === 'FINCEN_111'
                      ? 'FINCEN_FORM_111'
                      : templateMode === 'GOAML_XML'
                        ? 'EU_GOAML_STR'
                        : 'BFIU_STR_1';
                  const res = await fetch('/api/v1/sar', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'x-aml-role': 'CCO_L3',
                    },
                    body: JSON.stringify({
                      caseId,
                      jurisdiction: activeJurisdiction,
                      filingType,
                      narrative,
                      makerOfficer: currentBanker.name,
                      checkerOfficer: 'Kazi Rafiqul Islam, CAMS',
                      mfaCode: '482910',
                    }),
                  }).catch(() => null);
                  const data = res ? await res.json().catch(() => null) : null;
                  if (data?.filingId) {
                    setFilingReceipt({
                      filingId: data.filingId,
                      schema: `${data.schema || 'goAML v4.2 XML'} (Simulated Submission Only)`,
                      submittedAt: data.submittedAt || new Date().toISOString(),
                    });
                  }
                },
              })
            }
          >
            {fourEyesSigned ? '4-Eyes Signed' : '4-Eyes Filing Gate'}
          </Button>
          <Button variant="primary" size="sm" icon={Download} onClick={handleDownloadXml}>
            Export .xml
          </Button>
          <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
            Print PDF
          </Button>
        </div>
      </div>

      {filingReceipt && (
        <div
          role="status"
          className="rounded-xl border border-tier3-emerald-border bg-tier3-emerald-bg p-3 text-xs flex flex-wrap items-center justify-between gap-2"
        >
          <span className="font-mono text-tier-3 font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Statutory Filing Transmitted: {filingReceipt.filingId} ({filingReceipt.schema})
          </span>
          <span className="font-mono text-muted">{filingReceipt.submittedAt}</span>
        </div>
      )}
    </div>
  );

  const rightPane = (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-line bg-panel p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-fg flex items-center gap-1.5">
            <Bot className="w-4 h-4 text-accent" strokeWidth={1.75} />
            Report Drafting Steps
          </span>
          <Button
            variant="outline"
            size="sm"
            loading={isStreamingSwarm}
            onClick={handleReplaySwarm}
          >
            Re-run Steps
          </Button>
        </div>
        <div className="space-y-1.5">
          {SWARM_STEPS.slice(0, swarmVisibleCount).map((s) => (
            <div key={s.agent} className="rounded-lg bg-surface border border-line p-2.5">
              <div className="font-mono font-semibold text-accent">{s.agent}</div>
              <div className="text-muted mt-0.5">{s.detail}</div>
            </div>
          ))}
        </div>
      </div>

      <FileDropzone
        files={attachments}
        onFilesAdded={(added) => setAttachments((prev) => [...prev, ...added])}
        onRemoveFile={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
        label="Attach Supporting Evidence (At least 1 file)"
      />
    </div>
  );

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="SAR & Cash Reports"
        subtitle={`Case ${caseId} · Tamper-checked seal · ${fourEyesSigned ? 'Dual Approved' : 'Needs Dual Sign-Off'}`}
        badge={<Badge variant={fourEyesSigned ? 'cleared' : 'review'} dot>{fourEyesSigned ? 'Ready to Export' : 'Draft'}</Badge>}
      />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'sar' | 'ctr')}>
        <TabsList>
          <TabsTrigger value="sar">SAR Report</TabsTrigger>
          <TabsTrigger value="ctr">Large Cash Log ({ctrRecords.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="sar" className="space-y-4">
          {/* 5-Step Interactive Stepper */}
          <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2" aria-label="SAR filing workflow">
            {steps.map((label, idx) => {
              const complete = idx < stepIdx || (idx === 4 && fourEyesSigned);
              const current = idx === stepIdx;
              return (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => setStepIdx(idx)}
                    className={`w-full rounded-lg border p-2.5 text-left text-xs flex items-center gap-2 cursor-pointer ${
                      complete
                        ? 'bg-tier3-emerald-bg border-tier3-emerald-border text-fg'
                        : current
                          ? 'bg-panel border-accent text-fg font-semibold'
                          : 'bg-surface border-line text-muted'
                    }`}
                  >
                    <span className="font-mono tabular-aml">
                      {complete ? <CheckCircle2 className="w-3.5 h-3.5 text-tier-3" strokeWidth={1.5} /> : `${idx + 1}.`}
                    </span>
                    <span>{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <ResizableWorkspace
            storageKey="sar_workbench"
            leftPane={leftPane}
            rightPane={rightPane}
            rightTitle="Swarm & Evidence Vault"
          />
        </TabsContent>

        <TabsContent value="ctr" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-xs">
            <span className="text-muted">
              Cash Threshold Reports ({ctrRecords.length} entries &ge; BDT statutory threshold)
            </span>
            <Button
              variant="primary"
              size="sm"
              icon={Download}
              onClick={() => {
                const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<ctr_batch schema="goAML v4.2">\n${ctrRecords
                  .map(
                    (c) =>
                      `  <ctr id="${c.id}" account="${c.accountNumber}" amount_bdt="${c.amountNative}" status="${c.status}" />`
                  )
                  .join('\n')}\n</ctr_batch>`;
                const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `BFIU-CTR-Batch-${new Date().toISOString().slice(0, 10)}.xml`;
                a.click();
                URL.revokeObjectURL(url);
                void addAuditEntry(
                  'CTR_BATCH_EXPORTED',
                  `Exported ${ctrRecords.length} Cash Threshold Reports to goAML XML.`,
                  'CTR_BATCH'
                );
                toast.success(`Exported ${ctrRecords.length} CTR records to XML`);
              }}
            >
              Export CTR Batch (.xml)
            </Button>
          </div>
          <div className="rounded-xl border border-line bg-panel overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-line font-mono text-muted">
                <tr>
                  <th className="px-4 py-2.5">CTR ID</th>
                  <th className="px-4 py-2.5">Entity</th>
                  <th className="px-4 py-2.5">Account</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5">Threshold %</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ctrRecords.map((ctr) => (
                  <tr key={ctr.id} className="hover:bg-surface/60">
                    <td className="px-4 py-2.5 font-mono text-accent">{ctr.id}</td>
                    <td className="px-4 py-2.5 font-medium text-fg">{ctr.entityName}</td>
                    <td className="px-4 py-2.5">
                      <PiiText value={ctr.accountNumber} type="account" />
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-aml">
                      ৳{ctr.amountNative.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-aml">
                      {ctr.thresholdPercentage.toFixed(1)}%
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant={ctr.isStructuringSuspect ? 'critical' : 'cleared'}>
                        {ctr.status}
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
  );
}

export default function SarWorkbenchPage() {
  return (
    <Suspense fallback={<div className="p-6"><Skeleton className="h-96 w-full" /></div>}>
      <SarWorkbenchInner />
    </Suspense>
  );
}
