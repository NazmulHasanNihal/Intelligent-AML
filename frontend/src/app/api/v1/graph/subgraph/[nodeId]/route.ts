import { NextRequest, NextResponse } from 'next/server';
import { fetchBackendWithMode, engineModeHeaders } from '@/lib/backend-bridge';

export interface SubgraphNode {
  id: string;
  label: string;
  entityName: string;
  type: 'corporate' | 'offshore' | 'mule' | 'exchange' | 'retail';
  riskScore: number;
  tier: 1 | 2 | 3;
  hopDistance: 1 | 2 | 3;
  jurisdiction: string;
  phiFlow: number;
  lambdaU: number;
  isCamouflage: boolean;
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

  const coreNodes: SubgraphNode[] = [
    {
      id: 'BDM-0104-48291092',
      label: 'Subject Hub',
      entityName: 'Padma Loom & Agro Export Ltd (Synthetic)',
      type: 'corporate',
      riskScore: 0.984,
      tier: 1,
      hopDistance: 1,
      jurisdiction: 'BGD',
      phiFlow: 0.998,
      lambdaU: 4.82,
      isCamouflage: false,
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
    },
    {
      id: 'SUR-0115-77124410',
      label: 'Payroll Mule #2',
      entityName: 'Karnafuli Cash Runner Desk (Mule)',
      type: 'mule',
      riskScore: 0.876,
      tier: 1,
      hopDistance: 1,
      jurisdiction: 'BGD',
      phiFlow: 0.954,
      lambdaU: 4.65,
      isCamouflage: false,
    },
    {
      id: 'SG-DBS-8819-0021-9941',
      label: 'Singapore Conduit',
      entityName: 'Marina Bay Clearing Pte Ltd',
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
      entityName: 'Pacific Apex Fiber Trading HK',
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
      entityName: 'Apex Cayman Capital Holdings',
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
      entityName: 'Helvetia Metallurgical AG',
      type: 'exchange',
      riskScore: 0.618,
      tier: 2,
      hopDistance: 3,
      jurisdiction: 'CHE',
      phiFlow: 0.62,
      lambdaU: 1.9,
      isCamouflage: false,
    },
  ];

  // Deterministic routine retail/utility nodes so analyst can filter noise cleanly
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
    'Chalan Footwear Domestic',
    'Inland Logistics Fleet',
    'Delta Packaging Vendor',
    'Commercial Insurance Premium',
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
    : 'BDM-0104-48291092';

  // Ensure the selected focus node is visible at hop 1 when pivoting scenarios
  const adjustedCoreNodes = coreNodes.map((n) =>
    n.id === hubId ? { ...n, hopDistance: 1 as const } : n
  );

  const allNodes = [...adjustedCoreNodes, ...chaffNodes].filter((n) => n.hopDistance <= maxHops);
  const nodeIds = new Set(allNodes.map((n) => n.id));

  let coreEdges: SubgraphEdge[];

  if (isMfsScenario) {
    coreEdges = [
      {
        id: 'E-MFS-1',
        source: 'MTC-0208-99123341',
        target: 'MFS-BKASH-0171-8840',
        amount: 3980,
        currency: 'USD',
        rail: 'Split Cash Deposit',
        timestampOffset: 12,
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
        timestampOffset: 24,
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
        timestampOffset: 42,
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
        timestampOffset: 62,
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
        timestampOffset: 80,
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
        timestampOffset: 34,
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
        timestampOffset: 52,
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
        timestampOffset: 72,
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
        timestampOffset: 90,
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
        timestampOffset: 52,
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
        timestampOffset: 66,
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
        timestampOffset: 76,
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
        timestampOffset: 88,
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
        timestampOffset: 95,
        timeLabel: '08:53 UTC',
        stepSummary: 'Residual trade funds parked in European escrow',
        edgeTrustDelta: 0.74,
        isCamouflage: false,
      },
    ];
  }

  const chaffEdges: SubgraphEdge[] = chaffNodes.map((n, idx) => ({
    id: `E-CHAFF-${idx + 1}`,
    source: idx % 2 === 0 ? 'BDM-0104-48291092' : 'SG-DBS-8819-0021-9941',
    target: n.id,
    amount: 320 + idx * 45,
    currency: 'USD',
    rail: 'BEFTN Retail',
    timestampOffset: (idx * 6) % 95,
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
