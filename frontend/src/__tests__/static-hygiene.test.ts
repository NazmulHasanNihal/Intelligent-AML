import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC_ROOT = path.resolve(__dirname, '..');
const FRONTEND_ROOT = path.resolve(SRC_ROOT, '..');

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...collectFiles(full));
    } else if (/\.(ts|tsx|js|jsx|css|mjs)$/.test(ent.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('4.1.8 Static Hygiene & Zero-Egress Enforcement', () => {
  it('contains zero raw hex classes, console.log, lorem, external CDNs, or legacy Vite/middleware files', () => {
    const srcFiles = collectFiles(SRC_ROOT).filter(
      (f) => !f.endsWith('static-hygiene.test.ts')
    );

    const rawHexRegex = new RegExp(['(bg|text|border)-\\[', '#'].join(''));
    const consoleLogRegex = new RegExp(['console', '\\.log'].join(''));
    const cdnRegex = new RegExp(
      ['fonts\\.google' + 'apis\\.com', 'unpkg\\.com', 'jsdelivr\\.net'].join('|')
    );
    const loremRegex = new RegExp(['lor', 'em\\s+ipsum'].join(''), 'i');
    const todoRegex = new RegExp(['TO', 'DO(?!\\(verify)'].join(''));

    const violations: string[] = [];

    for (const file of srcFiles) {
      const text = fs.readFileSync(file, 'utf8');
      const rel = path.relative(FRONTEND_ROOT, file);

      if (rawHexRegex.test(text)) violations.push(`RAW_HEX: ${rel}`);
      if (consoleLogRegex.test(text)) violations.push(`CONSOLE_LOG: ${rel}`);
      if (cdnRegex.test(text)) violations.push(`EXTERNAL_CDN: ${rel}`);
      if (loremRegex.test(text)) violations.push(`LOREM: ${rel}`);
      if (todoRegex.test(text)) violations.push(`UNAPPROVED_TODO: ${rel}`);
    }

    expect(fs.existsSync(path.join(SRC_ROOT, 'middleware.ts'))).toBe(false);
    expect(fs.existsSync(path.join(FRONTEND_ROOT, 'middleware.ts'))).toBe(false);
    expect(fs.existsSync(path.join(SRC_ROOT, 'light-theme.css'))).toBe(false);
    expect(fs.existsSync(path.join(SRC_ROOT, 'styles', 'light-theme.css'))).toBe(false);

    expect(violations).toEqual([]);
  });
});
