import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';
import { Badge, PageHeader } from '@/components/ui';

export default function PrivacyDraftPage() {
  return (
    <div className="min-h-screen-safe bg-canvas text-fg p-6 sm:p-10 max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Privacy Notice"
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
          <Shield className="w-4 h-4 text-accent" strokeWidth={1.5} />
          <span>1. Sovereign Air-Gap Data Residency</span>
        </div>
        <p>
          In private bank mode, all customer records, wire transfers, and tamper-proof audit logs stay inside the bank&apos;s own network.
        </p>
        <p className="text-fg font-semibold">2. Masked IDs &amp; 60s Audited View</p>
        <p>
          Account numbers, NIDs, and TINs are hidden by default. Showing them is limited to 60 seconds and recorded in the audit log.
        </p>
        <p className="text-fg font-semibold">3. Public Sandbox Telemetry</p>
        <p>
          Public demonstration sessions use strictly synthetic entities and contain zero real customer personal data.
        </p>
      </div>
    </div>
  );
}
