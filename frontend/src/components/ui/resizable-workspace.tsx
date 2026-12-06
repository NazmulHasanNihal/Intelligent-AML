'use client';

import React, { useEffect, useState } from 'react';
import {
  Group,
  Panel,
  Separator,
  useGroupRef,
  type Layout,
} from 'react-resizable-panels';
import { GripVertical, PanelRightOpen, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MobileSheet } from './mobile-sheet';
import { Button } from './primitives';

export interface ResizableWorkspaceProps {
  storageKey: string;
  leftPane: React.ReactNode;
  rightPane: React.ReactNode;
  rightTitle?: string;
  rightDescription?: string;
  initialLayout?: Layout;
  leftMinSize?: string;
  rightMinSize?: string;
  className?: string;
}

const DEFAULT_SPLIT: Layout = { primary: 55, secondary: 45 };

function readLayoutCookie(cookieName: string): Layout | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${cookieName}=`));
  if (!match) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(match.split('=')[1] ?? ''));
    if (
      parsed &&
      typeof parsed.primary === 'number' &&
      typeof parsed.secondary === 'number'
    ) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Institutional split-pane workspace built on `react-resizable-panels` v4.
 * - Desktop (>= 1024px): Drag-resizable horizontal panes + keyboard handle + double-click 50/50 reset + cookie persistence.
 * - Mobile/Tablet (< 1024px): Collapses into vertical stack + `vaul` bottom drawer trigger.
 */
export function ResizableWorkspace({
  storageKey,
  leftPane,
  rightPane,
  rightTitle = 'Forensic Inspector',
  rightDescription = 'Contextual entity telemetry and compliance actions',
  initialLayout,
  leftMinSize = '30%',
  rightMinSize = '25%',
  className,
}: ResizableWorkspaceProps) {
  const cookieName = `aml_split_${storageKey}`;
  const groupRef = useGroupRef();
  const [isDesktop, setIsDesktop] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [layout, setLayout] = useState<Layout>(initialLayout ?? DEFAULT_SPLIT);

  useEffect(() => {
    const saved = readLayoutCookie(cookieName);
    if (saved) {
      setLayout(saved);
      groupRef.current?.setLayout(saved);
    }
  }, [cookieName, groupRef]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const handleLayoutChanged = (next: Layout) => {
    setLayout(next);
    if (typeof document !== 'undefined') {
      document.cookie = `${cookieName}=${encodeURIComponent(
        JSON.stringify(next)
      )}; path=/; max-age=2592000; SameSite=Lax`;
    }
  };

  const resetSplit = () => {
    const even: Layout = { primary: 50, secondary: 50 };
    groupRef.current?.setLayout(even);
    handleLayoutChanged(even);
  };

  if (!isDesktop) {
    return (
      <div className={cn('flex flex-col gap-3', className)}>
        <div className="flex items-center justify-end">
          <Button
            variant="secondary"
            size="touch"
            icon={PanelRightOpen}
            onClick={() => setDrawerOpen(true)}
          >
            {rightTitle}
          </Button>
        </div>
        <div className="min-w-0">{leftPane}</div>
        <div className="rounded-xl bg-panel border border-line p-4">{rightPane}</div>
        <MobileSheet
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          title={rightTitle}
          description={rightDescription}
        >
          {rightPane}
        </MobileSheet>
      </div>
    );
  }

  return (
    <div className={cn('w-full min-h-[540px] flex flex-col gap-2', className)}>
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={resetSplit}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-muted hover:text-fg px-2 py-1 rounded-md hover:bg-surface transition-colors cursor-pointer"
          title="Restore equal left/right workspace panel width"
        >
          <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
          <span>Reset Layout</span>
        </button>
      </div>

      <Group
        groupRef={groupRef}
        orientation="horizontal"
        defaultLayout={layout}
        onLayoutChanged={handleLayoutChanged}
        className="flex-1 min-h-[520px] rounded-xl border border-line bg-panel overflow-hidden"
      >
        <Panel id="primary" minSize={leftMinSize} className="min-w-0 overflow-auto p-4">
          {leftPane}
        </Panel>

        <Separator
          aria-label="Resize workspace panels (double-click to reset layout)"
          onDoubleClick={resetSplit}
          className={cn(
            'group relative flex w-2.5 items-center justify-center bg-surface border-x border-line',
            'hover:bg-accent/15 data-[separator=active]:bg-accent/25 transition-colors cursor-col-resize',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
          )}
        >
          <GripVertical
            className="w-3.5 h-3.5 text-muted group-hover:text-accent transition-colors"
            strokeWidth={1.5}
          />
        </Separator>

        <Panel id="secondary" minSize={rightMinSize} className="min-w-0 overflow-auto p-4 bg-surface/40">
          {rightPane}
        </Panel>
      </Group>
    </div>
  );
}
