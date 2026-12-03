import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';
import { Badge, PageHeader } from '@/components/ui';

export default function PrivacyDraftPage() {
  return (
    <div className="min-h-screen bg-canvas text-fg p-6 sm:p-10 max-w-4xl mx-auto space-y-6">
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
          In on-premises mode, all customer records, SWIFT messages, and WORM audit logs stay confined within the bank&apos;s private network with zero external egress.
        </p>
        <p className="text-fg font-semibold">2. Default PII Masking &amp; 60s Audited Reveal</p>
        <p>
          Account numbers, NIDs, and TINs remain masked by default. Unmasking is time-limited to 60 seconds and logged to the SHA-256 WORM ledger.
        </p>
        <p className="text-fg font-semibold">3. Public Sandbox Telemetry</p>
        <p>
          Public demonstration sessions use strictly synthetic entities and contain zero real customer personal data.
        </p>
      </div>
    </div>
  );
}
