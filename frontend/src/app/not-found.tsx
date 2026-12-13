import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Compass, ShieldAlert } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[75svh] bg-canvas text-fg flex items-center justify-center p-6">
      <div className="max-w-lg w-full rounded-2xl border border-line bg-panel p-6 sm:p-8 space-y-4 text-center shadow-surface">
        <div className="mx-auto w-11 h-11 rounded-xl border border-tier-2/30 bg-tier2-amber-bg flex items-center justify-center text-tier-2">
          <ShieldAlert className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1.5">
          <div className="text-xs font-mono uppercase tracking-wider text-muted">
            Error 404 · Route Not Found
          </div>
          <h1 className="text-xl font-semibold text-fg">
            Requested Compliance Page Does Not Exist
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            The requested address is not part of the Intelligent-AML compliance workstation. Return to Executive Overview or the public product page.
          </p>
        </div>
        <div className="flex flex-nowrap items-center justify-center gap-2.5 pt-2">
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-fg hover:opacity-95 transition-opacity whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5" strokeWidth={1.75} />
            Go to Executive Overview
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-medium text-fg hover:border-panel-border transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
            Public Home
          </Link>
        </div>
      </div>
    </div>
  );
}
