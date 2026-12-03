'use client';

import React, { useMemo, useState } from 'react';
import { Lock, Plus, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import {
  Badge,
  BentoGrid,
  Button,
  Input,
  KpiTile,
  PageHeader,
  SegmentedControl,
  Slider,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui';

export default function RuleStudioPage() {
  const {
    alerts,
    whitelistedEntities,
    whitelistEntity,
    setFourEyesModalOpen,
  } = useAppStore();

  const [crcAlphaPct, setCrcAlphaPct] = useState(1.0); // 1.0% -> alpha = 0.01
  const [tbmlDivergencePct, setTbmlDivergencePct] = useState(150);
  const [mfsVelocity, setMfsVelocity] = useState(3.0);
  const [ruleTbmlEnabled, setRuleTbmlEnabled] = useState(true);
  const [ruleMfsEnabled, setRuleMfsEnabled] = useState(true);

  const [entityName, setEntityName] = useState('');
  const [account, setAccount] = useState('');
  const [durationDays, setDurationDays] = useState<'30' | '60' | '90'>('60');

  // Replay Champion vs Challenger live across all 2,028 alerts
  const replayStats = useMemo(() => {
    const baseCount = alerts.length;
    const challengerTriggered = alerts.filter((a) => {
      const scoreGate = a.riskScore >= 1 - crcAlphaPct * 0.14;
      const tbmlHit =
        ruleTbmlEnabled &&
        a.typology.toLowerCase().includes('tbml') &&
        (a.tbmlData?.priceDeviationPct ?? 200) >= tbmlDivergencePct;
      const mfsHit = ruleMfsEnabled && a.velocityBurstScore >= mfsVelocity;
      return scoreGate || tbmlHit || mfsHit;
    }).length;

    const delta = challengerTriggered - baseCount;
    const hoursSaved = Math.max(0, Math.round((baseCount - challengerTriggered) * 0.28));
    return { baseCount, challengerTriggered, delta, hoursSaved };
  }, [alerts, crcAlphaPct, tbmlDivergencePct, mfsVelocity, ruleTbmlEnabled, ruleMfsEnabled]);

  const handleWhitelistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityName.trim() || !account.trim()) return;
    setFourEyesModalOpen(true, {
      actionType: 'PUBLISH_WHITELIST_RULE',
      actionTitle: `Whitelist (${durationDays}d): ${entityName}`,
      targetId: account,
      onApproved: () => {
        void whitelistEntity(account.trim(), entityName.trim(), `${durationDays}-day verified allowlist`);
        setEntityName('');
        setAccount('');
      },
    });
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Rule Studio (Shadow Mode) & Whitelisting"
        subtitle="Replay Champion vs. Challenger thresholds across all 2,028 alerts (Illustrative / Synthetic Replay)."
        badge={<Badge variant="info" dot>Illustrative / Synthetic Replay</Badge>}
        actions={
          <Button
            variant="danger"
            size="sm"
            icon={Lock}
            onClick={() =>
              setFourEyesModalOpen(true, {
                actionType: 'PUBLISH_CHALLENGER_RULE',
                actionTitle: `Publish Thresholds (α=${(crcAlphaPct / 100).toFixed(3)}, TBML=${tbmlDivergencePct}%)`,
                targetId: 'RULE_ENGINE_PROD',
              })
            }
          >
            Publish Rule Changes (4-Eyes)
          </Button>
        }
      />

      <BentoGrid>
        <KpiTile
          title="Champion Active Alerts"
          value={replayStats.baseCount.toLocaleString()}
          helper="Current production baseline"
          tone="neutral"
        />
        <KpiTile
          title="Challenger Projected Alerts"
          value={replayStats.challengerTriggered.toLocaleString()}
          helper="Illustrative synthetic replay"
          tone="accent"
        />
        <KpiTile
          title="Projected Alert Delta"
          value={`${replayStats.delta >= 0 ? '+' : ''}${replayStats.delta.toLocaleString()}`}
          helper="Across 2,028 multi-rail alerts"
          tone={replayStats.delta <= 0 ? 'tier-3' : 'tier-2'}
        />
        <KpiTile
          title="Analyst Hours Saved"
          value={`${replayStats.hoursSaved.toLocaleString()} hrs`}
          helper="Illustrative (~17m per alert)"
          tone="tier-3"
        />
      </BentoGrid>

      <Tabs defaultValue="shadow">
        <TabsList>
          <TabsTrigger value="shadow">Shadow Replay Controls</TabsTrigger>
          <TabsTrigger value="whitelist">Time-Bound Whitelisting ({whitelistedEntities.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="shadow" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-panel border border-line p-4 space-y-4">
            <h2 className="text-sm font-semibold text-fg">Threshold Parameters</h2>
            <Slider
              label="Conformal Error Alpha (%)"
              value={crcAlphaPct}
              onChange={setCrcAlphaPct}
              min={0.5}
              max={5}
              step={0.5}
              unit="%"
            />
            <Slider
              label="TBML Customs Divergence Floor (%)"
              value={tbmlDivergencePct}
              onChange={setTbmlDivergencePct}
              min={50}
              max={400}
              step={10}
              unit="%"
            />
            <Slider
              label="MFS Hawkes Velocity Threshold (λ)"
              value={mfsVelocity}
              onChange={setMfsVelocity}
              min={1}
              max={8}
              step={0.2}
              unit="/hr"
            />
          </div>

          <div className="rounded-xl bg-panel border border-line p-4 space-y-4">
            <h2 className="text-sm font-semibold text-fg">Rule Module Toggles</h2>
            <Switch
              checked={ruleTbmlEnabled}
              onCheckedChange={setRuleTbmlEnabled}
              label="ASYCUDA HS-Code Unit Price Divergence Rule"
            />
            <Switch
              checked={ruleMfsEnabled}
              onCheckedChange={setRuleMfsEnabled}
              label="Multi-Agent MFS Sub-CTR Structuring Detector"
            />
            <p className="text-xs text-muted pt-2 border-t border-line">
              All threshold changes execute in shadow replay before 4-Eyes production promotion.
            </p>
          </div>
        </TabsContent>

        <TabsContent value="whitelist" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={handleWhitelistSubmit}
            className="lg:col-span-5 rounded-xl bg-panel border border-line p-4 space-y-3 text-xs"
          >
            <h2 className="text-sm font-semibold text-fg">Time-Bound Entity Whitelist (4-Eyes)</h2>
            <Input
              label="Verified Entity Name"
              placeholder="e.g. Square Pharmaceuticals PLC"
              value={entityName}
              onChange={(e) => setEntityName(e.target.value)}
            />
            <Input
              label="Account Number"
              placeholder="e.g. BD12-SQR-8819-0021-3310"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
            />
            <div className="space-y-1">
              <span className="text-muted block">Expiry Window</span>
              <SegmentedControl
                ariaLabel="Whitelist duration"
                value={durationDays}
                onChange={setDurationDays}
                options={[
                  { value: '30', label: '30d' },
                  { value: '60', label: '60d' },
                  { value: '90', label: '90d' },
                ]}
              />
            </div>
            <Button type="submit" variant="primary" size="sm" icon={Plus} className="w-full">
              Propose Whitelist (4-Eyes)
            </Button>
          </form>

          <div className="lg:col-span-7 rounded-xl bg-panel border border-line p-4 space-y-2 text-xs">
            <h2 className="text-sm font-semibold text-fg">Active Allowlist Records</h2>
            {whitelistedEntities.length === 0 ? (
              <p className="text-muted py-6 text-center">
                No ad-hoc entities whitelisted in this session yet.
              </p>
            ) : (
              whitelistedEntities.map((acc) => (
                <div
                  key={acc}
                  className="rounded-lg bg-surface border border-line p-3 flex items-center justify-between"
                >
                  <span className="font-mono text-fg flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-tier-3" strokeWidth={1.5} />
                    {acc}
                  </span>
                  <Badge variant="cleared">WHITELISTED</Badge>
                </div>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
