'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowDownUp,
  Check,
  Columns3,
  Download,
  Filter,
  FolderPlus,
  MailQuestion,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, sanitizeCsvCell } from '@/lib/utils';
import {
  Button,
  EmptyState,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
} from './primitives';

export interface FacetOption {
  value: string;
  label: string;
}

export interface DataTableFacet<TData> {
  id: string;
  label: string;
  accessor: (row: TData) => string;
  options: FacetOption[];
}

export interface DataTableBulkHandlers<TData> {
  onEscalate?: (rows: TData[]) => void;
  onDispatchRfi?: (rows: TData[]) => void;
  onFreezeFourEyes?: (rows: TData[]) => void;
  onDismissFp?: (rows: TData[]) => void;
  onUndoDismiss?: (rows: TData[]) => void;
}

export interface DataTableProps<TData extends { id: string }> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  facets?: DataTableFacet<TData>[];
  stickyColumnId?: string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  density?: 'compact' | 'comfortable';
  onDensityChange?: (density: 'compact' | 'comfortable') => void;
  onRowClick?: (row: TData) => void;
  bulkHandlers?: DataTableBulkHandlers<TData>;
  exportFileName?: string;
  maxHeightClassName?: string;
  className?: string;
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * tablecn-pattern Enterprise Data Grid built on `@tanstack/react-table` + `@tanstack/react-virtual`.
 */
