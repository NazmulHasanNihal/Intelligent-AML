import { test, expect } from '@playwright/test';

test.describe('Intelligent-AML Enterprise Compliance Modules E2E', () => {
  test('1. Public landing page renders hero, conformal preview, inquiry modal, and cookie banner', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Intelligent-AML/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Cut false AML alerts by 84% without missing real financial crime/i
    );

    // Cookie consent banner works and persists dismissal
    const acceptBtn = page.getByRole('button', { name: /^Accept$/i });
    if (await acceptBtn.isVisible()) {
      await acceptBtn.click();
      await expect(acceptBtn).toBeHidden();
    }

    // Interactive Preview switches scenarios cleanly
    await expect(page.getByText(/Urgent Hold/i).first()).toBeVisible();
    await page.getByRole('tab', { name: /Split Cash Deposits/i }).click();
    await expect(page.getByText(/Officer Review/i).first()).toBeVisible();

    // Institutional Inquiry modal works from deployment plan button
    const requestBtn = page.getByRole('button', { name: /Request Bank Demo/i });
    await requestBtn.click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('2. Overview (/app) & Quick Transaction Test + inject', async ({ page }) => {
    await page.goto('/app');

    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Overview/i);
    await expect(page.getByText(/2,028|1,280|748/).first()).toBeVisible();

    // Expand collapsible Quick Transaction Test
    await page.getByRole('button', { name: /Quick Transaction Test/i }).click();
    await page.getByRole('button', { name: /Test Risk Score/i }).click();
    await expect(page.getByRole('button', { name: /\+ Add to Alert Queue/i })).toBeVisible();
  });

  test('3. Alert Queue (/triage) & Customer Profiles (/customers)', async ({ page }) => {
    await page.goto('/triage');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Alert Queue/i);
    await expect(page.getByText('ALT-994821').first()).toBeVisible();

    await page.goto('/customers');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Customer Profiles/i);
    await expect(page.getByRole('tab', { name: /Overview/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Accounts/i })).toBeVisible();
  });

  test('4. Sanctions Screening (/screening), Cases (/cases), Money Flow (/graph), Trade Finance (/tbml)', async ({ page }) => {
    await page.goto('/screening');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Sanctions & Watchlist Screening/i);
    await expect(page.getByRole('button', { name: /Screen Name/i })).toBeVisible();

    await page.goto('/cases');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Case Management/i);
    await expect(page.getByRole('button', { name: /Open New Case/i })).toBeVisible();

    await page.goto('/graph');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Money Flow Map/i);
    await expect(page.getByRole('radio', { name: /3-Hop/i })).toBeVisible();

    await page.goto('/tbml');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Trade Finance Check/i);
    await expect(page.getByText(/\+333\.7%/).first()).toBeVisible();
  });

  test('5. Rules & Trusted List (/rules) & Internal Sensitivity (/recourse)', async ({ page }) => {
    await page.goto('/rules');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Rules & Trusted List/i);

    await page.goto('/recourse');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Internal Sensitivity Controls/i
    );
    await expect(page.getByText(/INTERNAL ONLY · CONFIDENTIAL/i)).toBeVisible();
  });

  test('6. ID 60s show/hide & EN/BN language switch across workstation header', async ({ page }) => {
    await page.goto('/app');

    // Show full account IDs
    const revealBtn = page.getByRole('button', { name: /Show IDs/i }).first();
    await expect(revealBtn).toBeVisible();
    await revealBtn.click();
    await expect(page.getByRole('button', { name: /Visible \(/i }).first()).toBeVisible();

    // Language switch EN -> BN -> EN
    const langBtn = page.getByRole('button', { name: /Toggle.*language/i }).first();
    await langBtn.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
    await langBtn.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});
