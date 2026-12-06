import { NextRequest, NextResponse } from 'next/server';
import { fetchBackendWithMode, engineModeHeaders } from '@/lib/backend-bridge';

export interface SubgraphNode {
  id: string;
  label: string;
  entityName: string;
  type: 'corporate' | 'offshore' | 'mule' | 'exchange' | 'retail' | 'under_review';
  riskScore: number;
  tier: 1 | 2 | 3;
  hopDistance: 1 | 2 | 3;
  jurisdiction: string;
  phiFlow: number;
  lambdaU: number;
  isCamouflage: boolean;
  reviewStatus?: string;
}

export interface SubgraphEdge {
  id: string;
  source: string;
  target: string;
  amount: number;
  currency: string;
  rail: string;
  timestampOffset: number; // 0..100 for timeline playback
  timeLabel?: string;
  stepSummary?: string;
  edgeTrustDelta: number; // 0.00..0.99
  isCamouflage: boolean;
}

export const dynamic = 'force-dynamic';

function buildDeterministicSubgraph(centerNodeId: string, maxHops: number) {
  const isMfsScenario = centerNodeId === 'MFS-BKASH-0171-8840';
  const isOffshoreScenario = centerNodeId === 'KY-CIMA-7719-4402-1102';
  const isWashLoopScenario = centerNodeId === 'LOOP-2026-WASH';
  const isDormantScenario = centerNodeId === 'DORM-2026-MULE';
  const isUnderReviewScenario =
    centerNodeId === 'KRN-0302-55128819' || centerNodeId === 'SUR-0115-77124410';

  const coreNodes: SubgraphNode[] = [
    {
      id: 'BDM-0104-48291092',
      label: 'Subject Hub',
      entityName: 'Padma Loom & Agro Export Ltd',
      type: 'corporate',
      riskScore: 0.984,
      tier: 1,
      hopDistance: 1,
      jurisdiction: 'BGD',
      phiFlow: 0.998,
      lambdaU: 4.82,
      isCamouflage: false,
      reviewStatus: 'Under Investigation',
    },
    {
      id: 'AE-EBIL-4412-8819-3301',
      label: 'Free-Zone Counterparty',
      entityName: 'Coral Dunes Commodities FZE',
      type: 'offshore',
      riskScore: 0.942,
      tier: 1,
      hopDistance: 1,
      jurisdiction: 'ARE',
      phiFlow: 1.021,
      lambdaU: 5.12,
      isCamouflage: false,
    },
    {
      id: 'MFS-BKASH-0171-8840',
      label: 'MFS Mule Hub',
      entityName: 'Kushiyara Cash Aggregator (Mule)',
      type: 'mule',
      riskScore: 0.918,
      tier: 1,
      hopDistance: 1,
      jurisdiction: 'BGD',
      phiFlow: 0.982,
      lambdaU: 6.45,
      isCamouflage: false,
    },
    {
      id: 'MTC-0208-99123341',
      label: 'Cash Mule Feeder',
      entityName: 'Surma River Logistics (Mule)',
      type: 'mule',
      riskScore: 0.915,
      tier: 1,
      hopDistance: 1,
      jurisdiction: 'BGD',
      phiFlow: 0.985,
      lambdaU: 5.05,
      isCamouflage: false,
      reviewStatus: 'Under Investigation',
    },
    {
      id: 'SUR-0115-77124410',
      label: 'Alloy Desk (Review)',
      entityName: 'Karnafuli Alloy & Foundry Ltd',
      type: isUnderReviewScenario ? 'under_review' : 'mule',
      riskScore: 0.648,
      tier: 2,
      hopDistance: 1,
      jurisdiction: 'BGD',
      phiFlow: 0.854,
      lambdaU: 3.65,
      isCamouflage: false,
      reviewStatus: 'Tier 2 Review',
    },
    {
      id: 'KRN-0302-55128819',
      label: 'Under Review Account',
      entityName: 'Turag Meridian Apparel Ltd',
      type: 'under_review',
      riskScore: 0.642,
      tier: 2,
      hopDistance: 1,
      jurisdiction: 'BGD',
      phiFlow: 0.994,
      lambdaU: 2.18,
      isCamouflage: false,
      reviewStatus: 'Pending Officer Review',
    },
    {
      id: 'DORM-2026-MULE',
      label: 'Dormant Mule Vault',
      entityName: 'Sadia Dormant Payroll Acct',
      type: 'mule',
      riskScore: 0.931,
      tier: 1,
      hopDistance: 1,
      jurisdiction: 'BGD',
      phiFlow: 0.991,
      lambdaU: 5.84,
      isCamouflage: false,
    },
    {
      id: 'SG-DBS-8819-0021-9941',
      label: 'Singapore Conduit',
      entityName: 'Meridian Freight Pte SG',
      type: 'offshore',
      riskScore: 0.764,
      tier: 2,
      hopDistance: 2,
      jurisdiction: 'SGP',
      phiFlow: 1.002,
      lambdaU: 3.12,
      isCamouflage: false,
    },
    {
      id: 'HK-HSBC-3310-7712-9012',
      label: 'HK Trade Shell',
      entityName: 'Pacific Apex Trading HK',
      type: 'offshore',
      riskScore: 0.812,
      tier: 2,
      hopDistance: 2,
      jurisdiction: 'HKG',
      phiFlow: 0.964,
      lambdaU: 3.48,
      isCamouflage: false,
    },
    {
      id: 'KY-CIMA-7719-4402-1102',
      label: 'Cayman Sink',
      entityName: 'Apex Cayman Holdings',
      type: 'offshore',
      riskScore: 0.991,
      tier: 1,
      hopDistance: 3,
      jurisdiction: 'CYM',
      phiFlow: 1.045,
      lambdaU: 4.9,
      isCamouflage: false,
    },
    {
      id: 'CH-UBSW-4412-0091-8822',
      label: 'Zurich Escrow',
      entityName: 'Alpine Brass & Alloy AG',
      type: 'exchange',
      riskScore: 0.618,
      tier: 2,
      hopDistance: 3,
      jurisdiction: 'CHE',
      phiFlow: 0.62,
      lambdaU: 1.9,
      isCamouflage: false,
    },
    {
      id: 'EU-DEUT-2201-8841-1010',
      label: 'EU Importer Buyer',
      entityName: 'Nordic Loom Apparel GmbH',
      type: 'corporate',
      riskScore: 0.19,
      tier: 3,
      hopDistance: 2,
      jurisdiction: 'DEU',
      phiFlow: 0.45,
      lambdaU: 1.1,
      isCamouflage: false,
    },
  ];

  const retailNames = [
    'Metro Grid Utility Settlement',
    'Municipal Water Treasury',
    'Metro Telecom Corporate',
    'Port Authority Revenue Desk',
    'City Payroll Clearing',
    'Riverbank Fuel Depot',
    'Rupsha Pharma Domestic',
    'Heritage Craft Retail Vendor',
    'Telecom Fiber Settlement',
    'Gas Transmission Desk',
    'Cargo Handling Tariff',
    'Treasury Tax Settlement',
  ];

  const chaffNodes: SubgraphNode[] = retailNames.map((name, idx) => ({
    id: `CHAFF-${String(idx + 1).padStart(2, '0')}`,
    label: `Retail ${idx + 1}`,
    entityName: name,
    type: 'retail',
    riskScore: Number((0.02 + (idx % 5) * 0.015).toFixed(3)),
    tier: 3,
    hopDistance: ((idx % 3) + 1) as 1 | 2 | 3,
    jurisdiction: 'BGD',
    phiFlow: Number((0.04 + (idx % 4) * 0.02).toFixed(3)),
    lambdaU: Number((0.1 + (idx % 3) * 0.08).toFixed(2)),
    isCamouflage: true,
  }));

  const hubId = coreNodes.some((n) => n.id === centerNodeId)
    ? centerNodeId
    : isWashLoopScenario
      ? 'BDM-0104-48291092'
      : 'BDM-0104-48291092';

  let coreEdges: SubgraphEdge[];

  if (isUnderReviewScenario) {
    coreEdges = [
      {
        id: 'E-REV-1',
        source: 'EU-DEUT-2201-8841-1010',
        target: 'KRN-0302-55128819',
        amount: 149200,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 14,
        timeLabel: '09:04 UTC',
        stepSummary: 'Incoming apparel export proceeds land in Turag Meridian account (Under Review)',
        edgeTrustDelta: 0.72,
        isCamouflage: false,
      },
      {
        id: 'E-REV-2',
        source: 'KRN-0302-55128819',
        target: 'SG-DBS-8819-0021-9941',
        amount: 148500,
        currency: 'USD',
        rail: 'ISO 20022 pacs.008',
        timestampOffset: 34,
        timeLabel: '09:16 UTC',
        stepSummary: '99.5% of incoming wire drained onward to Singapore within 12 minutes (KYC overdue)',
        edgeTrustDelta: 0.94,
        isCamouflage: false,
      },
      {
        id: 'E-REV-3',
        source: 'SUR-0115-77124410',
        target: 'CH-UBSW-4412-0091-8822',
        amount: 120000,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 56,
        timeLabel: '09:29 UTC',
        stepSummary: 'Sibling machinery supplier invoice leg triggers Tier 2 verification queue',
        edgeTrustDelta: 0.78,
        isCamouflage: false,
      },
      {
        id: 'E-REV-4',
        source: 'SG-DBS-8819-0021-9941',
        target: 'HK-HSBC-3310-7712-9012',
        amount: 147100,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 78,
        timeLabel: '09:42 UTC',
        stepSummary: 'Funds split into Hong Kong shell pending analyst RFI response',
        edgeTrustDelta: 0.89,
        isCamouflage: false,
      },
      {
        id: 'E-REV-5',
        source: 'KRN-0302-55128819',
        target: 'BDM-0104-48291092',
        amount: 24500,
        currency: 'USD',
        rail: 'RTGS Domestic',
        timestampOffset: 92,
        timeLabel: '09:51 UTC',
        stepSummary: 'Secondary domestic clearing links Turag account to Flagged Padma Hub',
        edgeTrustDelta: 0.85,
        isCamouflage: false,
      },
    ];
  } else if (isWashLoopScenario) {
    coreEdges = [
      {
        id: 'E-LOOP-1',
        source: 'BDM-0104-48291092',
        target: 'MTC-0208-99123341',
        amount: 48500,
        currency: 'USD',
        rail: 'RTGS Rapid Advance',
        timestampOffset: 15,
        timeLabel: '10:02 UTC',
        stepSummary: 'Leg 1: Padma Hub advances $48,500 locally to Surma feeder desk',
        edgeTrustDelta: 0.93,
        isCamouflage: false,
      },
      {
        id: 'E-LOOP-2',
        source: 'MTC-0208-99123341',
        target: 'AE-EBIL-4412-8819-3301',
        amount: 48100,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 36,
        timeLabel: '10:11 UTC',
        stepSummary: 'Leg 2: Funds immediately exit cross-border to Coral Dunes FZE Dubai',
        edgeTrustDelta: 0.95,
        isCamouflage: false,
      },
      {
        id: 'E-LOOP-3',
        source: 'AE-EBIL-4412-8819-3301',
        target: 'SG-DBS-8819-0021-9941',
        amount: 47500,
        currency: 'USD',
        rail: 'SWIFT MT202',
        timestampOffset: 58,
        timeLabel: '10:22 UTC',
        stepSummary: 'Leg 3: Layered onward through Singapore clearing entity',
        edgeTrustDelta: 0.92,
        isCamouflage: false,
      },
      {
        id: 'E-LOOP-4',
        source: 'SG-DBS-8819-0021-9941',
        target: 'HK-HSBC-3310-7712-9012',
        amount: 47100,
        currency: 'USD',
        rail: 'ISO 20022 pacs.008',
        timestampOffset: 76,
        timeLabel: '10:33 UTC',
        stepSummary: 'Leg 4: Routed via Hong Kong commodity invoice shell',
        edgeTrustDelta: 0.89,
        isCamouflage: false,
      },
      {
        id: 'E-LOOP-5',
        source: 'HK-HSBC-3310-7712-9012',
        target: 'BDM-0104-48291092',
        amount: 46900,
        currency: 'USD',
        rail: 'SWIFT MT700 Return',
        timestampOffset: 94,
        timeLabel: '10:44 UTC',
        stepSummary: 'Cycle Complete: 96.7% of origin capital returns disguised as clean trade revenue',
        edgeTrustDelta: 0.99,
        isCamouflage: false,
      },
    ];
  } else if (isDormantScenario) {
    coreEdges = [
      {
        id: 'E-DORM-1',
        source: 'MTC-0208-99123341',
        target: 'DORM-2026-MULE',
        amount: 4100,
        currency: 'USD',
        rail: 'bKash Agent Push',
        timestampOffset: 14,
        timeLabel: '07:12 UTC',
        stepSummary: '18-month dormant payroll account receives sudden $4,100 cash-in burst',
        edgeTrustDelta: 0.89,
        isCamouflage: false,
      },
      {
        id: 'E-DORM-2',
        source: 'SUR-0115-77124410',
        target: 'DORM-2026-MULE',
        amount: 4450,
        currency: 'USD',
        rail: 'BEFTN Split Drop',
        timestampOffset: 30,
        timeLabel: '07:19 UTC',
        stepSummary: 'Second unrelated runner drops $4,450 into newly reactivated account',
        edgeTrustDelta: 0.91,
        isCamouflage: false,
      },
      {
        id: 'E-DORM-3',
        source: 'MFS-BKASH-0171-8840',
        target: 'DORM-2026-MULE',
        amount: 4350,
        currency: 'USD',
        rail: 'Nagad MFS Push',
        timestampOffset: 48,
        timeLabel: '07:25 UTC',
        stepSummary: 'Third MFS wallet completes $12,900 accumulation across 3 channels',
        edgeTrustDelta: 0.93,
        isCamouflage: false,
      },
      {
        id: 'E-DORM-4',
        source: 'DORM-2026-MULE',
        target: 'AE-EBIL-4412-8819-3301',
        amount: 12750,
        currency: 'USD',
        rail: 'SWIFT MT103 Urgent',
        timestampOffset: 72,
        timeLabel: '07:34 UTC',
        stepSummary: 'Dormant account drains 98.8% offshore via sudden international wire',
        edgeTrustDelta: 0.97,
        isCamouflage: false,
      },
      {
        id: 'E-DORM-5',
        source: 'AE-EBIL-4412-8819-3301',
        target: 'KY-CIMA-7719-4402-1102',
        amount: 12500,
        currency: 'USD',
        rail: 'Offshore Sweep',
        timestampOffset: 92,
        timeLabel: '07:45 UTC',
        stepSummary: 'Funds exit free zone into Cayman secrecy account',
        edgeTrustDelta: 0.98,
        isCamouflage: false,
      },
    ];
  } else if (isMfsScenario) {
    coreEdges = [
      {
        id: 'E-MFS-1',
        source: 'MTC-0208-99123341',
        target: 'MFS-BKASH-0171-8840',
        amount: 3980,
        currency: 'USD',
        rail: 'Split Cash Deposit',
        timestampOffset: 14,
        timeLabel: '08:04 UTC',
        stepSummary: 'Mule #1 deposits ৳4,77,600 split cash to bypass branch CTR trigger',
        edgeTrustDelta: 0.91,
        isCamouflage: false,
      },
      {
        id: 'E-MFS-2',
        source: 'SUR-0115-77124410',
        target: 'MFS-BKASH-0171-8840',
        amount: 3970,
        currency: 'USD',
        rail: 'MFS Agent Cash-In',
        timestampOffset: 30,
        timeLabel: '08:09 UTC',
        stepSummary: 'Mule #2 funnels ৳4,76,400 through regional MFS agent wallet',
        edgeTrustDelta: 0.93,
        isCamouflage: false,
      },
      {
        id: 'E-MFS-3',
        source: 'MFS-BKASH-0171-8840',
        target: 'BDM-0104-48291092',
        amount: 7950,
        currency: 'USD',
        rail: 'RTGS Pool Settlement',
        timestampOffset: 50,
        timeLabel: '08:16 UTC',
        stepSummary: 'Consolidated ৳9,54,000 sweeps out within 12 minutes to commercial exporter',
        edgeTrustDelta: 0.96,
        isCamouflage: false,
      },
      {
        id: 'E-MFS-4',
        source: 'BDM-0104-48291092',
        target: 'AE-EBIL-4412-8819-3301',
        amount: 48500,
        currency: 'USD',
        rail: 'SWIFT MT700 (LC)',
        timestampOffset: 72,
        timeLabel: '08:25 UTC',
        stepSummary: 'Pooled mule proceeds fund overpriced import LC wire to Jebel Ali',
        edgeTrustDelta: 0.95,
        isCamouflage: false,
      },
      {
        id: 'E-MFS-5',
        source: 'AE-EBIL-4412-8819-3301',
        target: 'SG-DBS-8819-0021-9941',
        amount: 47200,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 90,
        timeLabel: '08:36 UTC',
        stepSummary: 'Cross-border settlement layered through Singapore clearing entity',
        edgeTrustDelta: 0.91,
        isCamouflage: false,
      },
    ];
  } else if (isOffshoreScenario) {
    coreEdges = [
      {
        id: 'E-OFF-1',
        source: 'BDM-0104-48291092',
        target: 'AE-EBIL-4412-8819-3301',
        amount: 48500,
        currency: 'USD',
        rail: 'SWIFT MT700 (LC)',
        timestampOffset: 15,
        timeLabel: '09:02 UTC',
        stepSummary: 'Overpriced trade remittance leaves Dhaka to Dubai free-zone broker',
        edgeTrustDelta: 0.95,
        isCamouflage: false,
      },
      {
        id: 'E-OFF-2',
        source: 'AE-EBIL-4412-8819-3301',
        target: 'SG-DBS-8819-0021-9941',
        amount: 47900,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 35,
        timeLabel: '09:11 UTC',
        stepSummary: '98.8% pass-through wired onward to Singapore conduit',
        edgeTrustDelta: 0.94,
        isCamouflage: false,
      },
      {
        id: 'E-OFF-3',
        source: 'SG-DBS-8819-0021-9941',
        target: 'HK-HSBC-3310-7712-9012',
        amount: 47400,
        currency: 'USD',
        rail: 'ISO 20022 pacs.008',
        timestampOffset: 55,
        timeLabel: '09:19 UTC',
        stepSummary: 'Third offshore hop fragments trail via Hong Kong trade shell',
        edgeTrustDelta: 0.89,
        isCamouflage: false,
      },
      {
        id: 'E-OFF-4',
        source: 'HK-HSBC-3310-7712-9012',
        target: 'KY-CIMA-7719-4402-1102',
        amount: 46800,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 75,
        timeLabel: '09:27 UTC',
        stepSummary: 'Offshore proceeds park inside Cayman secrecy vehicle',
        edgeTrustDelta: 0.97,
        isCamouflage: false,
      },
      {
        id: 'E-OFF-5',
        source: 'KY-CIMA-7719-4402-1102',
        target: 'CH-UBSW-4412-0091-8822',
        amount: 45900,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 94,
        timeLabel: '09:40 UTC',
        stepSummary: 'Wash funds re-enter European commodity escrow account',
        edgeTrustDelta: 0.88,
        isCamouflage: false,
      },
    ];
  } else {
    coreEdges = [
      {
        id: 'E-1',
        source: 'MTC-0208-99123341',
        target: 'BDM-0104-48291092',
        amount: 7950,
        currency: 'USD',
        rail: 'Split Cash / BEFTN',
        timestampOffset: 12,
        timeLabel: '08:05 UTC',
        stepSummary: 'Mule #1 drops $7,950 (৳9,54,000) under CTR limit across 3 branches',
        edgeTrustDelta: 0.91,
        isCamouflage: false,
      },
      {
        id: 'E-2',
        source: 'SUR-0115-77124410',
        target: 'MFS-BKASH-0171-8840',
        amount: 9200,
        currency: 'USD',
        rail: 'bKash MFS Runner',
        timestampOffset: 24,
        timeLabel: '08:11 UTC',
        stepSummary: 'Mule #2 splits $9,200 into mobile agent desk',
        edgeTrustDelta: 0.89,
        isCamouflage: false,
      },
      {
        id: 'E-3',
        source: 'MFS-BKASH-0171-8840',
        target: 'BDM-0104-48291092',
        amount: 17150,
        currency: 'USD',
        rail: 'RTGS Burst Consolidate',
        timestampOffset: 38,
        timeLabel: '08:17 UTC',
        stepSummary: 'MFS mule wallet sweeps combined cash burst into Padma Loom Hub',
        edgeTrustDelta: 0.94,
        isCamouflage: false,
      },
      {
        id: 'E-4',
        source: 'BDM-0104-48291092',
        target: 'AE-EBIL-4412-8819-3301',
        amount: 48500,
        currency: 'USD',
        rail: 'SWIFT MT700 (LC)',
        timestampOffset: 54,
        timeLabel: '08:26 UTC',
        stepSummary: 'Overpriced LC (+333.3% cotton invoice) ships $48,500 out to Jebel Ali',
        edgeTrustDelta: 0.96,
        isCamouflage: false,
      },
      {
        id: 'E-5',
        source: 'AE-EBIL-4412-8819-3301',
        target: 'SG-DBS-8819-0021-9941',
        amount: 47200,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 68,
        timeLabel: '08:34 UTC',
        stepSummary: '97.3% pass-through wired within 8 mins to Singapore conduit',
        edgeTrustDelta: 0.92,
        isCamouflage: false,
      },
      {
        id: 'E-6',
        source: 'AE-EBIL-4412-8819-3301',
        target: 'HK-HSBC-3310-7712-9012',
        amount: 21400,
        currency: 'USD',
        rail: 'ISO 20022 pacs.008',
        timestampOffset: 79,
        timeLabel: '08:40 UTC',
        stepSummary: 'Secondary split leg routed to Hong Kong shell entity',
        edgeTrustDelta: 0.84,
        isCamouflage: false,
      },
      {
        id: 'E-7',
        source: 'SG-DBS-8819-0021-9941',
        target: 'KY-CIMA-7719-4402-1102',
        amount: 46800,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 90,
        timeLabel: '08:47 UTC',
        stepSummary: 'Final layered funds land in Cayman beneficiary account',
        edgeTrustDelta: 0.97,
        isCamouflage: false,
      },
      {
        id: 'E-8',
        source: 'HK-HSBC-3310-7712-9012',
        target: 'CH-UBSW-4412-0091-8822',
        amount: 19800,
        currency: 'USD',
        rail: 'SWIFT MT103',
        timestampOffset: 97,
        timeLabel: '08:53 UTC',
        stepSummary: 'Residual trade funds parked in European escrow',
        edgeTrustDelta: 0.74,
        isCamouflage: false,
      },
    ];
  }

  // Filter nodes relevant to active scenario + routine chaff
  const coreUsedIds = new Set<string>();
  coreEdges.forEach((e) => {
    coreUsedIds.add(e.source);
    coreUsedIds.add(e.target);
  });

  const relevantCore = coreNodes
    .filter((n) => coreUsedIds.has(n.id) || n.id === hubId)
    .map((n) => (n.id === hubId ? { ...n, hopDistance: 1 as const } : n))
    .filter((n) => n.hopDistance <= maxHops);

  const allNodes = [...relevantCore, ...chaffNodes.filter((n) => n.hopDistance <= maxHops)];
  const nodeIds = new Set(allNodes.map((n) => n.id));

  const chaffOrigin = relevantCore[0]?.id || 'BDM-0104-48291092';
  const chaffEdges: SubgraphEdge[] = chaffNodes.map((n, idx) => ({
    id: `E-CHAFF-${idx + 1}`,
    source: chaffOrigin,
    target: n.id,
    amount: 320 + idx * 45,
    currency: 'USD',
    rail: 'BEFTN Retail',
    timestampOffset: (idx * 7) % 95,
    timeLabel: `08:${String(10 + idx * 2).padStart(2, '0')} UTC`,
    stepSummary: 'Routine bill or payroll settlement',
    edgeTrustDelta: Number((0.04 + (idx % 6) * 0.035).toFixed(2)),
    isCamouflage: true,
  }));

  const edges = [...coreEdges, ...chaffEdges]
    .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target))
    .sort((a, b) => a.timestampOffset - b.timestampOffset);

  return {
    centerNodeId: hubId,
    nodes: allNodes,
    edges,
    totalNodes: allNodes.length,
    totalEdges: edges.length,
    camouflagePrunedCount: edges.filter((e) => e.isCamouflage).length,
    invariantsSummary: {
      avgFlowRatio: 0.992,
      hawkesBurstDetected: true,
      circuitComplete: maxHops >= 3,
    },
  };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ nodeId: string }> }
) {
  const resolvedParams = await params;
  const nodeId = decodeURIComponent(resolvedParams.nodeId);
  const hopsParam = Number(req.nextUrl.searchParams.get('hops') || 2);
  const maxHops = hopsParam === 1 ? 1 : hopsParam === 3 ? 3 : 2;

  const { data, mode } = await fetchBackendWithMode(
    `/api/v1/graph/subgraph/${encodeURIComponent(nodeId)}?hops=${maxHops}`,
    { method: 'GET' },
    () => buildDeterministicSubgraph(nodeId, maxHops),
    { timeoutMs: 3000 }
  );

  return NextResponse.json(data, { headers: engineModeHeaders(mode) });
}
