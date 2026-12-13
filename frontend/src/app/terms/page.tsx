import React from 'react';
import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';
import { Badge, PageHeader } from '@/components/ui';

export default function TermsDraftPage() {
  return (
    <div className="min-h-screen-safe bg-canvas text-fg p-6 sm:p-10 max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Terms of Institutional Evaluation"
        subtitle="Draft — requires counsel review before commercial licensing."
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
          <FileText className="w-4 h-4 text-accent" strokeWidth={1.5} />
          <span>1. Evaluation Prototype Scope</span>
        </div>
        <p>
          Intelligent-AML Platform v3.5 is an institutional evaluation and research prototype. Outputs do not constitute legal advice or regulatory certification.
        </p>
        <p className="text-fg font-semibold">2. Mandatory 4-Eyes Human Sign-Off</p>
        <p>
          All account freezes, STR/SAR filings, and rule publications require independent Maker and Checker verification under MLPA 2012 and applicable FIU regulations.
        </p>
      </div>
    </div>
  );
}
