import React from 'react';
import { Skeleton } from '@/components/ui';

export default function AppLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="p-4 sm:p-6 max-w-[1440px] mx-auto space-y-4"
    >
      <span className="sr-only">Loading compliance workstation modules</span>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-28" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-28 rounded-xl bg-panel border border-line p-4 flex flex-col justify-between"
          >
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-3.5 w-36" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 h-56 rounded-xl bg-panel border border-line p-4 flex flex-col justify-between">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
        <div className="lg:col-span-7 rounded-xl bg-panel border border-line p-4 space-y-2.5">
          <Skeleton className="h-4 w-48" />
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-9 w-full rounded-md" />
          ))}
        </div>
      </div>
    </div>
  );
}
