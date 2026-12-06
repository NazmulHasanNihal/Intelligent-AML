'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, FileText, GitFork, Lock, Send } from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { formatEnumLabel } from '@/lib/compliance/labels';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  PageHeader,
  PiiText,
  SortableEvidenceList,
  Stepper,
} from '@/components/ui';

export default function CaseDetailPage() {
  const params = useParams();
  const caseId = (params?.caseId as string) || 'CASE-2026-0881';
  const { cases, currentBanker, updateCaseMilestone, addCaseNote, setFourEyesModalOpen, formatMoney } =
    useAppStore();
  const isReadOnlyAuditor = currentBanker.role === 'AUDITOR' || currentBanker.role === 'MODEL_AUDITOR';

  const caseData = cases.find((c) => c.id === caseId) || cases[0];
  const [newNote, setNewNote] = useState('');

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
              disabled={isReadOnlyAuditor}
              onClick={() =>
                setFourEyesModalOpen(true, {
                  actionType: 'CASE_SIGNOFF',
                  actionTitle: `4-Eyes Sign-Off: ${caseData.id}`,
                  targetId: caseData.id,
                })
              }
            >
              4-Eyes Sign-Off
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
            onReorder={() => {}}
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
            <Button type="submit" variant="primary" size="md" icon={Send}>
              Post
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
