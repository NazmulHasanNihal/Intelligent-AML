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
  timestampOffset: number; // 0..100 for Hawkes temporal playback
  edgeTrustDelta: number; // 0.00..0.99
  isCamouflage: boolean;
}

export const dynamic = 'force-dynamic';

function buildDeterministicSubgraph(centerNodeId: string, maxHops: number) {
  const coreNodes: SubgraphNode[] = [
    {
      id: centerNodeId,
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
      label: 'JAFZA Counterparty',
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
      label: 'MFS Hub #1',
      entityName: 'Kushiyara Cash Aggregator (Synthetic)',
      type: 'mule',
      riskScore: 0.892,
      tier: 1,
      hopDistance: 1,
      jurisdiction: 'BGD',
      phiFlow: 0.982,
      lambdaU: 6.45,
      isCamouflage: false,
    },
    {
      id: 'MTC-0208-99123341',
      label: 'Mule Feeder',
      entityName: 'Surma River Logistics Agency (Synthetic)',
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

  // Add 16 deterministic retail/utility camouflage nodes across hops 1..3 (total 24 nodes)
  const retailNames = [
    'DESCO Electricity Utility',
    'WASA Municipal Water',
    'Grameenphone Corporate',
    'Chattogram Port Authority',
    'BRAC Payroll Clearing',
    'Meghna Fuel Depot',
    'Square Pharma Domestic',
    'Aarong Retail Vendor',
    'BTCL Telecom Settlement',
    'Dhaka Gas Transmission',
    'Biman Freight Cargo',
    'Sonali Tax Treasury',
    'Apex Footwear Domestic',
    'Bengal Logistics Fleet',
    'Padma Packaging Vendor',
    'Eastern Insurance Premium',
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

  const allNodes = [...coreNodes, ...chaffNodes].filter((n) => n.hopDistance <= maxHops);
  const nodeIds = new Set(allNodes.map((n) => n.id));

  const coreEdges: SubgraphEdge[] = [
    {
      id: 'E-1',
      source: 'BD22-SCBL-9912-3341-7719',
      target: centerNodeId,
      amount: 7950,
      currency: 'USD',
      rail: 'BEFTN / Cash',
      timestampOffset: 15,
      edgeTrustDelta: 0.89,
      isCamouflage: false,
    },
    {
      id: 'E-2',
      source: 'MFS-BKASH-0171-8840',
      target: centerNodeId,
      amount: 9200,
      currency: 'USD',
      rail: 'bKash MFS',
      timestampOffset: 28,
      edgeTrustDelta: 0.87,
      isCamouflage: false,
    },
    {
      id: 'E-3',
      source: centerNodeId,
      target: 'AE-EBIL-4412-8819-3301',
      amount: 48500,
      currency: 'USD',
      rail: 'SWIFT MT700 (LC)',
      timestampOffset: 44,
      edgeTrustDelta: 0.95,
      isCamouflage: false,
    },
    {
      id: 'E-4',
      source: 'AE-EBIL-4412-8819-3301',
      target: 'SG-DBS-8819-0021-9941',
      amount: 47200,
      currency: 'USD',
      rail: 'SWIFT MT103',
      timestampOffset: 62,
      edgeTrustDelta: 0.91,
      isCamouflage: false,
    },
    {
      id: 'E-5',
      source: 'AE-EBIL-4412-8819-3301',
      target: 'HK-HSBC-3310-7712-9012',
      amount: 21400,
      currency: 'USD',
      rail: 'ISO 20022 pacs.008',
      timestampOffset: 71,
      edgeTrustDelta: 0.83,
      isCamouflage: false,
    },
    {
      id: 'E-6',
      source: 'SG-DBS-8819-0021-9941',
      target: 'KY-CIMA-7719-4402-1102',
      amount: 46800,
      currency: 'USD',
      rail: 'SWIFT MT103',
      timestampOffset: 88,
      edgeTrustDelta: 0.97,
      isCamouflage: false,
    },
    {
      id: 'E-7',
      source: 'HK-HSBC-3310-7712-9012',
      target: 'CH-UBSW-4412-0091-8822',
      amount: 19800,
      currency: 'USD',
      rail: 'SWIFT MT103',
      timestampOffset: 94,
      edgeTrustDelta: 0.72,
      isCamouflage: false,
    },
  ];

  const chaffEdges: SubgraphEdge[] = chaffNodes.map((n, idx) => ({
    id: `E-CHAFF-${idx + 1}`,
    source: idx % 2 === 0 ? centerNodeId : 'SG-DBS-8819-0021-9941',
    target: n.id,
    amount: 320 + idx * 45,
    currency: 'USD',
    rail: 'BEFTN Retail',
    timestampOffset: (idx * 6) % 95,
    edgeTrustDelta: Number((0.04 + (idx % 6) * 0.06).toFixed(2)),
    isCamouflage: true,
  }));

  const edges = [...coreEdges, ...chaffEdges].filter(
    (e) => nodeIds.has(e.source) && nodeIds.has(e.target)
  );

  return {
    centerNodeId,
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
