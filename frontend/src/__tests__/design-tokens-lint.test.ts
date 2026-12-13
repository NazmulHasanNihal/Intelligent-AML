import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildEasedOklabGradient } from '@/lib/styles/gradients';

const SRC_ROOT = path.resolve(__dirname, '..');

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === '.next') continue;
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('Design System Tokens & 17 Polish Rules Static Gate (Rule 10)', () => {
  const sourceFiles = collectSourceFiles(SRC_ROOT);

  it('defines single-hue OKLCH brand tokens and zero rgba(0,0,0) shadows', () => {
    const globals = fs.readFileSync(path.join(SRC_ROOT, 'app', 'globals.css'), 'utf8');
    const tokens = fs.readFileSync(path.join(SRC_ROOT, 'styles', 'tokens.css'), 'utf8');

    expect(globals).toContain('--brand-hue: 245');
    expect(globals).toContain('oklch(');
    expect(globals).toContain('min-height: 100svh;');
    expect(globals).toContain('slashed-zero');
    expect(globals).toContain('hanging-punctuation: first');
    expect(tokens).toContain('--brand-hue: 245');

    const rgbaBlackViolations: string[] = [];
    for (const file of sourceFiles) {
      const text = fs
        .readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      if (/rgba\(\s*0\s*,\s*0\s*,\s*0/.test(text)) {
        rgbaBlackViolations.push(path.relative(SRC_ROOT, file));
      }
    }
    expect(rgbaBlackViolations).toEqual([]);
  });

  it('blocks raw min-h-screen / 100vh without svh fallback, sub-12px text classes, and font-weight < 400', () => {
    const sub12pxRegex = /\btext-\[(?:[0-9]|1[01])px\]/;
    const thinWeightRegex = /\bfont-(?:thin|extralight|light)\b/;
    const rawMinHScreenRegex = /\bmin-h-screen\b(?!-safe)/;

    const violations: string[] = [];
    for (const file of sourceFiles) {
      const rel = path.relative(SRC_ROOT, file);
      const text = fs.readFileSync(file, 'utf8');

      if (sub12pxRegex.test(text)) violations.push(`SUB_12PX_FONT: ${rel}`);
      if (thinWeightRegex.test(text)) violations.push(`THIN_FONT_WEIGHT: ${rel}`);
      if (rawMinHScreenRegex.test(text)) violations.push(`RAW_MIN_H_SCREEN: ${rel}`);
    }

    expect(violations).toEqual([]);
  });

  it('generates multi-stop (8-12 stops) OKLab eased gradients cleanly', () => {
    const grad = buildEasedOklabGradient(
      '180deg',
      { l: 0.24, a: -0.02, b: -0.05, alpha: 0.3 },
      { l: 0.14, a: -0.01, b: -0.02, alpha: 0.0 },
      10
    );
    expect(grad).toContain('linear-gradient(180deg');
    const oklabCount = (grad.match(/oklab\(/g) || []).length;
    expect(oklabCount).toBe(11);
  });

  it('keeps mono font references standardized on IBM Plex Mono CSS variable', () => {
    const globals = fs.readFileSync(path.join(SRC_ROOT, 'app', 'globals.css'), 'utf8');
    const tokens = fs.readFileSync(path.join(SRC_ROOT, 'styles', 'tokens.css'), 'utf8');
    const tailwindCfg = fs.readFileSync(path.resolve(SRC_ROOT, '..', 'tailwind.config.js'), 'utf8');

    expect(globals).toContain('--font-ibm-plex-mono');
    expect(tokens).not.toContain('JetBrains Mono');
    expect(tailwindCfg).toContain('--font-ibm-plex-mono');
  });
});
