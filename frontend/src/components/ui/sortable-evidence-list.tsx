'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FileCheck2,
  GripVertical,
  Hash,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface EvidenceRecordItem {
  id: string;
  title: string;
  category: string;
  sha256: string;
  timestamp: string;
}

export interface SortableEvidenceListProps {
  items: EvidenceRecordItem[];
  onReorder: (nextItems: EvidenceRecordItem[]) => void;
  onRemove?: (id: string) => void;
  className?: string;
}

/**
 * Accessible keyboard & drag-reorderable Evidence Custody List.
 */
export function SortableEvidenceList({
  items,
  onReorder,
  onRemove,
  className,
}: SortableEvidenceListProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= items.length || fromIndex === toIndex) return;
    const copy = [...items];
    const [moved] = copy.splice(fromIndex, 1);
    if (!moved) return;
    copy.splice(toIndex, 0, moved);
    onReorder(copy);
  };

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-muted">
        No ordered evidence exhibits attached yet.
      </div>
    );
  }

  return (
    <ol aria-label="Ordered evidence exhibits" className={cn('space-y-2', className)}>
      {items.map((item, idx) => (
        <li
          key={item.id}
          draggable
          onDragStart={() => setDragIndex(idx)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragIndex !== null) moveItem(dragIndex, idx);
            setDragIndex(null);
          }}
          className={cn(
            'flex items-center justify-between gap-3 rounded-lg border border-line bg-panel px-3 py-2.5 transition-colors',
            dragIndex === idx && 'border-accent bg-accent/10'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="text-muted cursor-grab active:cursor-grabbing shrink-0"
              aria-hidden="true"
            >
              <GripVertical className="w-4 h-4" strokeWidth={1.5} />
            </span>
            <span className="w-6 h-6 rounded-md bg-surface border border-line text-xs font-mono font-semibold text-fg flex items-center justify-center shrink-0 tabular-aml">
              {idx + 1}
            </span>
            <FileCheck2 className="w-4 h-4 text-accent shrink-0" strokeWidth={1.5} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-fg truncate">{item.title}</span>
                <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-surface border border-line text-muted">
                  {item.category}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-xs font-mono text-muted tabular-aml">
                <span className="inline-flex items-center gap-1 truncate">
                  <Hash className="w-3 h-3 shrink-0" strokeWidth={1.5} />
                  {item.sha256.slice(0, 12)}...
                </span>
                <span aria-hidden="true">•</span>
                <span>{item.timestamp}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => moveItem(idx, idx - 1)}
              disabled={idx === 0}
              aria-label={`Move ${item.title} up`}
              className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-md border border-line bg-surface text-muted hover:text-fg disabled:opacity-40 cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => moveItem(idx, idx + 1)}
              disabled={idx === items.length - 1}
              aria-label={`Move ${item.title} down`}
              className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-md border border-line bg-surface text-muted hover:text-fg disabled:opacity-40 cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={`Remove ${item.title}`}
                className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-md border border-line bg-surface text-muted hover:text-tier-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
