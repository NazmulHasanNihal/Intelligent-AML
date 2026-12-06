'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, FileText, GitFork, Lock, Send, Sparkles } from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { useTwinStore } from '@/store/twin-store';
import { buildEvidenceGroundedAssistantBrief } from '@/lib/twin/detectionEngine';
import { formatEnumLabel } from '@/lib/compliance/labels';
import {
  Badge,
  Button,
  EmptyState,
  FileDropzone,
  Input,
  PageHeader,
  PiiText,
  SortableEvidenceList,
  Stepper,
} from '@/components/ui';
import { toast } from 'sonner';

export default function CaseDetailPage() {
  const params = useParams();
  const caseId = (params?.caseId as string) || 'CASE-2026-0881';
  const {
    cases,
    alerts,
    currentBanker,
    activeJurisdiction,
    updateCaseMilestone,
    addCaseNote,
    reorderCaseEvidence,
    attachCaseEvidence,
    signOffCase,
    setFourEyesModalOpen,
    formatMoney,
  } = useAppStore();
  const { transactions: twinTxs, customers: twinCustomers } = useTwinStore();
  const isReadOnlyAuditor = currentBanker.role === 'AUDITOR' || currentBanker.role === 'MODEL_AUDITOR';

  const caseData = cases.find((c) => c.id === caseId) || cases[0];
  const [newNote, setNewNote] = useState('');
  const [assistantBrief, setAssistantBrief] = useState<ReturnType<typeof buildEvidenceGroundedAssistantBrief> | null>(null);

  if (!caseData) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <EmptyState
          title="Case Dossier Not Found"
          description="Return to the Case Docket to select an active investigation."
        />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
      <Link
        href="/cases"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-muted hover:text-fg"
      >
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
        Back to Cases
      </Link>

      <PageHeader
        title={`${caseData.id} · ${caseData.title}`}
        subtitle={`Lead: ${caseData.leadInvestigator} · Exposure: ${formatMoney(caseData.riskExposureBdt)}`}
        badge={<Badge variant="review">{formatEnumLabel(caseData.status)}</Badge>}
        actions={
          <>
            <Link href={`/graph?node=${encodeURIComponent(caseData.targetAccount)}`}>
              <Button variant="secondary" size="sm" icon={GitFork}>
                Graph
              </Button>
            </Link>
            <Link href={`/sar?caseId=${caseData.id}`}>
              <Button variant="secondary" size="sm" icon={FileText}>
                Draft SAR
              </Button>
            </Link>
            <Button
              variant="danger"
              size="sm"
              icon={Lock}
              disabled={isReadOnlyAuditor || caseData.status === 'CLOSED'}
              onClick={() =>
                setFourEyesModalOpen(true, {
                  actionType: 'CASE_SIGNOFF',
                  actionTitle: `4-Eyes Sign-Off: ${caseData.id}`,
                  targetId: caseData.id,
                  onApproved: async () => {
                    signOffCase(caseData.id, 'CLOSED');
                    await fetch(`/api/v1/cases/${caseData.id}/signoff`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        'x-aml-role': 'CCO_L3',
                      },
                      body: JSON.stringify({
                        actionType: 'SAR_FILING',
                        makerId: currentBanker.id,
                        makerRole: currentBanker.role,
                        checkerId: 'BNK-4420',
                        checkerRole: 'CCO_L3',
                        justificationCode: 'BFIU-SEC-25_SIGNOFF',
                        operationalRationale: `Dual-authorized dossier completion for ${caseData.id} (${caseData.entityName}).`,
                        evidenceDossierHash: caseData.evidenceItems[0]?.sha256 || 'e3b0c44298fc1c14',
                        jurisdiction: activeJurisdiction,
                      }),
                    }).catch(() => {});
                    toast.success(`Case ${caseData.id} Sealed & Signed Off`);
                  },
                })
              }
            >
              {caseData.status === 'CLOSED' ? '4-Eyes Sealed' : '4-Eyes Sign-Off'}
            </Button>
          </>
        }
      />

      <Stepper
        steps={caseData.milestones.slice(0, 4).map((m, idx) => ({
          id: `step-${idx}`,
          label: m.title,
          detail: m.detail,
          status:
            m.status === 'COMPLETE'
              ? 'complete'
              : m.status === 'IN_PROGRESS'
                ? 'current'
                : 'upcoming',
        }))}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl bg-panel border border-line p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-fg">Investigation Checklist</h2>
            <PiiText value={caseData.targetAccount} type="account" />
          </div>
          {caseData.milestones.map((m, idx) => (
            <button
              key={m.title}
              type="button"
              onClick={() =>
                updateCaseMilestone(
                  caseData.id,
                  idx,
                  m.status === 'COMPLETE' ? 'PENDING' : 'COMPLETE'
                )
              }
              className={`w-full text-left rounded-lg border p-3 cursor-pointer ${
                m.status === 'COMPLETE'
                  ? 'bg-tier3-emerald-bg border-tier3-emerald-border'
                  : 'bg-surface border-line'
              }`}
            >
              <div className="font-semibold text-fg">{m.title}</div>
              <div className="text-muted mt-0.5">{m.detail}</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-5 rounded-xl bg-panel border border-line p-4 space-y-4 text-xs">
          <h2 className="text-sm font-semibold text-fg">Evidence Vault &amp; Notes</h2>
          <SortableEvidenceList
            items={caseData.evidenceItems.map((e, i) => ({
              id: `EV-${i}`,
              title: e.name,
              category: e.type,
              sha256: e.sha256,
              timestamp: caseData.createdAt,
            }))}
            onReorder={(nextItems) =>
              reorderCaseEvidence(
                caseData.id,
                nextItems.map((item) => item.title)
              )
            }
          />

          <FileDropzone
            files={[]}
            onFilesAdded={(added) => {
              added.forEach((f) =>
                attachCaseEvidence(caseData.id, {
                  name: f.name,
                  type: f.mimeType || 'Evidence Document',
                  sha256: f.sha256,
                  size: `${(f.size / 1024).toFixed(1)} KB`,
                })
              );
            }}
            label="Add Sealed Case Document (SHA-256)"
          />

          <div className="space-y-2 max-h-52 overflow-y-auto">
            {caseData.notes.map((n) => (
              <div key={n.id} className="rounded-lg bg-surface border border-line p-2.5">
                <div className="font-mono text-muted">{n.author}</div>
                <p className="text-fg mt-0.5">{n.content}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newNote.trim()) return;
              addCaseNote(caseData.id, newNote.trim());
              setNewNote('');
            }}
            className="flex gap-2"
          >
            <Input
              placeholder="Append note..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
            />
            <Button type="submit" variant="primary" size="md" icon={Send} disabled={isReadOnlyAuditor}>
              Post
            </Button>
          </form>
        </div>
      </div>

      {/* Evidence-Grounded AI Investigation Assistant */}
      <div className="rounded-xl bg-panel border border-line p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <div>
              <h2 className="text-sm font-semibold text-fg">Investigation Brief Assistant</h2>
              <p className="text-muted">Summarizes verified alerts, ledger transactions, and evidence gaps for analyst review.</p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={Sparkles}
            onClick={() => {
              const linkedAlerts = alerts
                .filter((a) => a.account === caseData.targetAccount || a.caseId === caseData.id)
                .slice(0, 6);
              const relatedTxs = twinTxs.filter(
                (t) =>
                  t.sourceAccountId === caseData.targetAccount ||
                  t.destinationAccountId === caseData.targetAccount
              );
              const cust = twinCustomers.find(
                (cu) =>
                  relatedTxs.some((rt) => rt.customerId === cu.id) ||
                  cu.name === caseData.entityName
              );
              setAssistantBrief(
                buildEvidenceGroundedAssistantBrief({
                  caseId: caseData.id,
                  entityName: caseData.entityName,
                  targetAccount: caseData.targetAccount,
                  primaryTypology: caseData.primaryTypology,
                  relatedTransactions: relatedTxs,
                  linkedAlerts,
                  customer: cust,
                })
              );
            }}
          >
            Generate Evidence Brief
          </Button>
        </div>

        {assistantBrief && (
          <div className="space-y-3 pt-2 border-t border-line">
            <div className="rounded-lg border border-tier-2/30 bg-tier2-amber-bg px-3 py-2 text-tier-2">
              {assistantBrief.governanceNotice}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="rounded-lg border border-line bg-surface p-3 space-y-1.5">
                <span className="font-semibold text-fg block">Verified Stored Facts</span>
                <ul className="space-y-1 text-muted">
                  {assistantBrief.verifiedFacts.map((vf, idx) => (
                    <li key={idx}>
                      <span className="font-mono text-accent">[{vf.evidenceRef}]</span> {vf.claim}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-line bg-surface p-3 space-y-2">
                <div>
                  <span className="font-semibold text-fg block">Hypotheses (Unverified)</span>
                  <ul className="list-disc list-inside text-muted space-y-0.5 mt-1">
                    {assistantBrief.hypotheses.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <span className="font-semibold text-fg block">Missing Evidence &amp; Investigator Questions</span>
                  <ul className="list-disc list-inside text-muted space-y-0.5 mt-1">
                    {assistantBrief.missingEvidence.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <pre className="w-full rounded-lg border border-line bg-surface p-3 font-mono text-fg whitespace-pre-wrap">
                {assistantBrief.draftNarrative}
              </pre>
              <Button
                variant="primary"
                size="sm"
                disabled={isReadOnlyAuditor}
                onClick={() => addCaseNote(caseData.id, assistantBrief.draftNarrative)}
              >
                Save Verified Draft to Case Notes
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
