import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { scanTextForTippingOff } from '@/lib/compliance/tippingOff';
import { fetchBackendWithMode, engineModeHeaders } from '@/lib/backend-bridge';

const CreateRfiSchema = z.object({
  caseId: z.string(),
  targetEntity: z.string(),
  accountNumber: z.string(),
  reason: z.string().min(10),
  deadlineDays: z.number().int().min(1).max(30).default(7),
  requiredDocuments: z.array(z.string()).min(1),
});

function relativeIsoDays(offsetDays: number, hour = 9, minute = 0): { display: string; iso: string } {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  d.setUTCHours(hour, minute, 0, 0);
  const iso = d.toISOString();
  return {
    iso,
    display: iso.replace('T', ' ').slice(0, 19) + ' UTC',
  };
}

const RFI_1_REQ = relativeIsoDays(-2, 9, 0);
const RFI_1_DUE = relativeIsoDays(5, 9, 0);
const RFI_2_REQ = relativeIsoDays(-1, 10, 15);
const RFI_2_DUE = relativeIsoDays(4, 10, 15);

const INITIAL_RFIS = [
  {
    id: 'RFI-2026-0042',
    caseId: 'CASE-2026-0881',
    entityName: 'Meghna Industrial & Agro Processing Ltd (Synthetic)',
    account: 'BD22-EBLB-4829-1092-8823',
    status: 'ISSUED_PENDING',
    requestDate: RFI_1_REQ.display,
    deadline: RFI_1_DUE.iso,
    reason:
      'Routine institutional documentation refresh for LC-2026-CTG-88912 commercial invoice verification.',
    requiredDocs: ['Customs Bill of Entry', 'Supplier Commercial Invoice'],
    documentsReceived: [],
  },
  {
    id: 'RFI-2026-0043',
    caseId: 'CASE-2026-0882',
    entityName: 'Delta River Logistics & Freight Agency (Synthetic)',
    account: 'BD22-SCBL-9912-3341-7719',
    status: 'ISSUED_PENDING',
    requestDate: RFI_2_REQ.display,
    deadline: RFI_2_DUE.iso,
    reason: 'Periodic customer due diligence update and agent aggregation turnover review.',
    requiredDocs: ['Trade License', 'Agent Commission Settlement Statement'],
    documentsReceived: [],
  },
];

export const dynamic = 'force-dynamic';

export async function GET() {
  const { data, mode } = await fetchBackendWithMode(
    '/api/v1/rfi',
    { method: 'GET' },
    () => ({
      rfis: INITIAL_RFIS,
      total: INITIAL_RFIS.length,
      timestamp: new Date().toISOString(),
    }),
    { timeoutMs: 3000 }
  );

  if (Array.isArray(data)) {
    return NextResponse.json(
      {
        rfis: data,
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
    const parsed = CreateRfiSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const scan = scanTextForTippingOff(input.reason);
    if (scan.containsTippingOff) {
      return NextResponse.json(
        {
          error: 'CRITICAL_TIPPING_OFF_VIOLATION',
          message:
            'The RFI communication contains prohibited statutory terms that reveal an active SAR/STR filing or AML investigation.',
          matchedPhrases: scan.matchedPhrases,
          legalNotice:
            'Under MLPA 2012 § 6 and 31 U.S.C. § 5318(g)(2), disclosing an AML investigation carries strict criminal penalties.',
        },
        { status: 422 }
      );
    }

    const { data, mode } = await fetchBackendWithMode(
      '/api/v1/rfi',
      { method: 'POST', body: JSON.stringify(input) },
      () => ({
        success: true,
        rfi: {
          id: `RFI-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          caseId: input.caseId,
          entityName: input.targetEntity,
          account: input.accountNumber,
          status: 'ISSUED_PENDING',
          requestDate: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
          deadline: new Date(Date.now() + input.deadlineDays * 86400000).toISOString(),
          reason: input.reason,
          requiredDocs: input.requiredDocuments,
          documentsReceived: [],
        },
      }),
      { timeoutMs: 3000 }
    );

    return NextResponse.json(data, { status: 201, headers: engineModeHeaders(mode) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create RFI';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
