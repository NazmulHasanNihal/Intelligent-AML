'use client';

import React from 'react';
import { Drawer as VaulDrawer } from 'vaul';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MobileSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  trigger?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Mobile-first swipe-to-close bottom drawer built on `vaul`.
 * Enforces >= 44x44px touch targets and accessible dialog labeling.
 */
export function MobileSheet({
  open,
  onOpenChange,
  title,
  description,
  trigger,
  children,
  className,
}: MobileSheetProps) {
  return (
    <VaulDrawer.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <VaulDrawer.Trigger asChild>{trigger}</VaulDrawer.Trigger>}
      <VaulDrawer.Portal>
        <VaulDrawer.Overlay className="fixed inset-0 z-50 bg-canvas/75 backdrop-blur-xs" />
        <VaulDrawer.Content
          className={cn(
            'isolate fixed inset-x-0 bottom-0 z-50 mt-24 flex max-h-[88dvh] flex-col rounded-t-2xl',
            'bg-panel border-t border-x border-line text-fg shadow-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
            className
          )}
        >
          <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-line" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-line">
            <div className="min-w-0">
              <VaulDrawer.Title className="text-sm font-semibold text-fg truncate">
                {title}
              </VaulDrawer.Title>
              {description && (
                <VaulDrawer.Description className="text-xs text-muted mt-0.5 truncate">
                  {description}
                </VaulDrawer.Description>
              )}
            </div>
            <VaulDrawer.Close
              aria-label="Close sheet"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-muted hover:text-fg hover:bg-surface cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </VaulDrawer.Close>
          </div>
          <div className="flex-1 overflow-y-auto p-4 pb-8">{children}</div>
        </VaulDrawer.Content>
      </VaulDrawer.Portal>
    </VaulDrawer.Root>
  );
}
