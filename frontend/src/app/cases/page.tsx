'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { type ColumnDef } from '@tanstack/react-table';
import {
  CheckCircle2,
  FolderGit2,
  GitFork,
  LayoutGrid,
  List,
  Lock,
  Plus,
  Send,
} from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { formatEnumLabel } from '@/lib/compliance/labels';
import type { CommercialCase } from '@/lib/data/commercialSeed';
import { useCaseQueryState } from '@/hooks/use-aml-url-sync';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  DialogContent,
  Drawer,
  EmptyState,
  FileDropzone,
  Input,
  PageHeader,
  PiiText,
  SegmentedControl,
  SortableEvidenceList,
  type EvidenceRecordItem,
  type IngestedEvidenceFile,
} from '@/components/ui';

export default function CasesPage() {
  const {
    cases,
    createCase,
    updateCaseMilestone,
    addCaseNote,
    setFourEyesModalOpen,
    formatMoney,
  } = useAppStore();

  const [selectedCaseParam, setSelectedCaseParam] = useCaseQueryState();
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [isNewCaseOpen, setIsNewCaseOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newExposure, setNewExposure] = useState('48500');
  const [noteInput, setNoteInput] = useState('');
  const [uploadedEvidence, setUploadedEvidence] = useState<IngestedEvidenceFile[]>([]);
  const [evidenceOrder, setEvidenceOrder] = useState<Record<string, EvidenceRecordItem[]>>({});

  const activeCase = useMemo(() => {
    if (!selectedCaseParam) return null;
    return cases.find((c) => c.id === selectedCaseParam) ?? null;
  }, [cases, selectedCaseParam]);

  const activeEvidenceItems: EvidenceRecordItem[] = useMemo(() => {
    if (!activeCase) return [];
    if (evidenceOrder[activeCase.id]) return evidenceOrder[activeCase.id]!;
    return [
      ...activeCase.evidenceItems.map((e, i) => ({
        id: `SEED-${i}`,
        title: e.name,
        category: e.type,
        sha256: e.sha256,
        timestamp: activeCase.createdAt,
      })),
      ...uploadedEvidence.map((u) => ({
        id: u.id,
        title: u.name,
        category: u.mimeType,
        sha256: u.sha256,
        timestamp: u.ingestedAt,
      })),
    ];
  }, [activeCase, evidenceOrder, uploadedEvidence]);

  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSubject.trim()) return;
    const created = createCase({
      title: newTitle.trim(),
      subjectEntity: newSubject.trim(),
      exposureUsd: Number(newExposure) || 48500,
    });
    setIsNewCaseOpen(false);
    setNewTitle('');
    setNewSubject('');
    void setSelectedCaseParam(created.id);
  };

  const columns = useMemo<ColumnDef<CommercialCase, unknown>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Case ID',
        cell: ({ row }) => (
          <span className="font-mono font-semibold text-accent tabular-aml">
            {row.original.id}
          </span>
        ),
      },
      {
        accessorKey: 'entityName',
        header: 'Subject Entity',
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <Badge variant={row.original.status === 'CLOSED' ? 'cleared' : 'review'}>
            {formatEnumLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        accessorKey: 'riskExposureUsd',
        header: 'Exposure',
        cell: ({ row }) => (
          <span className="font-mono font-semibold tabular-aml">
            {formatMoney(row.original.riskExposureBdt)}
          </span>
        ),
      },
      {
        accessorKey: 'leadInvestigator',
        header: 'Investigator',
      },
      {
        accessorKey: 'milestonesCompleted',
        header: 'Checklist',
        cell: ({ row }) => (
          <span className="font-mono tabular-aml">
            {row.original.milestonesCompleted}/{row.original.milestonesTotal}
          </span>
        ),
      },
    ],
    [formatMoney]
  );

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Case Management"
        subtitle="Track investigation steps, team notes, and uploaded evidence."
        badge={<Badge variant="accent" dot>{cases.length} Open Cases</Badge>}
        actions={
          <>
            <SegmentedControl
              ariaLabel="Cases view mode"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'grid', label: 'Grid', icon: LayoutGrid },
                { value: 'table', label: 'Table', icon: List },
              ]}
            />
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => setIsNewCaseOpen(true)}
            >
              Open New Case
            </Button>
          </>
        }
      />

      {cases.length === 0 ? (
        <EmptyState
          title="No Investigation Dockets"
          description="Create a new case or escalate alerts from Triage."
          actionLabel="Open New Case"
          onAction={() => setIsNewCaseOpen(true)}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cases.map((c) => (
            <div
              key={c.id}
              onClick={() => void setSelectedCaseParam(c.id)}
              className="rounded-xl bg-panel border border-line hover:border-accent/50 p-4 space-y-3 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-accent tabular-aml">
                  {c.id}
                </span>
                <Badge variant={c.status === 'CLOSED' ? 'cleared' : 'review'}>
                  {formatEnumLabel(c.status)}
                </Badge>
              </div>

              <div>
                <h2 className="text-sm font-semibold text-fg line-clamp-2">{c.title}</h2>
                <p className="text-xs text-muted mt-1">{c.primaryTypology}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line text-xs font-mono tabular-aml">
                <div>
                  <span className="text-muted block">Exposure</span>
                  <span className="font-semibold text-fg">{formatMoney(c.riskExposureBdt)}</span>
                </div>
                <div>
                  <span className="text-muted block">Milestones</span>
                  <span className="font-semibold text-accent">
                    {c.milestonesCompleted} / {c.milestonesTotal}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DataTable
          data={cases}
          columns={columns}
          stickyColumnId="id"
          onRowClick={(row) => void setSelectedCaseParam(row.id)}
        />
      )}

      {/* URL-Synced Case Drawer */}
      <Drawer
        open={Boolean(activeCase)}
        onOpenChange={(open) => {
          if (!open) void setSelectedCaseParam('');
        }}
        title={activeCase ? `${activeCase.id} · ${activeCase.entityName}` : 'Case Docket'}
        description={activeCase?.title}
      >
        {activeCase && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <PiiText value={activeCase.targetAccount} type="account" />
              <div className="flex items-center gap-2">
                <Link href={`/cases/${activeCase.id}`}>
                  <Button variant="outline" size="sm" icon={FolderGit2}>
                    Full Dossier
                  </Button>
                </Link>
                <Link href={`/graph?node=${encodeURIComponent(activeCase.targetAccount)}`}>
                  <Button variant="secondary" size="sm" icon={GitFork}>
                    Graph
                  </Button>
                </Link>
              </div>
            </div>

            {/* Interactive 6-Step Milestone Checklist */}
            <div className="space-y-2">
              <span className="font-semibold text-fg block">
                6-Step Investigation Checklist ({activeCase.milestonesCompleted}/6)
              </span>
              <div className="space-y-1.5">
                {activeCase.milestones.map((m, idx) => (
                  <button
                    key={m.title}
                    type="button"
                    onClick={() =>
                      updateCaseMilestone(
                        activeCase.id,
                        idx,
                        m.status === 'COMPLETE' ? 'PENDING' : 'COMPLETE'
                      )
                    }
                    className={`w-full text-left rounded-lg border p-2.5 flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                      m.status === 'COMPLETE'
                        ? 'bg-tier3-emerald-bg border-tier3-emerald-border'
                        : 'bg-surface border-line hover:bg-panel-raised'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-fg">{m.title}</div>
                      <div className="text-muted">{m.detail}</div>
                    </div>
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        m.status === 'COMPLETE' ? 'text-tier-3' : 'text-muted opacity-40'
                      }`}
                      strokeWidth={1.5}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Pinned SHA-256 Evidence Vault */}
            <div className="space-y-2">
              <span className="font-semibold text-fg block">SHA-256 Evidence Vault</span>
              <SortableEvidenceList
                items={activeEvidenceItems}
                onReorder={(next) =>
                  setEvidenceOrder((prev) => ({ ...prev, [activeCase.id]: next }))
                }
              />
              <FileDropzone
                files={uploadedEvidence}
                onFilesAdded={(added) => setUploadedEvidence((prev) => [...prev, ...added])}
                onRemoveFile={(id) =>
                  setUploadedEvidence((prev) => prev.filter((f) => f.id !== id))
                }
                label="Attach & Hash New Evidence Document"
              />
            </div>

            {/* Persistent Timestamped Notes */}
            <div className="space-y-2">
              <span className="font-semibold text-fg block">
                Investigator Notes ({activeCase.notes.length})
              </span>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {activeCase.notes.map((n) => (
                  <div key={n.id} className="rounded-lg bg-surface border border-line p-2.5">
                    <div className="flex items-center justify-between text-muted font-mono">
                      <span>{n.author}</span>
                      <span>{n.timestamp.slice(0, 19)}</span>
                    </div>
                    <p className="text-fg mt-1">{n.content}</p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!noteInput.trim()) return;
                  addCaseNote(activeCase.id, noteInput.trim());
                  setNoteInput('');
                }}
                className="flex gap-2"
              >
                <Input
                  placeholder="Add timestamped investigator note..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                />
                <Button type="submit" variant="secondary" size="md" icon={Send}>
                  Add
                </Button>
              </form>
            </div>

            <div className="pt-2 border-t border-line flex justify-end">
              <Button
                variant="danger"
                size="sm"
                icon={Lock}
                onClick={() =>
                  setFourEyesModalOpen(true, {
                    actionType: 'CASE_FOUR_EYES_SIGNOFF',
                    actionTitle: `4-Eyes Sign-Off: ${activeCase.id}`,
                    targetId: activeCase.id,
                    onApproved: () => {
                      updateCaseMilestone(activeCase.id, 5, 'COMPLETE');
                    },
                  })
                }
              >
                Execute 4-Eyes Sign-Off
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Open New Case Modal */}
      <Dialog open={isNewCaseOpen} onOpenChange={setIsNewCaseOpen}>
        <DialogContent
          title="Open New Investigation Docket"
          description="Register an institutional AML docket with 72h statutory SLA."
        >
          <form onSubmit={handleCreateCase} className="space-y-3 text-xs">
            <Input
              label="Case Title"
              placeholder="e.g. Padma Loom & Agro — MT700 Divergence"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            <Input
              label="Subject Entity"
              placeholder="e.g. Padma Loom & Agro Export Ltd (Synthetic)"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
            />
            <Input
              label="Estimated Exposure (USD)"
              type="number"
              value={newExposure}
              onChange={(e) => setNewExposure(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setIsNewCaseOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Create Docket
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
