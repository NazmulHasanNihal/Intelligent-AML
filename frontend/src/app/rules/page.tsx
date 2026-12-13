'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Lock, Plus, ShieldCheck, SlidersHorizontal, Trash2 } from 'lucide-react';
import { formatEnumLabel } from '@/lib/compliance/labels';
import { useAppStore } from '@/store/aml-store';
import { useTwinStore } from '@/store/twin-store';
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
    revokeWhitelistEntity,
    ctrThresholdBdt,
    setCtrThresholdBdt,
    currentBanker,
    setFourEyesModalOpen,
    logAuditAction,
    addToast,
  } = useAppStore();

  const { rules: twinRules, updateRuleDefinition } = useTwinStore();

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
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title={formatEnumLabel('MODULE_RULES')}
        subtitle="Configure live detection thresholds, BFIU cash caps, and trusted allowlists in safe test mode."
        badge={<Badge variant="info" dot>Rule Governance Studio</Badge>}
        actions={
          <div className="flex items-center gap-2 flex-nowrap">
            <Link href="/recourse">
              <Button variant="secondary" size="sm" icon={SlidersHorizontal}>
                Recourse Lab
              </Button>
            </Link>
            <Button
              variant="danger"
              size="sm"
              icon={Lock}
            onClick={() =>
              setFourEyesModalOpen(true, {
                actionType: 'PUBLISH_CHALLENGER_RULE',
                actionTitle: `Publish Rule Update (Safety=${crcAlphaPct}%, Trade Limit=${tbmlDivergencePct}%)`,
                targetId: 'RULE_ENGINE_PROD',
                onApproved: () => {
                  updateRuleDefinition(
                    'RULE-BFIU-CTR-01',
                    ctrThresholdBdt,
                    true,
                    currentBanker.name,
                    `Updated statutory cash threshold to BDT ${ctrThresholdBdt.toLocaleString()}`
                  );
                  updateRuleDefinition(
                    'RULE-VEL-02',
                    Math.max(1, Math.round(mfsVelocity)),
                    ruleMfsEnabled,
                    currentBanker.name,
                    `Calibrated burst velocity rule limit to ${mfsVelocity}/hr`
                  );
                  updateRuleDefinition(
                    'RULE-GEO-04',
                    Math.max(1000, tbmlDivergencePct * 25),
                    ruleTbmlEnabled,
                    currentBanker.name,
                    `Calibrated cross-border/trade price deviation rule (${tbmlDivergencePct}%)`
                  );
                  void logAuditAction(
                    'RULE_THRESHOLDS_UPDATED',
                    `Published updated detection thresholds (Safety Margin=${crcAlphaPct}%, Price Gap=${tbmlDivergencePct}%, Speed=${mfsVelocity}/hr, CTR=${ctrThresholdBdt}).`,
                    'RULE_ENGINE_PROD'
                  );
                  addToast(
                    'Detection Rules Synchronized Live',
                    `Active thresholds applied across Core Scoring & Digital Twin rules (${twinRules.length} rules).`,
                    'success'
                  );
                },
              })
            }
            >
              Approve Rule Changes (Dual Sign-Off)
            </Button>
          </div>
        }
      />

      <BentoGrid>
        <KpiTile
          title="Current Daily Alerts"
          value={replayStats.baseCount.toLocaleString()}
          helper={`~${(replayStats.baseCount * 30).toLocaleString()} / 30d run-rate`}
          tone="neutral"
        />
        <KpiTile
          title="Simulated Daily Alerts"
          value={replayStats.challengerTriggered.toLocaleString()}
          helper={`~${(replayStats.challengerTriggered * 30).toLocaleString()} / 30d run-rate`}
          tone="accent"
        />
        <KpiTile
          title="Alert Change"
          value={`${replayStats.delta >= 0 ? '+' : ''}${replayStats.delta.toLocaleString()}`}
          helper="Across 2,028 transfers"
          tone={replayStats.delta <= 0 ? 'tier-3' : 'tier-2'}
        />
        <KpiTile
          title="Staff Time Saved"
          value={`${replayStats.hoursSaved.toLocaleString()} hrs`}
          helper="Estimated analyst hours"
          tone="tier-3"
        />
      </BentoGrid>

      <Tabs defaultValue="shadow">
        <TabsList>
          <TabsTrigger value="shadow">Rule Simulator</TabsTrigger>
          <TabsTrigger value="whitelist">Trusted Accounts ({whitelistedEntities.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="shadow" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-panel border border-line p-4 space-y-4">
            <h2 className="text-sm font-semibold text-fg">Alert Limits</h2>
            <Slider
              label="Safety Margin (%)"
              value={crcAlphaPct}
              onChange={setCrcAlphaPct}
              min={0.5}
              max={5}
              step={0.5}
              unit="%"
            />
            <Slider
              label="Trade Price Gap Limit (%)"
              value={tbmlDivergencePct}
              onChange={setTbmlDivergencePct}
              min={50}
              max={400}
              step={10}
              unit="%"
            />
            <Slider
              label="Transfer Speed Limit"
              value={mfsVelocity}
              onChange={setMfsVelocity}
              min={1}
              max={8}
              step={0.2}
              unit="/hr"
            />
          </div>

          <div className="rounded-xl bg-panel border border-line p-4 space-y-4">
            <h2 className="text-sm font-semibold text-fg">Active Checks &amp; Cash Limit</h2>
            <Switch
              checked={ruleTbmlEnabled}
              onCheckedChange={setRuleTbmlEnabled}
              label="Check Overpriced Trade Invoices"
            />
            <Switch
              checked={ruleMfsEnabled}
              onCheckedChange={setRuleMfsEnabled}
              label="Flag Split Cash & Mobile Transfers"
            />
            <Slider
              label="Cash Reporting Limit (BDT Lakh)"
              value={Math.round(ctrThresholdBdt / 100000)}
              onChange={(lakh) => setCtrThresholdBdt(lakh * 100000)}
              min={5}
              max={25}
              step={1}
              unit="L"
            />
            <p className="text-xs text-muted pt-2 border-t border-line">
              Active limit: ৳{new Intl.NumberFormat('en-IN').format(ctrThresholdBdt)} BDT. All rule updates run in test mode and synchronize to Digital Twin detection rules upon dual sign-off.
            </p>
            <div className="space-y-1.5 pt-2 border-t border-line">
              <div className="text-xs font-semibold text-fg">Active Engine Rules ({twinRules.length})</div>
              <div
                tabIndex={0}
                aria-label="Active engine rules list"
                className="space-y-1 max-h-32 overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md"
              >
                {twinRules.slice(0, 6).map((tr) => (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between gap-2 rounded bg-surface px-2.5 py-1.5 text-xs font-mono"
                  >
                    <span className="truncate text-fg">
                      {tr.id} <span className="text-muted">({tr.version})</span>
                    </span>
                    <Badge variant={tr.enabled ? 'cleared' : 'neutral'}>
                      {tr.thresholdValue.toLocaleString()} {tr.thresholdUnit}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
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
                  className="rounded-lg bg-surface border border-line p-3 flex items-center justify-between gap-2"
                >
                  <span className="font-mono text-fg flex items-center gap-2 truncate">
                    <ShieldCheck className="w-4 h-4 text-tier-3 shrink-0" strokeWidth={1.5} />
                    <span className="truncate">{acc}</span>
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="cleared">WHITELISTED</Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Trash2}
                      onClick={() => void revokeWhitelistEntity(acc)}
                      aria-label={`Revoke whitelist for ${acc}`}
                    >
                      Revoke
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
