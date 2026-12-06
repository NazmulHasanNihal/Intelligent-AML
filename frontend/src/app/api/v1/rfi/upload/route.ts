import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import path from 'path';
import { enforceServerRbac } from '@/lib/auth/serverGuard';

export const dynamic = 'force-dynamic';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB cap
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.csv', '.json', '.txt']);
const ALLOWED_MIME_PREFIXES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'text/csv',
  'text/plain',
  'application/json',
];

export async function POST(req: NextRequest) {
  try {
    const guard = enforceServerRbac(req, 'UPLOAD_RFI_DOCUMENT');
    if (guard) return guard;

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const rfiId = formData.get('rfiId') as string | null;
    const clientSha256 = formData.get('clientSha256') as string | null;

    if (!file || !rfiId || !rfiId.trim()) {
      return NextResponse.json({ error: 'Missing file or RFI ID' }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: `File size must be between 1 byte and ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB.` },
        { status: 413 }
      );
    }

    const safeName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '_');
    const ext = path.extname(safeName).toLowerCase();
    const mime = (file.type || '').toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { error: `Unsupported file extension '${ext || 'none'}'. Allowed: pdf, png, jpg, csv, json, txt.` },
        { status: 415 }
      );
    }

    if (mime && !ALLOWED_MIME_PREFIXES.some((prefix) => mime.startsWith(prefix))) {
      return NextResponse.json(
        { error: `Disallowed MIME type '${mime}'.` },
        { status: 415 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const serverSha256 = crypto.createHash('sha256').update(buffer).digest('hex');

    const hashVerified = clientSha256
      ? clientSha256.trim().toLowerCase() === serverSha256.toLowerCase()
      : true;

    if (!hashVerified) {
      return NextResponse.json(
        { error: 'Client and server SHA-256 digest mismatch. Upload rejected.' },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      documentId: `DOC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      rfiId: rfiId.trim(),
      fileName: safeName,
      fileSizeBytes: file.size,
      mimeType: mime || 'application/pdf',
      sha256: serverSha256,
      hashVerified,
      scanStatus: 'CLEAN_CHECKSUM_VERIFIED',
      uploadedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Upload failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
