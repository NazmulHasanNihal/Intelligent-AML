import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const AUDIT_SCREEN_DIR = path.resolve(process.cwd(), 'qa', 'visual_audit');

const ALL_23_ROUTES = [
  '/',
  '/app',
  '/triage',
  '/transactions',
  '/core-banking',
  '/customers',
  '/cases',
  '/cases/CASE-2026-0881',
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
  '/styleguide',
  '/terms',
  '/privacy',
  '/cookies',
] as const;

interface RouteMetric {
  route: string;
  theme: 'dark' | 'light';
  viewport: string;
  loadMs: number;
  cls: number;
  overflowPx: number;
  bodyFont: string;
  monoFont: string | null;
  brokenImages: number;
  tinyTextCount: number;
  axeViolations: string[];
  consoleErrors: string[];
}

async function auditRoute(
  page: Page,
  route: string,
  width: number,
  height: number,
  theme: 'dark' | 'light',
  screenshotSlug?: string
): Promise<RouteMetric> {
  const consoleErrors: string[] = [];
  const onConsole = (msg: any) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  };
  const onPageError = (err: Error) => {
    consoleErrors.push(err.message);
  };

  page.on('console', onConsole);
  page.on('pageerror', onPageError);

  await page.setViewportSize({ width, height });
  await page.addInitScript((t) => {
    localStorage.setItem('aml_cookie_consent', 'accepted');
    localStorage.setItem('aml_first_run_tour_v35_dismissed', '1');
    localStorage.setItem('theme', t);
  }, theme);

  const start = Date.now();
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    (t) => {
      document.documentElement.setAttribute('data-theme', t);
      document.documentElement.classList.toggle('light', t === 'light');
      document.documentElement.classList.toggle('dark', t === 'dark');
    },
    theme
  );
  await page.waitForTimeout(260);
  const loadMs = Date.now() - start;

  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const overflowPx = Math.max(0, doc.scrollWidth - window.innerWidth);
    const bodyFont = window.getComputedStyle(document.body).fontFamily;
    const monoEl = document.querySelector('.font-mono, code, pre, kbd');
    const monoFont = monoEl ? window.getComputedStyle(monoEl).fontFamily : null;

    const brokenImages = Array.from(document.querySelectorAll('img')).filter(
      (img) => !img.complete || img.naturalWidth === 0
    ).length;

    let cls = 0;
    const entries = performance.getEntriesByType('layout-shift') as any[];
    for (const e of entries) {
      if (!e.hadRecentInput) cls += e.value || 0;
    }

    const tinyText: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n: Node | null;
    while ((n = walker.nextNode())) {
      const txt = n.textContent?.trim();
      if (!txt) continue;
      const el = n.parentElement;
      if (!el || el.closest('svg') || el.closest('[aria-hidden="true"]') || el.classList.contains('sr-only')) {
        continue;
      }
      const st = window.getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (parseFloat(st.fontSize) < 11.5) {
        tinyText.push(`${el.tagName}:${parseFloat(st.fontSize)}px("${txt.slice(0, 18)}")`);
      }
    }

    return { overflowPx, bodyFont, monoFont, brokenImages, cls: Number(cls.toFixed(4)), tinyText };
  });

  const axeRes = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const axeViolations = axeRes.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => `${v.id}: ${v.nodes[0]?.target.join(',')}`);

  if (screenshotSlug) {
    fs.mkdirSync(AUDIT_SCREEN_DIR, { recursive: true });
    await page.screenshot({
      path: path.join(AUDIT_SCREEN_DIR, `${screenshotSlug}.png`),
      fullPage: false,
    });
  }

  page.off('console', onConsole);
  page.off('pageerror', onPageError);

  return {
    route,
    theme,
    viewport: `${width}x${height}`,
    loadMs,
    cls: metrics.cls,
    overflowPx: metrics.overflowPx,
    bodyFont: metrics.bodyFont,
    monoFont: metrics.monoFont,
    brokenImages: metrics.brokenImages,
    tinyTextCount: metrics.tinyText.length,
    axeViolations,
    consoleErrors,
  };
}

test.describe('Complete Visual QA Audit Across All 23 Routes', () => {
  test('Audits all 23 routes in Desktop Dark, Desktop Light, and Mobile Dark + captures screenshots', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const results: RouteMetric[] = [];

    for (const route of ALL_23_ROUTES) {
      const slugBase = route === '/' ? 'landing' : route.replace(/^\//, '').replace(/[\/\[\]]+/g, '_');
      const dDark = await auditRoute(page, route, 1440, 900, 'dark', `${slugBase}_desktop_dark`);
      results.push(dDark);
    }

    // Also inspect key analyst routes in Desktop Light & Mobile Dark
    const lightAndMobileRoutes = [
      '/app',
      '/triage',
      '/transactions',
      '/core-banking',
      '/customers',
      '/graph',
      '/simulation',
      '/time-machine',
      '/stress-lab',
      '/governance',
      '/sar',
      '/cases/CASE-2026-0881',
    ];

    for (const route of lightAndMobileRoutes) {
      const slugBase = route.replace(/^\//, '').replace(/[\/\[\]]+/g, '_');
      results.push(await auditRoute(page, route, 1440, 900, 'light', `${slugBase}_desktop_light`));
      results.push(await auditRoute(page, route, 390, 844, 'dark', `${slugBase}_mobile_dark`));
    }

    fs.mkdirSync(AUDIT_SCREEN_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(AUDIT_SCREEN_DIR, 'qa-metrics.json'),
      JSON.stringify(results, null, 2)
    );

    const issues = results.filter(
      (r) =>
        r.overflowPx > 1 ||
        r.brokenImages > 0 ||
        r.tinyTextCount > 0 ||
        r.axeViolations.length > 0 ||
        r.consoleErrors.length > 0
    );

    console.log(`QA Audited ${results.length} views; flagged views: ${issues.length}`);
    for (const issue of issues) {
      console.log('FLAGGED:', JSON.stringify(issue));
    }

    expect(issues).toEqual([]);
  });

  test('Tests interactive controls across all upgraded modules cleanly', async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1440, height: 900 });

    // Transactions explorer: click first row or filter
    await page.goto('/transactions');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Transaction Explorer/i);
    await page.locator('tbody tr').first().click();

    // Core banking: inspect ledger journals tab & trigger reconcile
    await page.goto('/core-banking');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Core Banking/i);
    await page.getByRole('button', { name: /Reconcile All Journals/i }).click();

    // Customers: filter High EDD and open Accounts tab
    await page.goto('/customers');
    await page.getByRole('radio', { name: 'High EDD' }).click();
    await page.getByRole('tab', { name: /Accounts/i }).click();

    // Shell modals: Notification Center, Shortcuts, Role Switcher, Command Palette
    await page.goto('/app');
    await page.getByRole('button', { name: /Notifications/i }).first().click();
    await expect(page.getByRole('dialog', { name: /Operational Notification Center/i })).toBeVisible();
    await page.getByRole('button', { name: /Close notifications/i }).click();

    await page.getByRole('button', { name: /Switch Role/i }).first().click();
    await expect(page.getByRole('dialog', { name: /Officer Persona/i })).toBeVisible();
    await page.getByRole('button', { name: /Close persona switcher/i }).click();

    await page.keyboard.press('?');
    await expect(page.getByText(/Keyboard Navigation & Analyst Hotkeys/i)).toBeVisible();
    await page.keyboard.press('Escape');
  });
});
