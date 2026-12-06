import React from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';

export default function AppLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="p-4 sm:p-6 max-w-[1440px] mx-auto space-y-4 animate-in fade-in duration-150"
    >
      <div className="rounded-xl bg-panel border border-line p-6 flex flex-col items-center justify-center gap-3">
        <BrandLogo variant="loading" animated />
        <p className="text-xs font-mono text-muted">
          Initializing financial crime surveillance telemetry...
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-28 rounded-xl bg-panel border border-line p-4 flex flex-col justify-between"
          >
            <div className="h-3 w-28 rounded bg-surface animate-pulse" />
            <div className="h-6 w-20 rounded bg-surface animate-pulse" />
            <div className="h-3 w-36 rounded bg-surface animate-pulse" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 h-56 rounded-xl bg-panel border border-line p-4 flex flex-col justify-between">
          <div className="h-4 w-40 rounded bg-surface animate-pulse" />
          <div className="h-40 w-full rounded-lg bg-surface animate-pulse" />
        </div>
        <div className="lg:col-span-3 h-56 rounded-xl bg-panel border border-line p-4 flex flex-col justify-between">
          <div className="h-4 w-32 rounded bg-surface animate-pulse" />
          <div className="h-36 w-full rounded-lg bg-surface animate-pulse" />
        </div>
        <div className="lg:col-span-4 h-56 rounded-xl bg-panel border border-line p-4 flex flex-col justify-between">
          <div className="h-4 w-44 rounded bg-surface animate-pulse" />
          <div className="h-36 w-full rounded-lg bg-surface animate-pulse" />
        </div>
      </div>
    </div>
  );
}
