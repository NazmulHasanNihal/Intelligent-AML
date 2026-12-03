import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { appendAuditLog, getAuditChain, verifyAuditChain } from '@/lib/audit/hashChain';
import { fetchBackendWithMode, engineModeHeaders } from '@/lib/backend-bridge';

const AppendAuditSchema = z.object({
  action: z.string().min(2),
  officerId: z.string().min(2).default('BNK-4419'),
  officerName: z.string().min(2).default('Amina Rahman, CFE'),
  role: z.string().min(2).default('INVESTIGATOR_L2'),
  targetId: z.string().min(2).default('GLOBAL_LEDGER'),
  details: z.string().min(4),
  jurisdiction: z.enum(['BD_BFIU', 'US_FINCEN', 'EU_AMLA']).default('BD_BFIU'),
  checkerId: z.string().nullable().optional(),
  checkerName: z.string().nullable().optional(),
});

export const dynamic = 'force-dynamic';

export async function GET() {
  const { data, mode } = await fetchBackendWithMode(
    '/api/v1/audit',
    { method: 'GET' },
    async () => {
      const chain = getAuditChain();
      const verification = await verifyAuditChain(chain);
      return {
        chain,
        length: chain.length,
        latestHash: chain[chain.length - 1]?.currentHash || '',
        verification,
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
    const parsed = AppendAuditSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data, mode } = await fetchBackendWithMode(
      '/api/v1/audit',
      { method: 'POST', body: JSON.stringify(input) },
      async () => {
        const block = await appendAuditLog(input);
        return { success: true, block };
      },
      { timeoutMs: 3000 }
    );

    return NextResponse.json(data, { status: 201, headers: engineModeHeaders(mode) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Audit append failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
