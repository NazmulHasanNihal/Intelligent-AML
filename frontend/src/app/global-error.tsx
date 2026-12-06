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
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 font-sans">
        <div className="max-w-lg w-full rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8 space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Workstation Recovery
          </div>
          <h1 className="text-xl font-semibold text-white">
            Something interrupted this compliance view
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Your workspace state remains safely stored in local sandbox storage. Retry loading this screen or return to Executive Overview.
          </p>
          {error?.message && (
            <div className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-[11px] font-mono text-rose-300 break-all">
              {error.message}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:opacity-95 cursor-pointer"
            >
              Retry Screen
            </button>
            <Link
              href="/app"
              className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:opacity-95"
            >
              Return to Overview
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
