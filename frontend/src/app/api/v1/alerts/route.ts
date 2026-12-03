import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateFullAlertQueue, BASELINE_TIER3_CLEARED } from '@/lib/data/commercialSeed';
import { fetchBackendWithMode, engineModeHeaders } from '@/lib/backend-bridge';

const AlertsQuerySchema = z.object({
  tier: z.enum(['ALL', 'T1', 'T2', 'T3']).default('ALL'),
  rail: z.string().optional(),
  status: z.string().optional(),
  q: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(2500).default(100),
});

const CreateAlertSchema = z.object({
  id: z.string().optional(),
  account: z.string().min(4),
  entityName: z.string().min(2),
  amount: z.number().positive(),
  rail: z.string().default('SWIFT MT103'),
  counterparty: z.string().default('EXT-UNKNOWN'),
  counterpartyName: z.string().default('External Counterparty'),
  counterpartyCountry: z.string().default('International'),
  tierCode: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  riskScore: z.number().min(0).max(1).default(0.91),
  typology: z.string().default('High-Velocity Conduit'),
  whyFlagged: z.string().default('Ingested via BFF API v1 alert pipeline'),
});

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const parsed = AlertsQuerySchema.safeParse({
    tier: searchParams.get('tier') || 'ALL',
    rail: searchParams.get('rail') || undefined,
    status: searchParams.get('status') || undefined,
    q: searchParams.get('q') || undefined,
    limit: searchParams.get('limit') || 100,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const query = parsed.data;
  const { data, mode } = await fetchBackendWithMode(
    `/api/v1/alerts?${searchParams.toString()}`,
    { method: 'GET' },
    () => {
      let queue = generateFullAlertQueue();
      if (query.tier !== 'ALL') {
        const targetCode = query.tier === 'T1' ? 1 : query.tier === 'T2' ? 2 : 3;
        queue = queue.filter((a) => a.tierCode === targetCode);
      }
      if (query.rail && query.rail !== 'ALL') {
        const railLower = query.rail.toLowerCase();
        queue = queue.filter((a) => a.rail.toLowerCase().includes(railLower));
      }
      if (query.status && query.status !== 'ALL') {
        queue = queue.filter((a) => a.status === query.status);
      }
      if (query.q) {
        const qLower = query.q.toLowerCase();
        queue = queue.filter(
          (a) =>
            a.id.toLowerCase().includes(qLower) ||
            a.entityName.toLowerCase().includes(qLower) ||
            a.account.toLowerCase().includes(qLower) ||
            a.typology.toLowerCase().includes(qLower)
        );
      }

      return {
        alerts: queue.slice(0, query.limit),
        total: queue.length,
        tier1Total: queue.filter((a) => a.tierCode === 1).length,
        tier2Total: queue.filter((a) => a.tierCode === 2).length,
        baselineTier3Cleared: BASELINE_TIER3_CLEARED,
        timestamp: new Date().toISOString(),
      };
    },
    { timeoutMs: 3000 }
  );

  return NextResponse.json(data, { headers: engineModeHeaders(mode) });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateAlertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data, mode } = await fetchBackendWithMode(
      '/api/v1/alerts',
      { method: 'POST', body: JSON.stringify(input) },
      () => ({
        success: true,
        alert: {
          id: input.id || `ALT-${Date.now()}`,
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
          account: input.account,
          entityName: input.entityName,
          amount: input.amount,
          amountBdt: input.amount * 120,
          rail: input.rail,
          bic: 'EBLBBDDH',
          counterparty: input.counterparty,
          counterpartyName: input.counterpartyName,
          counterpartyBic: 'EBILAEAD',
          counterpartyCountry: input.counterpartyCountry,
          tier:
            input.tierCode === 1
              ? 'Tier 1 Hold'
              : input.tierCode === 2
                ? 'Tier 2 Review'
                : 'Tier 3 Clear',
          tierCode: input.tierCode,
          riskScore: input.riskScore,
          status: 'PENDING_TRIAGE',
          assignee: 'Unassigned',
          typology: input.typology,
          typologyBadge: input.typology.split(' ')[0] || 'CONDUIT',
          decisionSet:
            input.tierCode === 1 ? 'Γ = {1}' : input.tierCode === 2 ? 'Γ = {0, 1}' : 'Γ = {0}',
          slaMinutesLeft: input.tierCode === 1 ? 60 : 240,
          whyFlagged: input.whyFlagged,
          flowConservationRatio: 0.96,
          velocityBurstScore: 3.4,
        },
      }),
      { timeoutMs: 3000 }
    );

    return NextResponse.json(data, { status: 201, headers: engineModeHeaders(mode) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to ingest alert';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