export function DataTable<TData extends { id: string }>({
  data,
  columns,
  facets = [],
  stickyColumnId,
  searchPlaceholder = 'Search ID, entity, BIC, typology...',
  searchValue,
  onSearchChange,
  density: controlledDensity,
  onDensityChange,
  onRowClick,
  bulkHandlers,
  exportFileName = 'intelligent-aml-export',
  maxHeightClassName = 'max-h-[520px]',
  className,
}: DataTableProps<TData>) {
  const [internalDensity, setInternalDensity] = useState<'compact' | 'comfortable'>('compact');
  const density = controlledDensity ?? internalDensity;
  const setDensity = (next: 'compact' | 'comfortable') => {
    setInternalDensity(next);
    onDensityChange?.(next);
  };

  const [internalSearch, setInternalSearch] = useState('');
  const search = searchValue ?? internalSearch;
  const setSearch = (next: string) => {
    setInternalSearch(next);
    onSearchChange?.(next);
  };
  const [activeFacets, setActiveFacets] = useState<Record<string, string[]>>({});
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const searchableStrings = useMemo(() => {
    const map = new Map<TData, string>();
    for (const row of data) {
      map.set(
        row,
        Object.values(row)
          .filter((v) => typeof v === 'string' || typeof v === 'number')
          .join(' ')
          .toLowerCase()
      );
    }
    return map;
  }, [data]);

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((row) => {
      for (const facet of facets) {
        const selectedValues = activeFacets[facet.id];
        if (selectedValues && selectedValues.length > 0) {
          const val = facet.accessor(row);
          if (!selectedValues.includes(val)) return false;
        }
      }
      if (!q) return true;
      return searchableStrings.get(row)?.includes(q) ?? false;
    });
  }, [data, facets, activeFacets, search, searchableStrings]);

  const selectionColumn = useMemo<ColumnDef<TData, unknown>>(
    () => ({
      id: '__select__',
      header: ({ table }) => (
        <input
          type="checkbox"
          aria-label="Select all visible rows"
          checked={table.getIsAllRowsSelected()}
          onChange={table.getToggleAllRowsSelectedHandler()}
          className="h-4 w-4 rounded border-line accent-accent cursor-pointer"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          aria-label={`Select row ${row.original.id}`}
          checked={row.getIsSelected()}
          onClick={(e) => e.stopPropagation()}
          onChange={row.getToggleSelectedHandler()}
          className="h-4 w-4 rounded border-line accent-accent cursor-pointer"
        />
      ),
      size: 40,
      enableSorting: false,
      enableHiding: false,
    }),
    []
  );

  const allColumns = useMemo(
    () => [selectionColumn, ...columns],
    [selectionColumn, columns]
  );

  const table = useReactTable({
    data: filteredData,
    columns: allColumns,
    getRowId: (row) => row.id,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
    enableRowSelection: true,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const rows = table.getRowModel().rows;
  const scrollParentRef = useRef<HTMLDivElement>(null);
  const rowHeight = density === 'compact' ? 40 : 52;

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => rowHeight,
    overscan: 8,
  });

  const selectedRows = useMemo(
    () => table.getSelectedRowModel().rows.map((r) => r.original),
    [table, rowSelection]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && Object.keys(rowSelection).length > 0) {
        setRowSelection({});
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rowSelection]);

  const toggleFacetValue = (facetId: string, val: string) => {
    setActiveFacets((prev) => {
      const current = prev[facetId] ?? [];
      const next = current.includes(val)
        ? current.filter((v) => v !== val)
        : [...current, val];
      return { ...prev, [facetId]: next };
    });
  };

  const activeFacetCount = Object.values(activeFacets).reduce(
    (sum, list) => sum + list.length,
    0
  );
  const hasFilters = activeFacetCount > 0 || search.trim().length > 0;

  const resetAllFilters = () => {
    setSearch('');
    setActiveFacets({});
    setSorting([]);
  };

  const handleExportCsv = (targetRows: TData[]) => {
    if (targetRows.length === 0) return;
    const keys = Object.keys(targetRows[0] as Record<string, unknown>);
    const headerLine = keys.map(sanitizeCsvCell).join(',');
    const bodyLines = targetRows.map((r) =>
      keys.map((k) => sanitizeCsvCell((r as Record<string, unknown>)[k])).join(',')
    );
    downloadBlob(`${exportFileName}.csv`, [headerLine, ...bodyLines].join('\n'), 'text/csv;charset=utf-8');
    toast.success(`Exported ${targetRows.length} rows to CSV`, {
      description: 'Spreadsheet formula-injection protection applied.',
    });
  };

  const handleExportJson = (targetRows: TData[]) => {
    if (targetRows.length === 0) return;
    downloadBlob(
      `${exportFileName}.json`,
      JSON.stringify(targetRows, null, 2),
      'application/json;charset=utf-8'
    );
    toast.success(`Exported ${targetRows.length} rows to JSON`);
  };

  const handleDismissFp = () => {
    const snapshot = [...selectedRows];
    if (bulkHandlers?.onDismissFp) {
      bulkHandlers.onDismissFp(snapshot);
    }
    setRowSelection({});
    toast.success(`Dismissed ${snapshot.length} alert(s) as False Positive`, {
      description: 'Decision logged to compliance audit chain.',
      action: {
        label: 'Undo',
        onClick: () => {
          bulkHandlers?.onUndoDismiss?.(snapshot);
          toast.info(`Restored ${snapshot.length} alert(s) to queue`);
        },
      },
    });
  };

  const virtualItems = rowVirtualizer.getVirtualItems();
  const paddingTop = virtualItems.length > 0 ? virtualItems[0]!.start : 0;
  const paddingBottom =
    virtualItems.length > 0
      ? rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1]!.end
      : 0;

  return (
    <div className={cn('space-y-3 w-full max-w-full', className)}>
      {/* Toolbar: Search, Linear Faceted Popover, Column Visibility, Density */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel p-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search
              className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-10 w-full rounded-lg border border-line bg-surface pl-8 pr-3 text-base text-fg placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>

          {facets.length > 0 && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="secondary" size="sm" icon={Filter} className="h-9">
                  <span>Filters</span>
                  {activeFacetCount > 0 && (
                    <span className="ml-1 rounded-full bg-accent/20 text-accent px-1.5 py-0.5 text-xs font-mono tabular-aml">
                      {activeFacetCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 max-h-96 overflow-y-auto space-y-3 p-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <span className="text-xs font-semibold text-fg">Faceted Compliance Filters</span>
                  {activeFacetCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveFacets({})}
                      className="text-xs font-mono text-accent hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {facets.map((facet) => {
                  const selectedSet = activeFacets[facet.id] ?? [];
                  return (
                    <div key={facet.id} className="space-y-1.5">
                      <span className="text-xs font-mono uppercase tracking-wider text-muted block">
                        {facet.label}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {facet.options.map((opt) => {
                          const active = selectedSet.includes(opt.value);
                          const count = data.filter((r) => facet.accessor(r) === opt.value).length;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => toggleFacetValue(facet.id, opt.value)}
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs cursor-pointer transition-colors',
                                active
                                  ? 'border-accent bg-accent/15 text-accent font-semibold'
                                  : 'border-line bg-surface text-muted hover:text-fg'
                              )}
                            >
                              <span>{opt.label}</span>
                              <span className="font-mono text-xs opacity-75 tabular-aml">
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </PopoverContent>
            </Popover>
          )}

          {hasFilters && (
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={resetAllFilters} className="h-9">
              Reset
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" icon={Columns3} className="h-9">
                Columns
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-56 p-2 space-y-1">
              <span className="text-xs font-mono text-muted px-2 py-1 block">Visible Columns</span>
              {table
                .getAllLeafColumns()
                .filter((col) => col.getCanHide())
                .map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={col.getToggleVisibilityHandler()}
                    className="w-full flex items-center justify-between rounded-md px-2 py-1.5 text-xs text-fg hover:bg-surface cursor-pointer"
                  >
                    <span className="capitalize truncate">
                      {typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id}
                    </span>
                    {col.getIsVisible() && (
                      <Check className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={1.5} />
                    )}
                  </button>
                ))}
            </PopoverContent>
          </Popover>

          <SegmentedControl
            ariaLabel="Table row density"
            value={density}
            onChange={setDensity}
            options={[
              { value: 'compact', label: 'Compact', icon: SlidersHorizontal },
              { value: 'comfortable', label: 'Comfort' },
            ]}
          />
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeFacetCount > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Active filters">
          {facets.flatMap((facet) =>
            (activeFacets[facet.id] ?? []).map((val) => (
              <span
                key={`${facet.id}:${val}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-xs font-mono text-accent"
              >
                <span>
                  {facet.label}: {val}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${facet.label} ${val}`}
                  onClick={() => toggleFacetValue(facet.id, val)}
                  className="hover:text-fg cursor-pointer"
                >
                  <X className="w-3 h-3" strokeWidth={1.5} />
                </button>
              </span>
            ))
          )}
        </div>
      )}

      {/* Virtualized Table Container (Zero Horizontal Page Overflow) */}
      {rows.length === 0 ? (
        <EmptyState
          title="No matching compliance records"
          description="Adjust your faceted filters or search query to inspect records."
          actionLabel={hasFilters ? 'Reset filters' : undefined}
          onAction={hasFilters ? resetAllFilters : undefined}
        />
      ) : (
        <div
          ref={scrollParentRef}
          className={cn(
            'relative w-full overflow-auto rounded-xl border border-line bg-panel',
            maxHeightClassName
          )}
        >
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-20 bg-surface border-b border-line">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => {
                    const isStickyLeft =
                      header.column.id === '__select__' ||
                      (stickyColumnId && header.column.id === stickyColumnId);
                    const canSort = header.column.getCanSort();
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        style={
                          header.column.id === '__select__'
                            ? { width: 40, left: 0 }
                            : stickyColumnId && header.column.id === stickyColumnId
                              ? { left: 40 }
                              : undefined
                        }
                        className={cn(
                          'px-3 py-2.5 font-mono text-xs font-semibold text-muted uppercase tracking-wider whitespace-nowrap select-none',
                          isStickyLeft && 'sticky z-30 bg-surface border-r border-line/60'
                        )}
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 hover:text-fg cursor-pointer"
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            <ArrowDownUp className="w-3 h-3 opacity-60" strokeWidth={1.5} />
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>

            <tbody>
              {paddingTop > 0 && (
                <tr aria-hidden="true">
                  <td colSpan={table.getVisibleLeafColumns().length} style={{ height: paddingTop }} />
                </tr>
              )}

              {virtualItems.map((virtualRow) => {
                const row = rows[virtualRow.index]!;
                const selected = row.getIsSelected();
                return (
                  <tr
                    key={row.id}
                    onClick={() => onRowClick?.(row.original)}
                    className={cn(
                      'border-b border-line/60 transition-colors',
                      onRowClick && 'cursor-pointer',
                      selected ? 'bg-accent/10' : 'hover:bg-surface/60'
                    )}
                    style={{ height: rowHeight }}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const isStickyLeft =
                        cell.column.id === '__select__' ||
                        (stickyColumnId && cell.column.id === stickyColumnId);
                      return (
                        <td
                          key={cell.id}
                          style={
                            cell.column.id === '__select__'
                              ? { width: 40, left: 0 }
                              : stickyColumnId && cell.column.id === stickyColumnId
                                ? { left: 40 }
                                : undefined
                          }
                          className={cn(
                            'px-3 whitespace-nowrap align-middle text-fg',
                            density === 'compact' ? 'py-1.5' : 'py-2.5',
                            isStickyLeft &&
                              cn(
                                'sticky z-10 border-r border-line/60',
                                selected ? 'bg-panel' : 'bg-panel'
                              )
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {paddingBottom > 0 && (
                <tr aria-hidden="true">
                  <td colSpan={table.getVisibleLeafColumns().length} style={{ height: paddingBottom }} />
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Smooth Floating Bulk Action Bar */}
      {selectedRows.length > 0 && (
        <div
          role="region"
          aria-label="Bulk selection actions"
          className={cn(
            'fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-1.5rem)]',
            'flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-panel/95 backdrop-blur-md px-3.5 py-2.5 shadow-2xl'
          )}
        >
          <span className="text-xs font-mono font-semibold text-accent px-2 tabular-aml">
            {selectedRows.length} selected
          </span>

          <div className="h-4 w-px bg-line hidden sm:block" aria-hidden="true" />

          <Button
            variant="secondary"
            size="sm"
            icon={FolderPlus}
            onClick={() => {
              bulkHandlers?.onEscalate?.(selectedRows);
              toast.success(`Escalated ${selectedRows.length} alert(s) to Case Management`);
              setRowSelection({});
            }}
          >
            Batch Escalate
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={MailQuestion}
            onClick={() => {
              bulkHandlers?.onDispatchRfi?.(selectedRows);
              toast.info(`Prepared RFI packet for ${selectedRows.length} entity/entities`);
              setRowSelection({});
            }}
          >
            Batch RFI
          </Button>

          <Button
            variant="danger"
            size="sm"
            icon={ShieldAlert}
            onClick={() => {
              bulkHandlers?.onFreezeFourEyes?.(selectedRows);
            }}
          >
            Batch Freeze (4-Eyes)
          </Button>

          <Button variant="outline" size="sm" icon={XCircle} onClick={handleDismissFp}>
            Dismiss FP
          </Button>

          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={() => handleExportCsv(selectedRows)}
          >
            CSV
          </Button>

          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={() => handleExportJson(selectedRows)}
          >
            JSON
          </Button>

          <button
            type="button"
            onClick={() => setRowSelection({})}
            aria-label="Clear selection (Esc)"
            className="ml-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-mono text-muted hover:text-fg hover:bg-surface cursor-pointer"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Esc</span>
          </button>
        </div>
      )}
    </div>
  );
}
