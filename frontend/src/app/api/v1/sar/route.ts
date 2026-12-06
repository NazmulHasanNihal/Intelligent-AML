import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { INITIAL_CTR_RECORDS } from '@/lib/data/commercialSeed';
import { fetchBackendWithMode, engineModeHeaders } from '@/lib/backend-bridge';
import { enforceServerRbac } from '@/lib/auth/serverGuard';

const SubmitSarSchema = z.object({
  caseId: z.string().min(3),
  jurisdiction: z.enum(['BD_BFIU', 'US_FINCEN', 'EU_AMLA']).default('BD_BFIU'),
  filingType: z.enum(['BFIU_STR_1', 'FINCEN_FORM_111', 'EU_GOAML_STR']).default('BFIU_STR_1'),
  narrative: z.string().min(20),
  makerOfficer: z.string().min(2),
  checkerOfficer: z.string().min(2),
  mfaCode: z.string().regex(/^\d{6}$/, '6-digit MFA code required'),
});

export const dynamic = 'force-dynamic';

export async function GET() {
  const { data, mode } = await fetchBackendWithMode(
    '/api/v1/sar',
    { method: 'GET' },
    () => ({
      dockets: [
        {
          id: 'SAR-2026-8812',
          caseId: 'CASE-2026-0881',
          jurisdiction: 'BD_BFIU',
          filingType: 'BFIU_STR_1',
          schemaVersion: 'goAML v4.2 XML',
          status: 'PENDING_FOUR_EYES',
          exposureBdt: 5820000,
          exposureUsd: 48500,
        },
      ],
      ctrRecords: INITIAL_CTR_RECORDS,
      timestamp: new Date().toISOString(),
    }),
    { timeoutMs: 3000 }
  );

  return NextResponse.json(data, { headers: engineModeHeaders(mode) });
}

export async function POST(req: NextRequest) {
  try {
    const guard = enforceServerRbac(req, 'APPROVE_REGULATORY_SAR');
    if (guard) return guard;

    const body = await req.json();
    const parsed = SubmitSarSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.makerOfficer.trim() === input.checkerOfficer.trim()) {
      return NextResponse.json(
        { error: '4-Eyes Maker-Checker violation: Maker and Checker must be distinct officers.' },
        { status: 403 }
      );
    }

    const { data, mode } = await fetchBackendWithMode(
      '/api/v1/sar',
      { method: 'POST', body: JSON.stringify(input) },
      () => ({
        success: true,
        filingId: `STR-${Date.now()}`,
        schema: input.jurisdiction === 'US_FINCEN' ? 'FinCEN Form 111 BSA XML' : 'goAML v4.2 XML',
        status: 'CERTIFIED_AND_TRANSMITTED',
        submittedAt: new Date().toISOString(),
      }),
      { timeoutMs: 3000 }
    );

    return NextResponse.json(data, { status: 201, headers: engineModeHeaders(mode) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'SAR submission failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
