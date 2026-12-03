import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeSha256,
  getAuditChain,
  verifyAuditChain,
  tamperAuditBlock,
  restoreAuditChain,
  createChainedAuditEntry,
} from '../lib/audit/hashChain';

describe('4.1.5 WebCrypto SHA-256 WORM Chaining & 4-Leaf SAR Merkle Root', () => {
  beforeEach(() => {
    restoreAuditChain();
  });

  it('computes deterministic 4-leaf SAR Merkle Root via WebCrypto SHA-256', async () => {
    const leaf1 = await computeSha256('CASE-2026-0881|Meghna Industrial');
    const leaf2 = await computeSha256('MLPA 2012 § 25 TBML Narrative');
    const leaf3 = await computeSha256('e3b0c44298fc1c149afbf4c8996fb924');
    const leaf4 = await computeSha256('BFIU_STR1|BNK-4419|signed=true');

    const nodeA = await computeSha256(`${leaf1}${leaf2}`);
    const nodeB = await computeSha256(`${leaf3}${leaf4}`);
    const root1 = await computeSha256(`${nodeA}${nodeB}`);
    const root2 = await computeSha256(`${nodeA}${nodeB}`);

    expect(root1).toHaveLength(64);
    expect(root1).toBe(root2);
  });

  it('validates intact SHA-256 WORM chain and fails immediately on tampered block', async () => {
    const chain = getAuditChain();
    const last = chain[chain.length - 1]!;
    const appended = await createChainedAuditEntry(
      last.currentHash || last.merkleHash,
      chain.length + 1,
      'SAR_CHECKER_APPROVED',
      'Kazi Rafiqul Islam, CAMS',
      'BNK-7842',
      'BD22-EBLB-4829-1092-8823',
      'BFIU-SEC-25_STR',
      'goAML v4.2 STR transmitted.'
    );
    chain.push(appended);

    const validRes = await verifyAuditChain(chain);
    expect(validRes.isValid).toBe(true);

    tamperAuditBlock(1, 'CORRUPTED_BLOCK_DETAILS');
    const tamperedRes = await verifyAuditChain();
    expect(tamperedRes.isValid).toBe(false);
    expect(tamperedRes.status).toBe('TAMPER_DETECTED');
  });
});
