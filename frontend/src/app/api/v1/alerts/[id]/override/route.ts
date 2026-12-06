import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchBackendWithMode, engineModeHeaders } from '@/lib/backend-bridge';
import { computeSha256 } from '@/lib/audit/hashChain';
import { enforceServerRbac } from '@/lib/auth/serverGuard';

const OverrideSchema = z.object({
  new_score: z.number().min(0).max(1),
  new_tier: z.enum(['Tier 1', 'Tier 2', 'Tier 3', 'Tier 1 Hold', 'Tier 2 Review', 'Tier 3 Clear']),
  justification_code: z.string().min(2),
  notes: z.string().min(8),
  officer_id: z.string().min(2).optional(),
  officer_name: z.string().min(2).optional(),
  officer_role: z.string().min(2).optional(),
  original_score: z.number().min(0).max(1).optional(),
  original_tier: z.string().optional(),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const parsed = OverrideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const guard = enforceServerRbac(request, 'OVERRIDE_SCORE', input.officer_role);
    if (guard) return guard;

    const { data, mode } = await fetchBackendWithMode(
      `/api/v1/alerts/${encodeURIComponent(id)}/override`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      async () => {
        const timestamp = new Date().toISOString();
        const payload = {
          alert_id: id,
          original_score: input.original_score ?? 0.942,
          overridden_score: input.new_score,
          original_tier: input.original_tier ?? 'Tier 1',
          overridden_tier: input.new_tier,
          justification_code: input.justification_code,
          officer_notes: input.notes,
          officer_id: input.officer_id ?? 'OFFICER-CAMLCO-01',
          officer_role: input.officer_role ?? 'MLRO_CAMLCO',
          timestamp,
        };

        const canonicalJson = JSON.stringify(payload, Object.keys(payload).sort());
        const hash = await computeSha256(canonicalJson);

        return {
          status: 'OVERRIDE_RECORDED_TAMPER_EVIDENT',
          alert_id: id,
          original_score: payload.original_score,
          overridden_score: payload.overridden_score,
          original_tier: payload.original_tier,
          overridden_tier: payload.overridden_tier,
          justification_code: payload.justification_code,
          audit_block_hash: hash,
          recorded_at: timestamp,
        };
      },
      { timeoutMs: 3000 }
    );

    return NextResponse.json(data, { headers: engineModeHeaders(mode) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Alert override failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
