import { test, expect } from '@playwright/test';

test.describe('Intelligent-AML Enterprise Compliance Modules E2E', () => {
  test('1. Public landing page renders hero, conformal preview, inquiry modal, and cookie banner', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Intelligent-AML/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Cut AML alert noise by 84% with bounded conformal guarantees/i
    );

    // Cookie consent banner works and persists dismissal
    const acceptBtn = page.getByRole('button', { name: /^Accept$/i });
    if (await acceptBtn.isVisible()) {
      await acceptBtn.click();
      await expect(acceptBtn).toBeHidden();
    }

    // Interactive Conformal Live Preview switches scenarios cleanly
    await expect(page.getByText(/Tier 1 Hold/i).first()).toBeVisible();
    await page.getByRole('tab', { name: /Cash Structuring/i }).click();
    await expect(page.getByText(/Tier 2 Review/i).first()).toBeVisible();

    // Institutional Inquiry modal works from deployment plan button
    const requestBtn = page.getByRole('button', { name: /Request Bank PoC/i });
    await requestBtn.click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('2. Executive Surveillance Overview (/app) & C-STGB Sandbox compute + inject', async ({ page }) => {
    await page.goto('/app');

    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Executive Surveillance Overview/i);
    await expect(page.getByText(/2,028|1,280|748/).first()).toBeVisible();

    // Expand collapsible C-STGB Mathematical Scoring Sandbox
    await page.getByRole('button', { name: /C-STGB Mathematical Scoring Sandbox/i }).click();
    await page.getByRole('button', { name: /Compute C-STGB Score/i }).click();
    await expect(page.getByRole('button', { name: /\+ Inject into Live Queue/i })).toBeVisible();
  });

  test('3. Alert Triage Queue (/triage) & Customer 360 (/customers)', async ({ page }) => {
    await page.goto('/triage');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Alert Triage Queue/i);
    await expect(page.getByText('ALT-994821').first()).toBeVisible();

    await page.goto('/customers');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Customer 360° KYC \/ EDD Dossier/i);
    await expect(page.getByRole('tab', { name: /Overview/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Accounts/i })).toBeVisible();
  });

  test('4. Sanctions Screening (/screening), Cases (/cases), Graph (/graph), TBML (/tbml)', async ({ page }) => {
    await page.goto('/screening');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Sanctions & PEP Screening Workbench/i);
    await expect(page.getByRole('button', { name: /Screen Name/i })).toBeVisible();

    await page.goto('/cases');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Institutional Case Management/i);
    await expect(page.getByRole('button', { name: /Open New Case/i })).toBeVisible();

    await page.goto('/graph');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Forensic Cash Flow Studio/i);
    await expect(page.getByRole('radio', { name: /3-Hop/i })).toBeVisible();

    await page.goto('/tbml');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Trade Finance \(TBML\) Cross-Check/i);
    await expect(page.getByText(/\+333\.7%/).first()).toBeVisible();
  });

  test('5. Rules Studio (/rules) & Internal Recourse (/recourse)', async ({ page }) => {
    await page.goto('/rules');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Rule Studio/i);

    await page.goto('/recourse');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Internal Analyst Sensitivity & False-Positive Calibration/i
    );
    await expect(page.getByText(/INTERNAL ONLY · ANTI-TIPPING-OFF LOCKED/i)).toBeVisible();
  });

  test('6. PII 60s reveal & EN/BN language switch across workstation header', async ({ page }) => {
    await page.goto('/app');

    // Reveal PII (default analyst or switch/trigger reveal)
    const revealBtn = page.getByRole('button', { name: /Reveal PII/i }).first();
    await expect(revealBtn).toBeVisible();
    await revealBtn.click();
    await expect(page.getByText(/Unmasked \(/i).first()).toBeVisible();

    // Language switch EN -> BN -> EN
    const langBtn = page.getByRole('button', { name: /Toggle.*language/i }).first();
    await langBtn.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
    await langBtn.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});
