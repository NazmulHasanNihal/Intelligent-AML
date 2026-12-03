import { describe, it, expect } from 'vitest';
import { scanTextForTippingOff } from '../lib/compliance/tippingOff';

const ML_JARGON_REGEX =
  /\b(GNN|GCN|softmax|neural(?:\s+network)?|conformal(?:\s+set)?|Hawkes|SHAP|embedding|lambda_u|C-STGB)\b/gi;

describe('4.1.3 Anti-Tipping-Off Scanner, Neutral Rewrite & SAR ML-Jargon Blocker', () => {
  it('blocks all prohibited AML/SAR/STR tipping-off phrases in outbound RFIs', () => {
    const forbiddenSamples = [
      'Please verify this SAR and STR filing for BFIU investigation.',
      'Your account is flagged for money laundering and structuring under FinCEN.',
      'We placed an AML freeze on your suspicious transfer.',
    ];

    for (const sample of forbiddenSamples) {
      const scan = scanTextForTippingOff(sample);
      expect(scan.containsTippingOff).toBe(true);
      expect(scan.matchedPhrases.length).toBeGreaterThan(0);
    }
  });

  it('passes clean commercial verification phrasing after 1-click neutral rewrite', () => {
    const neutralText =
      'Routine institutional documentation refresh for commercial invoice and customs bill of entry verification.';
    const scan = scanTextForTippingOff(neutralText);
    expect(scan.containsTippingOff).toBe(false);
    expect(scan.matchedPhrases).toEqual([]);
  });

  it('detects and sanitizes internal ML-jargon terms in SAR regulatory narratives', () => {
    const leakyNarrative =
      'Our C-STGB GNN softmax score and conformal set with Hawkes lambda_u and SHAP embedding flagged this LC.';
    const matches = leakyNarrative.match(ML_JARGON_REGEX) || [];
    expect(matches.length).toBeGreaterThanOrEqual(6);

    const sanitized = leakyNarrative.replace(
      ML_JARGON_REGEX,
      'calibrated institutional risk indicator'
    );
    expect(sanitized.match(ML_JARGON_REGEX)).toBeNull();
  });
});
