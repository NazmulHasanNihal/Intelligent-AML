'use client';

import React from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen-safe bg-canvas text-fg flex items-center justify-center p-6 font-sans">
        <div className="max-w-lg w-full rounded-2xl border border-line bg-panel p-6 sm:p-8 space-y-4 shadow-elevated">
          <div className="text-xs font-mono uppercase tracking-wider text-muted">
            Workstation Recovery
          </div>
          <h1 className="text-xl font-semibold text-fg">
            Something interrupted this compliance view
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            Your workspace state remains safely stored in local sandbox storage. Retry loading this screen or return to Executive Overview.
          </p>
          {error?.digest && (
            <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs font-mono text-tier-1 break-all tabular-aml">
              Reference Digest: {error.digest}
            </div>
          )}
          <div className="flex flex-nowrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-fg hover:opacity-95 cursor-pointer whitespace-nowrap"
            >
              Retry Screen
            </button>
            <Link
              href="/app"
              className="rounded-lg border border-line bg-surface px-4 py-2 text-xs font-medium text-fg hover:bg-panel-raised whitespace-nowrap"
            >
              Return to Overview
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
