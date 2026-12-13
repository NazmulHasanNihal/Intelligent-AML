import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Lock } from 'lucide-react';
import { Badge, PageHeader } from '@/components/ui';

export default function CookiesDraftPage() {
  return (
    <div className="min-h-screen-safe bg-canvas text-fg p-6 sm:p-10 max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Cookie & Local Storage Notice"
        subtitle="Draft — requires counsel review before production bank deployment."
        badge={<Badge variant="review">Draft — requires counsel review</Badge>}
        actions={
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-accent hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            Back to Home
          </Link>
        }
      />

      <div className="rounded-xl border border-line bg-panel p-6 space-y-4 text-xs text-muted leading-relaxed">
        <div className="flex items-center gap-2 text-fg font-semibold">
          <Lock className="w-4 h-4 text-accent" strokeWidth={1.5} />
          <span>Strictly Essential Browser Storage Only</span>
        </div>
        <p>
          We store only non-tracking functional preferences: `aml_cookie_consent`, UI theme (`dark` | `light`), split-pane ratios (`aml_split_*`), and IndexedDB sandbox workspace state.
        </p>
        <p>
          Zero third-party analytics, advertising trackers, or external font/CDN requests are used anywhere in the application.
        </p>
      </div>
    </div>
  );
}
