'use client';

import React, { useState } from 'react';
import { Check, ChevronDown, Plus, Tag, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from './primitives';

export interface MultiSelectOption {
  value: string;
  label: string;
  group?: string;
}

export interface MultiSelectProps {
  options: MultiSelectOption[];
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  allowCreate?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * diceui-pattern Multi-Select Combobox / Tag Input for /triage, /cases, /tbml, and /rules.
 */
export function MultiSelect({
  options,
  selected,
  onChange,
  placeholder = 'Select tags or typologies...',
  allowCreate = false,
  ariaLabel = 'Multi-select tag input',
  className,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(normalizedQuery) ||
      opt.value.toLowerCase().includes(normalizedQuery)
  );

  const toggleValue = (val: string) => {
    if (selected.includes(val)) {
      onChange(selected.filter((item) => item !== val));
    } else {
      onChange([...selected, val]);
    }
  };

  const handleCreate = () => {
    const clean = query.trim();
    if (!clean) return;
    if (!selected.includes(clean)) {
      onChange([...selected, clean]);
    }
    setQuery('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div
        className={cn(
          'flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 py-1.5 min-h-10',
          className
        )}
      >
        {selected.length === 0 && (
          <span className="text-xs text-muted px-1 select-none">{placeholder}</span>
        )}
        {selected.map((val) => {
          const match = options.find((o) => o.value === val);
          return (
            <span
              key={val}
              className="inline-flex items-center gap-1 rounded-md bg-surface border border-line px-2 py-0.5 text-xs font-mono text-fg"
            >
              <Tag className="w-3 h-3 text-accent shrink-0" strokeWidth={1.5} />
              <span>{match?.label ?? val}</span>
              <button
                type="button"
                onClick={() => toggleValue(val)}
                aria-label={`Remove ${match?.label ?? val}`}
                className="min-h-[24px] min-w-[24px] -my-0.5 -mr-1 inline-flex items-center justify-center rounded text-muted hover:text-tier-1 hover:bg-panel cursor-pointer"
              >
                <X className="w-3 h-3" strokeWidth={1.5} />
              </button>
            </span>
          );
        })}

        <PopoverTrigger asChild>
          <button
            type="button"
            aria-expanded={open}
            className="ml-auto inline-flex items-center gap-1 rounded-md min-h-[26px] px-2 py-1 text-xs font-mono text-muted hover:text-fg hover:bg-surface cursor-pointer"
          >
            <span>Add</span>
            <span className="sr-only">{ariaLabel}</span>
            <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </PopoverTrigger>
      </div>

      <PopoverContent className="w-72 p-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter tags..."
          aria-label="Filter selectable tags"
          className="w-full h-10 rounded-md border border-line bg-surface px-2.5 text-base text-fg placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />

        <div role="listbox" aria-multiselectable="true" className="mt-2 max-h-48 overflow-y-auto space-y-0.5">
          {filtered.map((opt) => {
            const isSelected = selected.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => toggleValue(opt.value)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs text-left cursor-pointer transition-colors',
                  isSelected ? 'bg-accent/15 text-accent font-semibold' : 'text-fg hover:bg-surface'
                )}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />}
              </button>
            );
          })}

          {filtered.length === 0 && !allowCreate && (
            <p className="py-3 text-center text-xs text-muted">No matching options</p>
          )}

          {allowCreate && query.trim() && !options.some((o) => o.value === query.trim()) && (
            <button
              type="button"
              onClick={handleCreate}
              className="w-full flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-accent hover:bg-accent/10 cursor-pointer font-mono"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Create tag &ldquo;{query.trim()}&rdquo;</span>
            </button>
          )}
        </div>

        {selected.length > 0 && (
          <div className="pt-2 mt-2 border-t border-line flex justify-end">
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs font-mono text-muted hover:text-fg cursor-pointer px-2 py-1"
            >
              Clear all ({selected.length})
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
