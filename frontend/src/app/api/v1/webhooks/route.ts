import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchBackendWithMode, engineModeHeaders } from '@/lib/backend-bridge';

const WebhookTestSchema = z.object({
  connector: z.enum(['CORE_BANKING_ISO20022', 'SWIFT_ALLIANCE_MT', 'MFS_GATEWAY_BD', 'ASYCUDA_CUSTOMS']),
  eventType: z.enum(['PAYMENT_INGRESS', 'ACCOUNT_HOLD_ACK', 'LC_AMENDMENT', 'WATCHLIST_SYNC']),
  account: z.string().min(4),
  amountUsd: z.number().nonnegative().default(12500),
  rail: z.string().default('ISO 20022 pacs.008'),
});

export const dynamic = 'force-dynamic';

export async function GET() {
  const { data, mode } = await fetchBackendWithMode(
    '/api/v1/webhooks',
    { method: 'GET' },
    () => ({
      connectors: [
        { id: 'CORE_BANKING_ISO20022', name: 'Temenos T24 / ISO 20022', status: 'CONNECTED', latencyMs: 11.4 },
        { id: 'SWIFT_ALLIANCE_MT', name: 'SWIFT Alliance MT103/MT700', status: 'CONNECTED', latencyMs: 18.2 },
        { id: 'MFS_GATEWAY_BD', name: 'bKash / Nagad MFS Clearing', status: 'CONNECTED', latencyMs: 9.8 },
        { id: 'ASYCUDA_CUSTOMS', name: 'Bangladesh Customs ASYCUDA++', status: 'SYNCED', latencyMs: 42.0 },
      ],
      timestamp: new Date().toISOString(),
    }),
    { timeoutMs: 3000 }
  );

  return NextResponse.json(data, { headers: engineModeHeaders(mode) });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = WebhookTestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data, mode } = await fetchBackendWithMode(
      '/api/v1/webhooks',
      { method: 'POST', body: JSON.stringify(input) },
      () => ({
        delivered: true,
        webhookId: `WHK-${Date.now()}`,
        httpStatus: 202,
        connector: input.connector,
        eventType: input.eventType,
        account: input.account,
        amountUsd: input.amountUsd,
        rail: input.rail,
        roundTripMs: 14,
        timestamp: new Date().toISOString(),
      }),
      { timeoutMs: 3000 }
    );

    return NextResponse.json(data, { status: 202, headers: engineModeHeaders(mode) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Webhook dispatch failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
