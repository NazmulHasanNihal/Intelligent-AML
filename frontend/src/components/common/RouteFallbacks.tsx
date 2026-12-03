'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button, Skeleton } from '@/components/ui';

export function RouteLoadingSkeleton() {
  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
      <Skeleton className="h-10 w-72" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <Skeleton className="h-80 w-full" />
    </div>
  );
}

export function RouteErrorRetry({
  error,
  reset,
  moduleName = 'Compliance Module',
}: {
  error: Error & { digest?: string };
  reset: () => void;
  moduleName?: string;
}) {
  return (
    <div className="p-6 max-w-2xl mx-auto my-8">
      <div
        role="alert"
        className="rounded-2xl border border-tier1-crimson-border bg-panel p-6 text-center space-y-4"
      >
        <div className="w-12 h-12 rounded-xl bg-tier1-crimson-bg text-tier-1 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" strokeWidth={1.5} />
        </div>
        <div>
          <h2 className="text-base font-semibold text-fg">{moduleName} Interrupted</h2>
          <p className="text-xs text-muted mt-1">
            {error.message || 'An unexpected rendering exception occurred.'}
          </p>
        </div>
        <Button variant="primary" size="sm" icon={RefreshCw} onClick={reset}>
          Retry Module
        </Button>
      </div>
    </div>
  );
}
