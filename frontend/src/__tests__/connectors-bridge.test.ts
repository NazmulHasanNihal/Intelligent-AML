import { describe, it, expect, vi, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { fetchBackendWithMode, engineModeHeaders } from '../lib/backend-bridge';
import { POST as scorePost } from '../app/api/v1/score/route';
import { POST as sarPost } from '../app/api/v1/sar/route';
import { screenWatchlistCandidate } from '../lib/screening/watchlistRegistry';

describe('4.1.7 Connectors Bridge, Zod Validation, goAML XML & Jaro-Winkler Screening', () => {
  const origBackend = process.env.FASTAPI_BACKEND_URL;

  afterEach(() => {
    if (origBackend) process.env.FASTAPI_BACKEND_URL = origBackend;
    else delete process.env.FASTAPI_BACKEND_URL;
    vi.restoreAllMocks();
  });

  it('falls back deterministically to serverless-demo when FASTAPI_BACKEND_URL is unset or times out', async () => {
    delete process.env.FASTAPI_BACKEND_URL;
    const res1 = await fetchBackendWithMode('/api/v1/health', { method: 'GET' }, () => ({ ok: true }));
    expect(res1.mode).toBe('serverless-demo');
    expect(engineModeHeaders(res1.mode)['X-AML-Engine-Mode']).toBe('serverless-demo');

    process.env.FASTAPI_BACKEND_URL = 'http://127.0.0.1:59999';
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('AbortError: timeout'));
    const res2 = await fetchBackendWithMode('/api/v1/health', { method: 'GET' }, () => ({ ok: true }));
    expect(res2.mode).toBe('serverless-demo');
  });

  it('rejects invalid /api/v1/score and /api/v1/sar payloads via Zod validation', async () => {
    const badScoreReq = new NextRequest('http://localhost:3000/api/v1/score', {
      method: 'POST',
      body: JSON.stringify({ amount: -10 }),
      headers: { 'Content-Type': 'application/json' },
    });
    const scoreRes = await scorePost(badScoreReq);
    expect(scoreRes.status).toBe(400);

    const badSarReq = new NextRequest('http://localhost:3000/api/v1/sar', {
      method: 'POST',
      body: JSON.stringify({
        caseId: 'CASE-2026-0881',
        narrative: 'Valid length statutory narrative exceeding twenty characters.',
        makerOfficer: 'Amina Rahman',
        checkerOfficer: 'Amina Rahman',
        mfaCode: '123456',
      }),
      headers: { 'Content-Type': 'application/json' },
    });
    const sarRes = await sarPost(badSarReq);
    expect(sarRes.status).toBe(403);
  });

  it('accepts valid 4-Eyes goAML v4.2 SAR submission and scores fuzzy Jaro-Winkler watchlist hits', async () => {
    const goodSarReq = new NextRequest('http://localhost:3000/api/v1/sar', {
      method: 'POST',
      body: JSON.stringify({
        caseId: 'CASE-2026-0881',
        jurisdiction: 'BD_BFIU',
        filingType: 'BFIU_STR_1',
        narrative: 'Statutory ASYCUDA +333.7% TBML over-invoicing summary under MLPA 2012 § 25.',
        makerOfficer: 'Amina Rahman',
        checkerOfficer: 'Kazi Rafiqul Islam',
        mfaCode: '482910',
      }),
      headers: { 'Content-Type': 'application/json' },
    });
    const sarRes = await sarPost(goodSarReq);
    expect(sarRes.status).toBe(201);
    const json = await sarRes.json();
    expect(json.schema).toContain('goAML v4.2 XML');

    const hits = screenWatchlistCandidate('Gulf Star Commodities FZE');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]!.matchScore).toBeGreaterThan(75);
  });
});
