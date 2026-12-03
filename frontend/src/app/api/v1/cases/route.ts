import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { INITIAL_CASES } from '@/lib/data/commercialSeed';
import { fetchBackendWithMode, engineModeHeaders } from '@/lib/backend-bridge';

const CreateCaseSchema = z.object({
  title: z.string().min(4),
  subjectEntity: z.string().min(2).optional(),
  entityName: z.string().min(2).optional(),
  targetAccount: z.string().min(4).default('BD22-EBLB-4829-1092-8823'),
  primaryTypology: z.string().default('TBML Over-Invoicing'),
  exposureUsd: z.number().nonnegative().default(48500),
  assignedTo: z.string().optional(),
  slaHours: z.number().int().min(1).max(720).default(72),
});

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const statusFilter = searchParams.get('status');

  const endpoint =
    statusFilter && statusFilter !== 'ALL'
      ? `/api/v1/cases?status=${encodeURIComponent(statusFilter)}`
      : '/api/v1/cases';

  const { data, mode } = await fetchBackendWithMode(
    endpoint,
    { method: 'GET' },
    () => {
      let cases = [...INITIAL_CASES];
      if (statusFilter && statusFilter !== 'ALL') {
        cases = cases.filter((c) => c.status === statusFilter);
      }
      return {
        cases,
        total: cases.length,
        timestamp: new Date().toISOString(),
      };
    },
    { timeoutMs: 3000 }
  );

  if (Array.isArray(data)) {
    return NextResponse.json(
      {
        cases: data,
        total: data.length,
        timestamp: new Date().toISOString(),
      },
      { headers: engineModeHeaders(mode) }
    );
  }

  return NextResponse.json(data, { headers: engineModeHeaders(mode) });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateCaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data, mode } = await fetchBackendWithMode(
      '/api/v1/cases',
      { method: 'POST', body: JSON.stringify(input) },
      () => ({
        success: true,
        case: {
          id: `CASE-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          createdAt: new Date().toISOString(),
          status: 'INVESTIGATION_OPEN',
          ...input,
        },
      }),
      { timeoutMs: 3000 }
    );

    return NextResponse.json(data, { status: 201, headers: engineModeHeaders(mode) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error creating case';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
