import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const QA_SCREEN_DIR = path.resolve(process.cwd(), 'qa', 'screens');

interface ViewportSpec {
  name: string;
  width: number;
  height: number;
  isMobile: boolean;
}

const MATRIX_VIEWPORTS: ViewportSpec[] = [
  { name: 'mobile-390', width: 390, height: 844, isMobile: true },
  { name: 'tablet-768', width: 768, height: 1024, isMobile: true },
  { name: 'laptop-1280', width: 1280, height: 800, isMobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, isMobile: false },
  { name: 'wide-1920', width: 1920, height: 1080, isMobile: false },
];

const CORE_ROUTES = ['/', '/app', '/triage', '/governance'] as const;
const SECONDARY_ROUTES = [
  '/screening',
  '/customers',
  '/cases',
  '/graph',
  '/tbml',
  '/sar',
  '/rfi',
  '/rules',
  '/recourse',
  '/styleguide',
] as const;

async function auditCurrentView(
  page: Page,
  route: string,
  vp: ViewportSpec,
  theme: 'dark' | 'light',
  lang: 'en' | 'bn',
  captureScreenshot: boolean
) {
  // Verify 0px horizontal overflow
  const layoutMetrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const scrollW = doc.scrollWidth;
    const innerW = window.innerWidth;

    // Inspect leaf visible text nodes for < 12px computed fontSize (skip sr-only or SVG tspan helpers)
    const tinyTextNodes: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = node.textContent?.trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el) continue;
      if (el.closest('svg') || el.closest('[aria-hidden="true"]') || el.classList.contains('sr-only')) {
        continue;
      }
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const fontSize = parseFloat(style.fontSize);
      if (fontSize < 11.5) {
        tinyTextNodes.push(`${el.tagName}.${el.className}:${fontSize}px("${text.slice(0, 20)}")`);
      }
    }

    // Inspect aligned KPI/Bento row height variance (within same grid row)
    const misalignedRows: string[] = [];
    const grids = document.querySelectorAll('.grid');
    grids.forEach((grid, idx) => {
      const children = Array.from(grid.children).filter((c) => {
        const r = c.getBoundingClientRect();
        return r.width > 80 && r.height > 40;
      });
      if (children.length < 2) return;
      const byTop = new Map<number, number[]>();
      children.forEach((c) => {
        const r = c.getBoundingClientRect();
        const topBucket = Math.round(r.top / 4) * 4;
        const arr = byTop.get(topBucket) ?? [];
        arr.push(r.height);
        byTop.set(topBucket, arr);
      });
      byTop.forEach((heights) => {
        if (heights.length >= 2) {
          const diff = Math.max(...heights) - Math.min(...heights);
          if (diff > 2) {
            misalignedRows.push(`grid-${idx}:diff=${diff.toFixed(1)}px`);
          }
        }
      });
    });

    // Check primary interactive buttons/links inside main for minimum touch target size & sibling intersection
    const smallTargets: string[] = [];
    const overlaps: string[] = [];
    const controls = Array.from(
      document.querySelectorAll('main a, main button, nav a, nav button, header button')
    ).filter((el) => {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top >= 0 && r.left >= 0 && r.right <= innerW + 2;
    });

    for (const el of controls) {
      const r = el.getBoundingClientRect();
      const isCompactInline =
        el.closest('[role="tablist"]') || el.closest('table') || el.closest('.recharts-wrapper');
      if (!isCompactInline && (r.width < 22 || r.height < 22)) {
        smallTargets.push(`${el.textContent?.trim().slice(0, 18) || el.tagName}:${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    }

    for (let i = 0; i < Math.min(controls.length, 60); i++) {
      const a = controls[i]!;
      const zoneA = a.closest('header') ? 'header' : a.closest('nav') ? 'nav' : 'main';
      const ra = a.getBoundingClientRect();
      for (let j = i + 1; j < Math.min(controls.length, 60); j++) {
        const b = controls[j]!;
        const zoneB = b.closest('header') ? 'header' : b.closest('nav') ? 'nav' : 'main';
        if (zoneA !== zoneB) continue;
        if (a.contains(b) || b.contains(a)) continue;
        const rb = b.getBoundingClientRect();
        const xOverlap = Math.max(0, Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left));
        const yOverlap = Math.max(0, Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top));
        if (xOverlap > 2 && yOverlap > 2) {
          overlaps.push(`${a.tagName}<->${b.tagName}(${Math.round(xOverlap)}x${Math.round(yOverlap)})`);
        }
      }
    }

    // Check SVG chart axis labels for horizontal viewport clipping
    const clippedSvgText: string[] = [];
    document.querySelectorAll('.recharts-wrapper svg text').forEach((t) => {
      const r = t.getBoundingClientRect();
      if (r.width > 0 && (r.right > innerW + 2 || r.left < -2)) {
        clippedSvgText.push(t.textContent?.trim() || 'svg-text');
      }
    });

    return { scrollW, innerW, tinyTextNodes, misalignedRows, smallTargets, overlaps, clippedSvgText };
  });

  expect(
    layoutMetrics.scrollW,
    `Horizontal overflow on ${route} (${vp.name}, ${theme}, ${lang}): scrollWidth=${layoutMetrics.scrollW} > innerWidth=${layoutMetrics.innerW}`
  ).toBeLessThanOrEqual(layoutMetrics.innerW + 1);
  expect(
    layoutMetrics.tinyTextNodes,
    `Sub-12px text detected on ${route} (${vp.name}): ${layoutMetrics.tinyTextNodes.join(', ')}`
  ).toEqual([]);
  expect(
    layoutMetrics.misalignedRows,
    `Misaligned grid cards on ${route} (${vp.name}): ${layoutMetrics.misalignedRows.join(', ')}`
  ).toEqual([]);
  expect(
    layoutMetrics.smallTargets,
    `Undersized touch targets on ${route} (${vp.name}): ${layoutMetrics.smallTargets.join(', ')}`
  ).toEqual([]);
  expect(
    layoutMetrics.overlaps,
    `Overlapping controls on ${route} (${vp.name}): ${layoutMetrics.overlaps.join(', ')}`
  ).toEqual([]);
  expect(
    layoutMetrics.clippedSvgText,
    `Clipped SVG text on ${route} (${vp.name}): ${layoutMetrics.clippedSvgText.join(', ')}`
  ).toEqual([]);

  // @axe-core/playwright WCAG 2.1 AA scan
  const axeResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const severeViolations = axeResults.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical'
  );
  expect(
    severeViolations,
    `Axe serious/critical violations on ${route} (${vp.name}, ${theme}): ${severeViolations
      .map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.target.join(',')})`)
      .join(' | ')}`
  ).toEqual([]);

  if (captureScreenshot) {
    fs.mkdirSync(QA_SCREEN_DIR, { recursive: true });
    const slug = route === '/' ? 'landing' : route.replace(/^\//, '').replace(/\//g, '_');
    const filePath = path.join(QA_SCREEN_DIR, `${slug}_${vp.name}_${theme}_${lang}.png`);
    await page.screenshot({ path: filePath, fullPage: false });
  }
}

test.describe('Phase 4.2 Design, Alignment, Responsive & Accessibility Audit', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('aml_cookie_consent', 'accepted');
    });
  });

  for (const vp of MATRIX_VIEWPORTS) {
    test(`Core routes matrix (${vp.name}: ${vp.width}x${vp.height}) — dark/light x en/bn`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      const failedRequests: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400 && !res.url().includes('favicon')) {
          failedRequests.push(`${res.status()} ${res.url()}`);
        }
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of CORE_ROUTES) {
        for (const theme of ['dark', 'light'] as const) {
          await page.goto(route, { waitUntil: 'domcontentloaded' });
          await page.waitForSelector('h1', { timeout: 10_000 });
          await page.evaluate((t) => {
            localStorage.setItem('theme', t);
            document.documentElement.setAttribute('data-theme', t);
            document.documentElement.classList.toggle('light', t === 'light');
            document.documentElement.classList.toggle('dark', t !== 'light');
          }, theme);
          await page.waitForTimeout(240);

          // EN audit (capture desktop-1440 and mobile-390 screenshots)
          const shouldCapture = vp.name === 'desktop-1440' || (vp.name === 'mobile-390' && theme === 'dark');
          await auditCurrentView(page, route, vp, theme, 'en', shouldCapture);

          // BN toggle audit on dark desktop/mobile to cover en/bn parity without redundant rebuilds
          if (theme === 'dark') {
            const langBtn = page.getByRole('button', { name: /Toggle.*language/i }).first();
            if (await langBtn.isVisible()) {
              await langBtn.click();
              await page.waitForTimeout(80);
              await auditCurrentView(page, route, vp, theme, 'bn', false);
              await langBtn.click();
            }
          }
        }
      }

      expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
      expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
      expect(failedRequests, `Failed HTTP responses: ${failedRequests.join('; ')}`).toEqual([]);
    });
  }

  test('Secondary analyst routes matrix (desktop-1440 & mobile-390, dark & light)', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedRequests: string[] = [];

    let activeContext = '';
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`${activeContext}: ${msg.text()}`);
    });
    page.on('pageerror', (err) => pageErrors.push(`${activeContext}: ${err.message}`));
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        failedRequests.push(`${activeContext}: ${res.status()} ${res.url()}`);
      }
    });

    const vps = [
      { name: 'desktop-1440', width: 1440, height: 900, isMobile: false },
      { name: 'mobile-390', width: 390, height: 844, isMobile: true },
    ];

    for (const vp of vps) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of SECONDARY_ROUTES) {
        for (const theme of ['dark', 'light'] as const) {
          activeContext = `${route} (${vp.name}, ${theme})`;
          await page.goto(route, { waitUntil: 'domcontentloaded' });
          await page.waitForSelector('h1', { timeout: 10_000 });
          await page.evaluate((t) => {
            localStorage.setItem('theme', t);
            document.documentElement.setAttribute('data-theme', t);
            document.documentElement.classList.toggle('light', t === 'light');
            document.documentElement.classList.toggle('dark', t !== 'light');
          }, theme);
          await page.waitForTimeout(240);
          await auditCurrentView(
            page,
            route,
            vp,
            theme,
            'en',
            vp.name === 'desktop-1440' && theme === 'dark'
          );
        }
      }
    }

    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
    expect(failedRequests, `Failed HTTP responses: ${failedRequests.join('; ')}`).toEqual([]);
  });
});
