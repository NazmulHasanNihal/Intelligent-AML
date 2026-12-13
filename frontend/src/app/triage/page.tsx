'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { type ColumnDef } from '@tanstack/react-table';
import {
  FileText,
  FolderPlus,
  GitBranch,
  Lock,
  MailQuestion,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/aml-store';
import { formatEnumLabel, formatSlaUrgency, getOpenAlertsCount } from '@/lib/compliance/labels';
import { formatCurrencyAmount } from '@/lib/i18n/formatters';
import type { CommercialAlert } from '@/lib/data/commercialSeed';
import { useTriageQueryState } from '@/hooks/use-aml-url-sync';
import {
  Badge,
  Button,
  DataTable,
  Drawer,
  MobileSheet,
  MultiSelect,
  PageHeader,
  PiiText,
  QuotedText,
  RiskPill,
  SegmentedControl,
  type DataTableFacet,
  type RiskTier,
} from '@/components/ui';

function toRiskTier(code: 1 | 2 | 3): RiskTier {
  return code === 1 ? 'tier-1' : code === 2 ? 'tier-2' : 'tier-3';
}

export default function AlertTriagePage() {
  const router = useRouter();
  const {
    alerts,
    currentBanker,
    densityMode,
    setDensityMode,
    escalateToCase,
    batchDismissAlerts,
    setFourEyesModalOpen,
    setShortcutsOpen,
  } = useAppStore();
  const isReadOnlyAuditor = currentBanker.role === 'AUDITOR' || currentBanker.role === 'MODEL_AUDITOR';

  const [queryState, setQueryState] = useTriageQueryState();
  const savedView: 'ALL' | 'T1_URGENT' | 'T2_CAL' | 'TBML' =
    queryState.rail === 'MT700'
      ? 'TBML'
      : queryState.tier === 'T1' || queryState.tier === 'tier1'
        ? 'T1_URGENT'
        : queryState.tier === 'T2' || queryState.tier === 'tier2'
          ? 'T2_CAL'
          : 'ALL';
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [isMobile, setIsMobile] = useState(false);
  const [inspectorTags, setInspectorTags] = useState<string[]>(['TBML_ASYCUDA', 'BFIU_PRIORITY']);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const visibleAlerts = useMemo(() => {
    let list = alerts;
    if (queryState.tier === 'T1' || queryState.tier === 'tier1') {
      list = list.filter((a) => a.tierCode === 1);
    } else if (queryState.tier === 'T2' || queryState.tier === 'tier2') {
      list = list.filter((a) => a.tierCode === 2);
    } else if (queryState.tier === 'T3' || queryState.tier === 'tier3') {
      list = list.filter((a) => a.tierCode === 3);
    }

    if (queryState.rail && queryState.rail !== 'ALL') {
      const rLower = queryState.rail.toLowerCase();
      list = list.filter((a) => a.rail.toLowerCase().includes(rLower));
    }

    if (queryState.q) {
      const qLower = queryState.q.toLowerCase();
      list = list.filter(
        (a) =>
          a.id.toLowerCase().includes(qLower) ||
          a.entityName.toLowerCase().includes(qLower) ||
          a.account.toLowerCase().includes(qLower) ||
          a.bic.toLowerCase().includes(qLower) ||
          a.typology.toLowerCase().includes(qLower)
      );
    }

    return list;
  }, [alerts, queryState.tier, queryState.rail, queryState.q]);

  const selectedAlert = useMemo(() => {
    if (!queryState.alert) return null;
    return alerts.find((a) => a.id === queryState.alert) ?? null;
  }, [alerts, queryState.alert]);

  const setSelectedAlertId = (id: string) => {
    void setQueryState({ alert: id });
  };

  // J / K / Enter / E / F / ? Keyboard Navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (
        t instanceof HTMLElement &&
        (t.isContentEditable ||
          t.tagName === 'INPUT' ||
          t.tagName === 'TEXTAREA' ||
          t.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        setFocusedIndex((idx) => Math.min(idx + 1, Math.max(0, visibleAlerts.length - 1)));
      } else if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        setFocusedIndex((idx) => Math.max(0, idx - 1));
      } else if (e.key === 'Enter' && visibleAlerts[focusedIndex]) {
        setSelectedAlertId(visibleAlerts[focusedIndex]!.id);
      } else if ((e.key === 'e' || e.key === 'E') && selectedAlert) {
        escalateToCase(selectedAlert.id);
      } else if ((e.key === 'f' || e.key === 'F') && selectedAlert) {
        setFourEyesModalOpen(true, {
          actionType: 'ACCOUNT_FREEZE',
                          actionTitle: `Emergency Freeze: ${selectedAlert.account}`,
                          targetId: selectedAlert.account,
        });
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visibleAlerts, focusedIndex, selectedAlert, escalateToCase, setFourEyesModalOpen, setShortcutsOpen]);

  const columns = useMemo<ColumnDef<CommercialAlert, unknown>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Alert ID',
        cell: ({ row }) => (
          <span className="font-mono font-semibold text-accent tabular-aml">
            {row.original.id}
          </span>
        ),
      },
      {
        accessorKey: 'entityName',
        header: 'Account',
        cell: ({ row }) => (
          <div className="min-w-[170px]">
            <div className="font-medium text-fg truncate max-w-[210px]">
              {row.original.entityName}
            </div>
            <PiiText value={row.original.account} type="account" className="text-xs text-muted" />
          </div>
        ),
      },
      {
        accessorKey: 'tier',
        header: 'Decision',
        cell: ({ row }) => (
          <RiskPill tier={toRiskTier(row.original.tierCode)} label={row.original.tier} />
        ),
      },
      {
        accessorKey: 'riskScore',
        header: 'Risk Score',
        cell: ({ row }) => (
          <span className="font-mono font-semibold text-fg tabular-aml">
            {Math.round(row.original.riskScore * 100)}%
          </span>
        ),
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => (
          <div className="font-mono tabular-aml">
            <span className="font-semibold text-fg block">
              {formatCurrencyAmount(row.original.amount * 120, 'USD', 'en')}
            </span>
            <span className="text-xs text-muted">
              {formatCurrencyAmount(row.original.amountBdt, 'BDT', 'en')}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'rail',
        header: 'Channel',
        cell: ({ row }) => (
          <span className="text-muted">{row.original.rail}</span>
        ),
      },
      {
        accessorKey: 'typologyBadge',
        header: 'Pattern',
        cell: ({ row }) => <Badge variant="neutral">{row.original.typologyBadge}</Badge>,
      },
      {
        accessorKey: 'slaMinutesLeft',
        header: 'Due In',
        cell: ({ row }) => (
          <span
            className={`font-mono font-semibold tabular-aml ${
              row.original.slaMinutesLeft <= 45 ? 'text-tier-1' : 'text-muted'
            }`}
          >
            {row.original.slaMinutesLeft}m
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <Badge variant={row.original.status === 'QUARANTINED' ? 'critical' : 'info'}>
            {formatEnumLabel(row.original.status)}
          </Badge>
        ),
      },
    ],
    []
  );

  const facets = useMemo<DataTableFacet<CommercialAlert>[]>(
    () => [
      {
        id: 'tier',
        label: 'Decision',
        accessor: (r) => r.tier,
        options: [
          { value: 'Tier 1 Hold', label: 'Tier 1 Hold' },
          { value: 'Tier 2 Review', label: 'Tier 2 Review' },
          { value: 'Tier 3 Clear', label: 'Tier 3 Clear' },
        ],
      },
      {
        id: 'rail',
        label: 'Channel',
        accessor: (r) => r.rail,
        options: [
          { value: 'SWIFT MT700 (LC)', label: 'SWIFT MT700' },
          { value: 'SWIFT MT103', label: 'SWIFT MT103' },
          { value: 'ISO 20022 pacs.008', label: 'ISO 20022 pacs.008' },
          { value: 'BEFTN / Cash Counter', label: 'Cash / BEFTN' },
          { value: 'RTGS / MFS', label: 'RTGS / MFS' },
        ],
      },
      {
        id: 'sla',
        label: 'Urgency',
        accessor: (r) => (r.slaMinutesLeft <= 60 ? '< 60m Urgent' : '>= 60m Standard'),
        options: [
          { value: '< 60m Urgent', label: '< 60m Urgent' },
          { value: '>= 60m Standard', label: '>= 60m Standard' },
        ],
      },
      {
        id: 'status',
        label: 'Status',
        accessor: (r) => r.status,
        options: [
          { value: 'PENDING_TRIAGE', label: 'Pending Triage' },
          { value: 'UNDER_INVESTIGATION', label: 'Under Investigation' },
          { value: 'QUARANTINED', label: 'Quarantined' },
          { value: 'FALSE_POSITIVE_DISMISSED', label: 'Dismissed FP' },
        ],
      },
    ],
    []
  );

  const inspectorBody = selectedAlert ? (
    <div className="space-y-4 text-xs">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <RiskPill tier={toRiskTier(selectedAlert.tierCode)} label={selectedAlert.tier} />
        <Badge variant="neutral">{selectedAlert.typologyBadge}</Badge>
      </div>

      {/* Rule 14: SLA Urgency explicitly in words */}
      <div
        role="status"
        className={`rounded-lg border px-3 py-2 text-xs font-medium ${
          selectedAlert.tierCode === 1
            ? 'bg-tier1-crimson-bg border-tier1-crimson-border text-tier-1'
            : selectedAlert.tierCode === 2
              ? 'bg-tier2-amber-bg border-tier2-amber-border text-tier-2'
              : 'bg-surface border-line text-muted'
        }`}
      >
        {formatSlaUrgency(selectedAlert.tierCode, selectedAlert.slaMinutesLeft)}
      </div>

      <div className="grid grid-cols-2 gap-2.5 tabular-aml">
        <div className="rounded-lg bg-surface border border-line p-3">
          <span className="text-muted block">Risk Score (Simulated)</span>
          <span className="font-mono text-lg font-semibold text-tier-1">
            {(selectedAlert.riskScore * 100).toFixed(1)}%
          </span>
        </div>
        <div className="rounded-lg bg-surface border border-line p-3">
          <span className="text-muted block">Amount</span>
          <span className="font-mono text-lg font-semibold text-fg">
            {formatCurrencyAmount(selectedAlert.amount * 120, 'USD', 'en')}
          </span>
          <span className="font-mono text-xs text-muted block">
            {formatCurrencyAmount(selectedAlert.amountBdt, 'BDT', 'en')}
          </span>
        </div>
      </div>

      <div className="rounded-lg bg-surface border border-line p-3 space-y-2">
        <span className="font-semibold text-fg block">Why This Was Flagged</span>
        <QuotedText className="text-xs text-muted leading-relaxed pl-2">
          {selectedAlert.whyFlagged}
        </QuotedText>
        <div className="grid grid-cols-2 gap-2 pt-2 mt-1 border-t border-line font-mono tabular-aml">
          <div>
            <span className="text-muted block font-sans">Transfer Burst Speed</span>
            <span className="text-tier-2 font-semibold">
              {selectedAlert.velocityBurstScore.toFixed(1)} transfers / hr
            </span>
          </div>
          <div>
            <span className="text-muted block font-sans">Pass-Through Flow</span>
            <span className="text-accent font-semibold">
              {Math.round(selectedAlert.flowConservationRatio * 100)}% passed onward
            </span>
          </div>
        </div>
      </div>

      {/* P1 Research Feature: Burst-Aware Velocity Timeline + Conformal Control Band */}
      <div className="rounded-lg bg-surface border border-line p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-fg">Burst Timeline &amp; Conformal Control (Sim.)</span>
          <span className="font-mono text-xs text-accent">τ_hold ≥ 81.2% · α = 0.01</span>
        </div>
        <div className="grid grid-cols-8 gap-1 items-end h-10 pt-1" aria-label="Hourly transfer burst spark bars">
          {[14, 18, 12, 22, 28, 45, 76, 98].map((h, i) => {
            const scaled = Math.min(100, Math.round(h * Math.max(0.4, selectedAlert.velocityBurstScore / 4)));
            return (
              <div
                key={i}
                className={`rounded-xs ${i >= 6 ? 'bg-tier-1' : i >= 5 ? 'bg-tier-2' : 'bg-accent/45'}`}
                style={{ height: `${Math.max(12, scaled)}%` }}
              />
            );
          })}
        </div>
        {selectedAlert.tierCode === 2 ? (
          <p className="text-xs text-tier-2 leading-relaxed">
            <strong>Tier 2 Ambiguity Explanation:</strong> Score ({(selectedAlert.riskScore * 100).toFixed(1)}%) sits inside the class-conditional uncertainty region [18.5%, 81.2%), yielding prediction set{' '}
            <span className="font-mono">{'{Hold, Clear}'}</span> until human officer corroboration.
          </p>
        ) : (
          <p className="text-xs text-muted leading-relaxed">
            <strong>Conformal Decision Set:</strong> Deterministic <span className="font-mono">{'{Hold}'}</span> singleton exceeding upper risk-controlled threshold τ = 0.812.
          </p>
        )}
      </div>

      {/* P1 Research Feature: 3-Hop Subgraph Motif */}
      <div className="rounded-lg bg-surface border border-line p-3 space-y-2">
        <span className="font-semibold text-fg block">3-Hop Subgraph Motif</span>
        <div className="flex items-center justify-between gap-1 text-xs font-mono">
          <span className="px-2 py-1 rounded bg-panel border border-line truncate max-w-[115px]">
            {selectedAlert.account}
          </span>
          <span className="text-muted">→</span>
          <span className="px-2 py-1 rounded bg-panel border border-accent/40 text-accent truncate max-w-[100px]">
            {selectedAlert.bic}
          </span>
          <span className="text-muted">→</span>
          <span className="px-2 py-1 rounded bg-panel border border-tier-1/40 text-tier-1 truncate max-w-[115px]">
            {selectedAlert.counterpartyBic}
          </span>
        </div>
      </div>

      <div className="rounded-lg bg-surface border border-line p-3 space-y-2">
        <span className="font-semibold text-fg block">
          Transfer Details ({selectedAlert.wirePayload?.messageType || selectedAlert.rail})
        </span>
        <div className="grid grid-cols-1 gap-1.5 text-xs font-mono">
          <div>
            <span className="text-muted">Sender: </span>
            <span className="text-fg">
              {selectedAlert.wirePayload?.orderingCustomer || selectedAlert.entityName}
            </span>
          </div>
          <div>
            <span className="text-muted">Sender Bank: </span>
            <span className="text-accent">{selectedAlert.bic}</span>
          </div>
          <div>
            <span className="text-muted">Receiver: </span>
            <span className="text-fg">
              {selectedAlert.wirePayload?.beneficiaryCustomer || selectedAlert.counterpartyName}
            </span>
          </div>
          <div>
            <span className="text-muted">Receiver Bank: </span>
            <span className="text-accent-2">{selectedAlert.counterpartyBic}</span>
          </div>
          <div>
            <span className="text-muted">Payment Note: </span>
            <span className="text-muted">
              {selectedAlert.wirePayload?.remittanceInfo || selectedAlert.typology}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="font-semibold text-fg block">Tags</span>
        <MultiSelect
          selected={inspectorTags}
          onChange={setInspectorTags}
          allowCreate
          options={[
            { value: 'TBML_ASYCUDA', label: 'TBML ASYCUDA' },
            { value: 'BFIU_PRIORITY', label: 'BFIU Priority' },
            { value: 'CTR_STRUCTURING', label: 'CTR Structuring' },
            { value: 'FALSE_POSITIVE', label: 'False Positive' },
          ]}
        />
      </div>

      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
        <Button
          variant="secondary"
          size="sm"
          icon={GitBranch}
          onClick={() => router.push(`/graph?node=${encodeURIComponent(selectedAlert.account)}`)}
        >
          Graph Studio
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={MailQuestion}
          onClick={() => router.push('/rfi')}
        >
          Dispatch RFI
        </Button>
        <Button
          variant="primary"
          size="sm"
          icon={FolderPlus}
          disabled={isReadOnlyAuditor}
          title={isReadOnlyAuditor ? 'Read-only auditor role cannot escalate cases' : 'Escalate alert to docket (E)'}
          onClick={() => {
            const c = escalateToCase(selectedAlert.id);
            router.push(`/cases/${c.id}`);
          }}
        >
          Escalate
        </Button>
        <Button
          variant="danger"
          size="sm"
          icon={Lock}
          disabled={isReadOnlyAuditor}
          title={isReadOnlyAuditor ? 'Read-only auditor role cannot freeze accounts' : '4-Eyes account freeze (F)'}
          onClick={() =>
            setFourEyesModalOpen(true, {
              actionType: 'ACCOUNT_FREEZE',
              actionTitle: `Emergency Freeze: ${selectedAlert.account}`,
              targetId: selectedAlert.account,
            })
          }
        >
          Freeze
        </Button>
      </div>
    </div>
  ) : null;

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Alert Queue"
        subtitle="Filter, inspect, and act on flagged transfers."
        badge={
          <Badge variant="accent" dot>
            {getOpenAlertsCount(alerts).toLocaleString()} Active
          </Badge>
        }
        actions={
          <SegmentedControl
            ariaLabel="Saved triage views"
            value={savedView}
            onChange={(v) => {
              if (v === 'T1_URGENT') void setQueryState({ tier: 'T1', rail: 'ALL' });
              else if (v === 'T2_CAL') void setQueryState({ tier: 'T2', rail: 'ALL' });
              else if (v === 'TBML') void setQueryState({ tier: 'ALL', rail: 'MT700' });
              else void setQueryState({ tier: 'ALL', rail: 'ALL' });
            }}
            options={[
              { value: 'ALL', label: 'All' },
              { value: 'T1_URGENT', label: 'T1 Urgent' },
              { value: 'T2_CAL', label: 'T2 Review' },
              { value: 'TBML', label: 'TBML' },
            ]}
          />
        }
      />

      <DataTable
        data={visibleAlerts}
        columns={columns}
        facets={facets}
        stickyColumnId="id"
        searchValue={queryState.q}
        onSearchChange={(q) => void setQueryState({ q })}
        density={densityMode}
        onDensityChange={setDensityMode}
        onRowClick={(row) => setSelectedAlertId(row.id)}
        bulkHandlers={{
          onEscalate: (rows) => escalateToCase(rows.map((r) => r.id)),
          onDispatchRfi: (rows) => {
            const first = rows[0];
            if (first) {
              router.push(
                `/rfi?entity=${encodeURIComponent(first.entityName)}&account=${encodeURIComponent(first.account)}${
                  first.caseId ? `&caseId=${encodeURIComponent(first.caseId)}` : ''
                }`
              );
            } else {
              router.push('/rfi');
            }
          },
          onFreezeFourEyes: (rows) =>
            setFourEyesModalOpen(true, {
              actionType: 'BATCH_ACCOUNT_FREEZE',
              actionTitle: `Batch Freeze (${rows.length} Accounts)`,
              targetId: rows[0]?.account || 'BATCH',
              onApproved: () => {
                rows.forEach((r) => {
                  void useAppStore
                    .getState()
                    .freezeAccount(r.account, `Dual-approved batch hold on ${r.id}`);
                });
              },
            }),
          onDismissFp: (rows) =>
            batchDismissAlerts(
              rows.map((r) => r.id),
              'Bulk False Positive Disposition'
            ),
          onUndoDismiss: () => toast.info('Batch dismissal reverted'),
        }}
      />

      {!isMobile ? (
        <Drawer
          open={Boolean(selectedAlert)}
          onOpenChange={(open) => {
            if (!open) void setQueryState({ alert: '' });
          }}
          title={selectedAlert ? `${selectedAlert.id} · ${selectedAlert.entityName}` : 'Inspector'}
          description={selectedAlert ? `${selectedAlert.rail} · SLA ${selectedAlert.slaMinutesLeft}m` : ''}
        >
          {inspectorBody}
        </Drawer>
      ) : (
        <MobileSheet
          open={Boolean(selectedAlert)}
          onOpenChange={(open) => {
            if (!open) void setQueryState({ alert: '' });
          }}
          title={selectedAlert ? selectedAlert.id : 'Alert Inspector'}
          description={selectedAlert?.entityName}
        >
          {inspectorBody}
        </MobileSheet>
      )}
    </div>
  );
}
