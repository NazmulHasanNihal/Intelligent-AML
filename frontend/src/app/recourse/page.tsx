'use client';

import React, { useMemo, useState } from 'react';
import {
  FileText,
  Lock,
  Radio,
  Send,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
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
    const set = tier === 'tier-1' ? 'Γ = { 1 }' : tier === 'tier-2' ? 'Γ = { 0, 1 }' : 'Γ = { 0 }';
    return { score, tier, set } as const;
  }, [flowRatio, hawkesBurst, tbmlGapPct]);

  const dispatchCoreWebhook = () => {
    setFourEyesModalOpen(true, {
      actionType: 'CORE_WEBHOOK_HOLD',
      actionTitle: '4-Eyes Core Banking Hold Simulation',
      targetId: 'BD22-EBLB-4829-1092-8823',
      onApproved: async () => {
        setIsDispatching(true);
        try {
          const res = await fetch('/api/v1/webhooks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              connector: 'CORE_BANKING_ISO20022',
              eventType: 'ACCOUNT_HOLD_ACK',
              account: 'BD22-EBLB-4829-1092-8823',
              amountUsd: 48500,
              rail: 'SWIFT MT700',
            }),
          });
          const data = await res.json();
          setWebhookReceipt(JSON.stringify({ httpStatus: res.status, ...data }, null, 2));
          await logAuditAction(
            'CORE_WEBHOOK_4EYES_SIMULATED',
            `Dispatched 4-Eyes webhook ${data.webhookId || 'WHK'} (HTTP ${res.status}).`,
            'BD22-EBLB-4829-1092-8823'
          );
          toast.success(`Webhook Delivered (HTTP ${res.status})`);
        } finally {
          setIsDispatching(false);
        }
      },
    });
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
      <PageHeader
        title="Internal Analyst Sensitivity & False-Positive Calibration"
        subtitle="Analyst Eyes Only — MLPA 2012 § 6 & 31 U.S.C. § 5318(g)(2) Anti-Tipping-Off Locked."
        badge={<Badge variant="critical" dot>INTERNAL ONLY · ANTI-TIPPING-OFF LOCKED</Badge>}
      />

      <div
        role="note"
        className="rounded-xl border border-tier1-crimson-border bg-tier1-crimson-bg p-4 flex items-start gap-3 text-xs"
      >
        <Lock className="w-4 h-4 text-tier-1 shrink-0 mt-0.5" strokeWidth={1.5} />
        <div className="space-y-1">
          <div className="font-semibold text-tier-1">
            Customer AML Decision Explanations Strictly Prohibited
          </div>
          <p className="text-fg">
            Sensitivity weights, Hawkes burst bounds, and conformal thresholds on this screen are restricted to internal AML analysts. Outbound customer notices may contain only neutral commercial documentation requests.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 rounded-xl bg-panel border border-line p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-fg flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-accent" strokeWidth={1.5} />
              Calibrated Sensitivity Sliders
            </span>
            <RiskPill tier={calibratedOutcome.tier} />
          </div>

          <Slider
            label="Flow Conservation (Φ_flow %)"
            value={flowRatio}
            onChange={setFlowRatio}
            min={10}
            max={100}
            unit="%"
          />
          <Slider
            label="Hawkes Arrival Burst (λ_u)"
            value={hawkesBurst}
            onChange={setHawkesBurst}
            min={0.5}
            max={8}
            step={0.1}
            unit="/hr"
          />
          <Slider
            label="Customs Divergence (%)"
            value={tbmlGapPct}
            onChange={setTbmlGapPct}
            min={0}
            max={400}
            step={10}
            unit="%"
          />

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-line text-xs font-mono tabular-aml">
            <div className="rounded-lg bg-surface border border-line p-3">
              <span className="text-muted block">Recalculated P(Illicit)</span>
              <span className="text-lg font-semibold text-fg">
                {calibratedOutcome.score.toFixed(3)}
              </span>
            </div>
            <div className="rounded-lg bg-surface border border-line p-3">
              <span className="text-muted block">Conformal Set</span>
              <span className="text-lg font-semibold text-accent">{calibratedOutcome.set}</span>
            </div>
          </div>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary" size="sm" icon={FileText} className="w-full">
                Preview Neutral Commercial Verification Notice
              </Button>
            </DialogTrigger>
            <DialogContent
              title="Neutral Commercial Verification Notice"
              description="Compliant customer-safe request (zero AML/SAR terminology)."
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
              <Radio className="w-4 h-4 text-accent" strokeWidth={1.5} />
              Core Banking 4-Eyes Webhook Simulator
            </span>
            <Badge variant="neutral">POST /api/v1/webhooks</Badge>
          </div>

          <p className="text-muted">
            Simulates a dual-authorized settlement hold callback to the core banking gateway after 4-Eyes MFA ratification.
          </p>

          <Button
            variant="danger"
            size="md"
            icon={Send}
            loading={isDispatching}
            onClick={dispatchCoreWebhook}
            className="w-full"
          >
            Simulate 4-Eyes Core Banking Hold Webhook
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
