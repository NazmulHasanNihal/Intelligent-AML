'use client';

import React, { useMemo, useState } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { FileCheck2, Search } from 'lucide-react';
import { useTwinStore } from '@/store/twin-store';
import { formatEnumLabel } from '@/lib/compliance/labels';
import type { TwinTransaction } from '@/lib/twin/types';
import { Badge, DataTable, Drawer, Input, PageHeader, RiskPill, type DataTableFacet } from '@/components/ui';

export default function TransactionExplorerPage() {
  const { transactions } = useTwinStore();
  const [search, setSearch] = useState('');
  const [selectedTx, setSelectedTx] = useState<TwinTransaction | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        t.sourceAccountId.toLowerCase().includes(q) ||
        t.destinationAccountId.toLowerCase().includes(q) ||
        t.rail.toLowerCase().includes(q) ||
        (t.typology || '').toLowerCase().includes(q)
    );
  }, [transactions, search]);

  const columns = useMemo<ColumnDef<TwinTransaction, unknown>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Transaction ID',
        cell: ({ row }) => <span className="font-mono font-semibold text-accent">{row.original.id}</span>,
      },
      {
        accessorKey: 'sourceAccountId',
        header: 'From -> To',
        cell: ({ row }) => (
          <div className="font-mono text-xs">
            <span className="text-fg">{row.original.sourceAccountId}</span>
            <span className="text-muted mx-1">→</span>
            <span className="text-muted">{row.original.destinationAccountId}</span>
          </div>
        ),
      },
      {
        accessorKey: 'rail',
        header: 'Rail / Channel',
        cell: ({ row }) => (
          <div className="text-xs">
            <span className="font-medium text-fg block">{row.original.rail}</span>
            <span className="text-muted">{formatEnumLabel(row.original.channel)}</span>
          </div>
        ),
      },
      {
        accessorKey: 'convertedAmountUsd',
        header: 'Amount',
        cell: ({ row }) => (
          <div className="font-mono tabular-aml">
            <span className="font-semibold text-fg block">
              {row.original.currency} {row.original.amount.toLocaleString()}
            </span>
            <span className="text-muted">${row.original.convertedAmountUsd.toFixed(2)} USD</span>
          </div>
        ),
      },
      {
        accessorKey: 'decisionTier',
        header: 'Risk',
        cell: ({ row }) => (
          <RiskPill
            tier={row.original.decisionTier === 1 ? 'tier-1' : row.original.decisionTier === 2 ? 'tier-2' : 'tier-3'}
            label={`${Math.round(row.original.riskScore * 100)}%`}
          />
        ),
      },
      {
        accessorKey: 'lifecycleState',
        header: 'Lifecycle',
        cell: ({ row }) => (
          <Badge variant={row.original.lifecycleState === 'SETTLED' ? 'cleared' : 'review'}>
            {formatEnumLabel(row.original.lifecycleState)}
          </Badge>
        ),
      },
    ],
    []
  );

  const facets = useMemo<DataTableFacet<TwinTransaction>[]>(
    () => [
      {
        id: 'lifecycleState',
        label: 'Status',
        accessor: (r) => r.lifecycleState,
        options: [
          { value: 'SETTLED', label: 'Settled' },
          { value: 'ON_HOLD', label: 'On Hold' },
          { value: 'SETTLEMENT_PENDING', label: 'Pending' },
          { value: 'REVERSED', label: 'Reversed' },
        ],
      },
      {
        id: 'rail',
        label: 'Rail',
        accessor: (r) => r.rail,
        options: [
          { value: 'RTGS', label: 'RTGS' },
          { value: 'BEFTN', label: 'BEFTN' },
          { value: 'MFS_BKASH', label: 'bKash MFS' },
          { value: 'SWIFT_MT103', label: 'SWIFT MT103' },
          { value: 'ISO20022_PACS008', label: 'ISO 20022 pacs.008' },
        ],
      },
    ],
    []
  );

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Transaction Explorer"
        subtitle="Inspect end-to-end payment lifecycle transitions, FX conversions, fee postings, and rule attribution."
        badge={<Badge variant="accent" dot>{transactions.length.toLocaleString()} Ledger Records</Badge>}
      />

      <div className="max-w-sm">
        <Input
          placeholder="Search tx ID, account, rail, typology..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        facets={facets}
        stickyColumnId="id"
        onRowClick={(row) => setSelectedTx(row)}
      />

      <Drawer
        open={Boolean(selectedTx)}
        onOpenChange={(open) => {
          if (!open) setSelectedTx(null);
        }}
        title={selectedTx ? `${selectedTx.id} · ${selectedTx.rail}` : 'Transaction Detail'}
        description={selectedTx ? `Journal ${selectedTx.journalId || 'Pending'} · ${formatEnumLabel(selectedTx.lifecycleState)}` : ''}
      >
        {selectedTx && (
          <div className="space-y-3 text-xs">
            <div className="rounded-lg border border-line bg-surface p-3 space-y-1 font-mono">
              <div className="text-muted">Source: <span className="text-fg">{selectedTx.sourceAccountId}</span></div>
              <div className="text-muted">Destination: <span className="text-fg">{selectedTx.destinationAccountId}</span></div>
              <div className="text-muted">Fee Posted: <span className="text-fg">{selectedTx.currency} {selectedTx.feeAmount}</span></div>
              <div className="text-muted">Corridor: <span className="text-fg">{selectedTx.originCountry} → {selectedTx.destinationCountry}</span></div>
              <div className="text-muted">Ground Truth Label: <span className="text-accent">{selectedTx.groundTruthLabel === 1 ? `Injected Scenario (${selectedTx.typology})` : 'Normal Traffic'}</span></div>
            </div>

            <div className="rounded-lg border border-line bg-surface p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-fg">
                <FileCheck2 className="w-3.5 h-3.5 text-accent" />
                <span>Detection Attribution &amp; Explanation</span>
              </div>
              <p className="text-muted leading-relaxed">{selectedTx.explanationSummary}</p>
              {selectedTx.triggeredRules.length > 0 && (
                <ul className="space-y-1 pt-1 border-t border-line">
                  {selectedTx.triggeredRules.map((hit) => (
                    <li key={hit.ruleId} className="text-muted">
                      <span className="font-mono text-fg">{hit.ruleId}</span> (v{hit.version}): {hit.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
