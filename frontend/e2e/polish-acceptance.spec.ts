import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ALL_CONSOLE_ROUTES = [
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
  '/styleguide',
];

const KEY_POLISH_ROUTES = [
  '/',
  '/app',
  '/triage',
  '/transactions',
  '/core-banking',
  '/simulation',
  '/time-machine',
  '/stress-lab',
  '/governance',
];

test.describe('Phase 7 Polish Rules, SEO & Acceptance Gate', () => {
  test('SEO & Social Cards: title === og:title === twitter:title, og:image, canonical, no 84% claim, and robots/sitemap 200', async ({
    page,
    request,
  }) => {
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);

    for (const route of ALL_CONSOLE_ROUTES.concat(['/'])) {
      await page.goto(route);
      const htmlText = await page.content();
      expect(htmlText).not.toContain('Cut false AML alerts by 84%');

      const meta = await page.evaluate(() => {
        const title = document.title;
        const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
        const twTitle = document.querySelector('meta[name="twitter:title"]')?.getAttribute('content');
        const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content');
        const twImage = document.querySelector('meta[name="twitter:image"]')?.getAttribute('content');
        const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
        const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content');
        return { title, ogTitle, twTitle, ogImage, twImage, canonical, robots };
      });

      expect(meta.title.length, `Missing title on ${route}`).toBeGreaterThan(5);
      expect(meta.ogTitle, `og:title mismatch on ${route}`).toBe(meta.title);
      expect(meta.twTitle, `twitter:title mismatch on ${route}`).toBe(meta.title);
      expect(meta.ogImage, `Missing og:image on ${route}`).toBeTruthy();
      expect(meta.twImage, `Missing twitter:image on ${route}`).toBeTruthy();
      expect(meta.canonical, `Missing canonical on ${route}`).toBeTruthy();
      if (route !== '/') {
        expect(meta.robots ?? '', `Console route ${route} must send noindex`).toContain('noindex');
      }
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    }
  });

  test('Responsive Overflow & Button Single-Line Integrity across 320, 360, 390, and 768 px', async ({
    page,
  }) => {
    for (const width of [320, 360, 390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      for (const route of KEY_POLISH_ROUTES) {
        await page.goto(route);
        await page.waitForTimeout(120);
        const overflow = await page.evaluate(() => ({
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth,
        }));
        expect(
          overflow.scrollW,
          `Horizontal overflow on ${route} at ${width}px (${overflow.scrollW} > ${overflow.clientW})`
        ).toBeLessThanOrEqual(overflow.clientW);
      }
    }
  });

  test('Buttons do not wrap at 390px on core interactive routes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['/app', '/triage', '/core-banking', '/simulation']) {
      await page.goto(route);
      await page.waitForTimeout(120);
      const wrappedButtons = await page.evaluate(() => {
        const bad: string[] = [];
        document.querySelectorAll('button:not([data-card-row]), a button').forEach((btn) => {
          const style = window.getComputedStyle(btn);
          const rect = btn.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;
          const lineH = parseFloat(style.lineHeight) || 16;
          if (rect.height > lineH * 2.5 && (btn.textContent?.trim().length || 0) > 2) {
            bad.push(`${btn.textContent?.trim()} (h=${rect.height.toFixed(0)})`);
          }
        });
        return bad;
      });
      expect(wrappedButtons, `Wrapped buttons on ${route}`).toEqual([]);
    }
  });

  test('Bangladesh Bank domestic rail FX rejection & count equality across Overview, Sidebar, Alert Queue, and Simulation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/app');
    const viewAllText = await page.getByText(/View All \(\d+\)/).textContent();
    const count = viewAllText?.match(/\d+/)?.[0];
    expect(Number(count)).toBeGreaterThan(0);

    await page.goto('/triage');
    await expect(page.getByText(new RegExp(`${count} Active`))).toBeVisible();

    await page.goto('/simulation');
    await expect(page.getByText(new RegExp(`Alert Queue \\(${count}\\)`))).toBeVisible();

    await page.goto('/core-banking');
    await page.getByLabel('Currency').selectOption('USD');
    await page.getByLabel('Payment rail').selectOption('MFS_BKASH');
    await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)').first()).toContainText(/BDT/);
  });

  test('Axe Accessibility Gate reports zero critical or serious issues on core routes', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const route of ['/', '/app', '/triage', '/core-banking', '/governance']) {
      await page.goto(route);
      await page.waitForTimeout(150);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious'
      );
      expect(severe, `Axe critical/serious violations on ${route}`).toEqual([]);
    }
  });

  test('Visual verification screenshots captured across 1440px, 768px, and 390px viewports', async ({
    page,
  }) => {
    const outDir =
      'C:\\Users\\Nazmul Hasan Nihal\\.gemini\\antigravity\\brain\\f9d453bb-c716-4977-bb70-488d407a1045\\qa_polish';
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/app');
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${outDir}\\app_1440_dark.png`, fullPage: false });

    await page.goto('/core-banking');
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${outDir}\\core_banking_1440_dark.png`, fullPage: false });

    await page.goto('/governance?tab=research');
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${outDir}\\research_lab_1440_dark.png`, fullPage: false });

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/simulation');
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${outDir}\\simulation_768_dark.png`, fullPage: false });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/triage');
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${outDir}\\triage_390_dark.png`, fullPage: false });
  });
});
