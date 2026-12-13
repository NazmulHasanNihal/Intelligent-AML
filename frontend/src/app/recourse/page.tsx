'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Lock,
  Radio,
  Send,
  ShieldAlert,
  Sliders,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatEnumLabel } from '@/lib/compliance/labels';
import { useAppStore } from '@/store/aml-store';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
  PageHeader,
  RiskPill,
  Slider,
} from '@/components/ui';

export default function InternalSensitivityCalibrationPage() {
  const { setFourEyesModalOpen, logAuditAction } = useAppStore();

  const [flowRatio, setFlowRatio] = useState(92); // 0.92
  const [hawkesBurst, setHawkesBurst] = useState(4.2);
  const [tbmlGapPct, setTbmlGapPct] = useState(210);
  const [webhookReceipt, setWebhookReceipt] = useState<string | null>(null);
  const [isDispatching, setIsDispatching] = useState(false);

  const calibratedOutcome = useMemo(() => {
    const score = Math.min(
      0.995,
      Math.max(
        0.02,
        (flowRatio / 100) * 0.42 + (hawkesBurst / 8) * 0.32 + (tbmlGapPct / 400) * 0.35
      )
    );
    const tier = score >= 0.812 ? 'tier-1' : score >= 0.185 ? 'tier-2' : 'tier-3';
    const set = tier === 'tier-1' ? 'Urgent Hold' : tier === 'tier-2' ? 'Officer Review' : 'Auto-Clear';
    return { score, tier, set } as const;
  }, [flowRatio, hawkesBurst, tbmlGapPct]);

  const dispatchCoreWebhook = () => {
    setFourEyesModalOpen(true, {
      actionType: 'CORE_WEBHOOK_HOLD',
      actionTitle: 'Dual-Approved Account Hold Test',
      targetId: 'BDM-0104-48291092',
      onApproved: async () => {
        setIsDispatching(true);
        try {
          const res = await fetch('/api/v1/webhooks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              connector: 'CORE_BANKING_ISO20022',
              eventType: 'ACCOUNT_HOLD_ACK',
              account: 'BDM-0104-48291092',
              amountUsd: 48500,
              rail: 'SWIFT MT700',
            }),
          });
          const data = await res.json();
          setWebhookReceipt(JSON.stringify({ httpStatus: res.status, ...data }, null, 2));
          await logAuditAction(
            'CORE_WEBHOOK_4EYES_SIMULATED',
            `Tested account hold callback ${data.webhookId || 'WHK'} (HTTP ${res.status}).`,
            'BDM-0104-48291092'
          );
          toast.success(`Hold Test Sent (HTTP ${res.status})`);
        } finally {
          setIsDispatching(false);
        }
      },
    });
  };

  return (
    <div className="p-3 sm:p-4 max-w-6xl mx-auto space-y-3">
      <PageHeader
        title={formatEnumLabel('MODULE_RECOURSE')}
        subtitle="Explain conformal tier boundaries, counterfactual feature perturbations, and anti-tipping safeguards (internal only)."
        badge={<Badge variant="critical" dot>INTERNAL ONLY · CONFIDENTIAL</Badge>}
        actions={
          <Link href="/rules">
            <Button variant="secondary" size="sm" icon={Sliders}>
              Open Rules Studio
            </Button>
          </Link>
        }
      />

      <div
        role="note"
        className="rounded-xl border border-tier1-crimson-border bg-tier1-crimson-bg p-4 flex items-start gap-3 text-xs"
      >
        <Lock className="w-4 h-4 text-tier-1 shrink-0 mt-0.5" strokeWidth={1.75} />
        <div className="space-y-1">
          <div className="font-semibold text-tier-1">
            Keep Investigation Reasons Private
          </div>
          <p className="text-fg">
            Alert weights and risk scores on this screen stay internal. Customer messages must only ask for normal business documents.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 rounded-xl bg-panel border border-line p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-fg flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-accent" strokeWidth={1.75} />
              What-If Controls
            </span>
            <RiskPill tier={calibratedOutcome.tier} />
          </div>

          <Slider
            label="Pass-Through Cash (%)"
            value={flowRatio}
            onChange={setFlowRatio}
            min={10}
            max={100}
            unit="%"
          />
          <Slider
            label="Transfer Speed"
            value={hawkesBurst}
            onChange={setHawkesBurst}
            min={0.5}
            max={8}
            step={0.1}
            unit="/hr"
          />
          <Slider
            label="Trade Price Gap (%)"
            value={tbmlGapPct}
            onChange={setTbmlGapPct}
            min={0}
            max={400}
            step={10}
            unit="%"
          />

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-line text-xs tabular-aml">
            <div className="rounded-lg bg-surface border border-line p-3">
              <span className="text-muted block">Risk Score</span>
              <span className="font-mono text-lg font-semibold text-fg">
                {Math.round(calibratedOutcome.score * 100)}%
              </span>
            </div>
            <div className="rounded-lg bg-surface border border-line p-3">
              <span className="text-muted block">Decision</span>
              <span className="text-lg font-semibold text-accent">{calibratedOutcome.set}</span>
            </div>
          </div>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary" size="sm" icon={FileText} className="w-full">
                Preview Customer Request Letter
              </Button>
            </DialogTrigger>
            <DialogContent
              title="Customer Document Request"
              description="Safe business wording with zero AML investigation terms."
            >
              <p className="text-xs text-fg leading-relaxed rounded-lg bg-surface border border-line p-3">
                Dear Customer, as part of our routine documentary trade and account verification procedures, please provide the commercial invoice and bill of entry for settlement reference LC-CTG-2026-9921 within 7 business days.
              </p>
            </DialogContent>
          </Dialog>
        </div>

        <div className="lg:col-span-6 rounded-xl bg-panel border border-line p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-fg flex items-center gap-2">
              <Radio className="w-4 h-4 text-accent" strokeWidth={1.75} />
              Core Bank Hold Test
            </span>
            <Badge variant="neutral">Webhook Test</Badge>
          </div>

          <p className="text-muted">
            Tests sending a dual-approved hold notice to the core banking system.
          </p>

          <Button
            variant="danger"
            size="md"
            icon={Send}
            loading={isDispatching}
            onClick={dispatchCoreWebhook}
            className="w-full"
          >
            Test Core Bank Hold Notice
          </Button>

          <pre
            tabIndex={0}
            aria-label="Core banking webhook delivery receipt"
            className="rounded-xl bg-surface border border-line p-3 font-mono text-xs text-accent min-h-[180px] overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {webhookReceipt || '// Awaiting 4-Eyes ratified webhook dispatch...'}
          </pre>
        </div>
      </div>
    </div>
  );
}
