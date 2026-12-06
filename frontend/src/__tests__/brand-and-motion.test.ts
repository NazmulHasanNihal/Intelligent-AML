import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { MOTION_EASE, MOTION_PRESETS, MOTION_TIMINGS } from '@/lib/motion';
import { ROUTE_BREADCRUMB_MAP, resolveRouteBreadcrumb } from '@/lib/compliance/routeBreadcrumbs';

describe('Brand Identity, SVG Assets, Motion System & Breadcrumbs', () => {
  const brandDir = path.resolve(process.cwd(), 'public/brand');

  it('ships all required clean vector SVG brand assets', () => {
    const expectedFiles = [
      'logo-primary.svg',
      'logo-symbol.svg',
      'logo-dark.svg',
      'logo-light.svg',
      'logo-mono.svg',
      'favicon.svg',
      'app-icon.svg',
    ];

    for (const file of expectedFiles) {
      const fullPath = path.join(brandDir, file);
      expect(fs.existsSync(fullPath), `Missing brand asset ${file}`).toBe(true);
      const svg = fs.readFileSync(fullPath, 'utf-8');
      expect(svg).toContain('<svg');
      expect(svg).toContain('viewBox=');
    }

    expect(fs.existsSync(path.resolve(process.cwd(), 'public/icon.svg'))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), 'src/app/icon.svg'))).toBe(true);
  });

  it('defines restrained enterprise motion timings and presets', () => {
    expect(MOTION_TIMINGS.press).toBeLessThanOrEqual(0.15);
    expect(MOTION_TIMINGS.page).toBeLessThanOrEqual(0.25);
    expect(MOTION_TIMINGS.viz).toBeLessThanOrEqual(0.5);
    expect(MOTION_EASE.standard.length).toBe(4);
    expect(MOTION_PRESETS.pageEnter.animate.opacity).toBe(1);
    expect(MOTION_PRESETS.modal.animate.scale).toBe(1);
  });

  it('resolves breadcrumbs across all 17 surveillance and simulation routes', () => {
    const expectedRoutes = [
      '/app',
      '/triage',
      '/transactions',
      '/core-banking',
      '/customers',
      '/cases',
      '/graph',
      '/screening',
      '/tbml',
      '/sar',
      '/rfi',
      '/rules',
      '/governance',
      '/recourse',
      '/simulation',
      '/time-machine',
      '/stress-lab',
    ];

    expect(Object.keys(ROUTE_BREADCRUMB_MAP).length).toBe(expectedRoutes.length);
    for (const route of expectedRoutes) {
      const resolved = resolveRouteBreadcrumb(route);
      expect(resolved.href).toBe(route);
      expect(resolved.label.length).toBeGreaterThan(2);
    }

    expect(resolveRouteBreadcrumb('/cases/CAS-901')).toEqual(ROUTE_BREADCRUMB_MAP['/cases']);
  });
});
