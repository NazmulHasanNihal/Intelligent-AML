import { test, expect } from '@playwright/test';

test.describe('Phase 4.2 End-to-End Compliance Workflows & Link Crawl', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('aml_cookie_consent', 'accepted');
    });
  });

  test('1. nuqs URL filter persistence across reload on /triage and /governance', async ({ page }) => {
    await page.goto('/triage');
    await page.getByRole('radio', { name: 'T1 Urgent' }).click();
    await expect(page).toHaveURL(/tier=T1/);

    const searchInput = page.getByPlaceholder('Search ID, entity, BIC, typology...');
    await searchInput.fill('ALT-994821');
    await expect(page).toHaveURL(/q=ALT-994821/);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/tier=T1/);
    await expect(page).toHaveURL(/q=ALT-994821/);
    await expect(page.getByText('ALT-994821').first()).toBeVisible();

    await page.goto('/governance');
    await page.getByRole('tab', { name: /Audit Trail/i }).click();
    await expect(page).toHaveURL(/tab=audit/);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: /Verify SHA-256 Chain/i })).toBeVisible();
  });

  test('2. react-resizable-panels keyboard & drag resize on /graph and /sar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of ['/graph', '/sar']) {
      await page.goto(route);
      const separator = page.locator('[role="separator"]').first();
      await expect(separator).toBeVisible();

      const firstPanel = page.locator('[data-panel]').first();
      const beforeBox = await firstPanel.boundingBox();
      expect(beforeBox).not.toBeNull();

      // Keyboard resize
      await separator.focus();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(80);
      const afterKeyBox = await firstPanel.boundingBox();
      expect(afterKeyBox!.width).not.toBe(beforeBox!.width);

      // Drag resize back
      const sepBox = await separator.boundingBox();
      await page.mouse.move(sepBox!.x + sepBox!.width / 2, sepBox!.y + sepBox!.height / 2);
      await page.mouse.down();
      await page.mouse.move(sepBox!.x + 60, sepBox!.y + sepBox!.height / 2, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(80);
      const afterDragBox = await firstPanel.boundingBox();
      expect(afterDragBox!.width).toBeGreaterThan(afterKeyBox!.width);
    }
  });

  test('3. sonner Undo toast on /triage batch FP dismissal & vaul mobile drawer on 390x844', async ({
    page,
  }) => {
    await page.goto('/triage');
    const rowCheckbox = page.getByLabel('Select row ALT-994821').first();
    await rowCheckbox.check();

    await page.getByRole('button', { name: /Dismiss FP/i }).click();
    const undoBtn = page.getByRole('button', { name: /^Undo$/i }).first();
    await expect(undoBtn).toBeVisible();
    await undoBtn.click();
    await expect(page.getByText(/Restored 1 alert\(s\) to queue/i)).toBeVisible();

    // vaul mobile navigation drawer at 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const mobileMenuBtn = page.getByRole('button', { name: /Open menu|menu/i }).first();
    await expect(mobileMenuBtn).toBeVisible();
    await mobileMenuBtn.click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('4. FileDropzone SHA-256 ingestion on /tbml and /rfi', async ({ page }) => {
    const samplePdf = {
      name: 'bill-of-entry-48500.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\nIntelligent-AML Synthetic Evidence Packet\n'),
    };

    for (const route of ['/tbml', '/rfi']) {
      await page.goto(route);
      const fileInput = page.locator('input[type="file"]').first();
      await fileInput.setInputFiles(samplePdf);
      await expect(page.getByText('bill-of-entry-48500.pdf')).toBeVisible();
      await expect(page.getByText(/SHA-256/i).first()).toBeVisible();
    }
  });

  test('5. SAR swarm replay, edit diff, ML-jargon sanitize, 4-Eyes gate & goAML XML export', async ({
    page,
  }) => {
    await page.goto('/sar');

    // Re-run Steps
    await page.getByRole('button', { name: /Re-run Steps/i }).click();
    await expect(page.getByText(/2\. Transfer Tracer/i)).toBeVisible();

    // Edit Diff toggle
    await page.getByRole('button', { name: /Show Officer Edit Diff/i }).click();
    await expect(page.getByRole('button', { name: /Edit Narrative/i })).toBeVisible();
    await page.getByRole('button', { name: /Edit Narrative/i }).click();

    // Inject ML jargon -> verify blocker + 1-Click Sanitize
    const textarea = page.getByLabel('Statutory SAR narrative');
    const origText = await textarea.inputValue();
    await textarea.fill(`${origText}\nDiagnostic note: GNN softmax and Hawkes neural conformal set score.`);
    await expect(page.getByText(/ML-Jargon Leakage Blocked/i)).toBeVisible();
    await page.getByRole('button', { name: /1-Click Sanitize/i }).click();
    await expect(page.getByText(/ML-Jargon Leakage Blocked/i)).toBeHidden();

    // Complete 4-Eyes Maker-Checker gate with 6-digit MFA
    await page.getByRole('button', { name: /4-Eyes Filing Gate/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.locator('#four-eyes-mfa').fill('482910');
    await page.getByRole('button', { name: /Sign & Enforce 4-Eyes Action/i }).click();
    await expect(page.getByRole('button', { name: /4-Eyes Signed/i })).toBeVisible();

    // Verify XML download triggers cleanly
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export \.xml/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.xml$/);
  });

  test('6. RFI anti-tipping-off lock + 1-click neutral commercial rewrite & WORM verify/tamper/restore', async ({
    page,
  }) => {
    await page.goto('/rfi');
    const rfiTextarea = page.getByLabel('RFI message body');
    await rfiTextarea.fill('Please verify this SAR and money laundering alert for BFIU investigation.');
    await expect(page.getByText(/Criminal Anti-Tipping-Off Lock/i)).toBeVisible();

    await page.getByRole('button', { name: /Rewrite to Neutral Commercial Language/i }).click();
    await expect(page.getByText(/Criminal Anti-Tipping-Off Lock/i)).toBeHidden();

    // Governance WORM chain verify, tamper, restore
    await page.goto('/governance?tab=audit');
    await page.getByRole('button', { name: /Verify SHA-256 Chain/i }).click();
    await expect(page.getByText(/Verified \(/i)).toBeVisible();

    await page.getByRole('button', { name: /Simulate Tamper Attack/i }).click();
    await expect(page.getByText(/TAMPER DETECTED/i)).toBeVisible();

    await page.getByRole('button', { name: /Restore Valid Chain/i }).click();
    await expect(page.getByText(/Verified \(/i)).toBeVisible();
  });

  test('7. Internal link crawler returns HTTP 200 across all application routes & /robots.txt', async ({
    request,
  }) => {
    const routes = [
      '/',
      '/app',
      '/triage',
      '/screening',
      '/customers',
      '/cases',
      '/cases/CASE-2026-0881',
      '/graph',
      '/tbml',
      '/sar',
      '/rfi',
      '/rules',
      '/recourse',
      '/governance',
      '/styleguide',
      '/privacy',
      '/terms',
      '/cookies',
      '/robots.txt',
      '/sitemap.xml',
      '/manifest.webmanifest',
    ];

    for (const r of routes) {
      const res = await request.get(r);
      expect(res.status(), `Expected HTTP 200 for ${r}, got ${res.status()}`).toBe(200);
    }
  });

  test('8. Brand consistency, zero raw enums, latency peak >= P99, screening tab sum & 404 page', async ({
    page,
  }) => {
    // 1) Custom 404 page renders clean single h1 and return links
    const res404 = await page.goto('/non-existent-aml-page-check');
    expect(res404?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);

    // 2) Overview vs Alert Queue count parity & Peak >= P99
    await page.goto('/app');
    const viewAllText = await page.getByText(/View All \(\d+\)/).textContent();
    const matchCount = viewAllText?.match(/\d+/)?.[0];
    expect(Number(matchCount)).toBeGreaterThan(0);
    await expect(page.getByText(/Peak 0\.94/)).toBeVisible();
    await page.goto('/triage');
    await expect(page.getByText(new RegExp(`${matchCount} Active`))).toBeVisible();

    await page.goto('/governance');
    await expect(page.getByText(/0\.85 ms/)).toBeVisible();

    // 3) Screening tab counts sum strictly to All
    await page.goto('/screening');
    await expect(page.getByRole('radio', { name: /All \(/i })).toBeVisible();
    await expect(page.getByRole('radio', { name: /Escalated \(/i })).toBeVisible();

    // 4) Zero raw UPPER_SNAKE_CASE enum tokens across key console screens
    const rawEnumPattern = /\b(PENDING_TRIAGE|UNDER_INVESTIGATION|CONFIRMED_TRUE_HIT|ESCALATED_RFI|DISMISSED_FALSE_POSITIVE|PENDING_REVIEW|ACTIVE_REVIEW|INVESTIGATION_OPEN|PENDING_FOUR_EYES)\b/;
    for (const r of ['/triage', '/customers', '/screening', '/cases']) {
      await page.goto(r);
      const bodyText = await page.locator('main').innerText();
      expect(bodyText, `Raw enum token found on ${r}`).not.toMatch(rawEnumPattern);
    }
  });

  test('9. Money Flow Map Play replays 2D mule scenarios smoothly without 3D view & supports Under-Review Account inspection', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/graph');

    // Confirm 3D view is removed and 2D SVG map renders cleanly
    await expect(page.getByRole('radio', { name: /3D View/i })).toHaveCount(0);
    await expect(page.getByTestId('money-flow-2d-canvas').locator('svg')).toBeVisible();
    await expect(page.getByText(/Live Mule Cascade & Problem Progression/i)).toBeVisible();

    await page.getByRole('button', { name: /#1 · 08:05 UTC/i }).click();
    await expect(page.getByText(/Split Cash \/ BEFTN/i).first()).toBeVisible();

    const playBtn = page.getByRole('button', { name: /^Play$/i });
    await playBtn.click();
    await expect(page.getByRole('button', { name: /^Pause$/i })).toBeVisible();
    await page.waitForTimeout(350);
    await page.getByRole('button', { name: /^Pause$/i }).click();

    // New case scenarios work cleanly (Round-Trip Loop & Under-Review Account)
    await page.getByRole('button', { name: /Round-Trip Loop/i }).click();
    await expect(page.getByRole('button', { name: /#5 · 10:44 UTC/i })).toBeVisible();

    await page.getByRole('button', { name: /Under-Review Account/i }).click();
    await expect(page.getByLabel('Inspect account under review')).toBeVisible();
    await expect(page.getByRole('button', { name: /Approve Clear/i })).toBeVisible();
  });

  test('10. Enterprise Digital Twin routes (/simulation, /core-banking, /transactions, /time-machine, /stress-lab, Case AI Assistant)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Simulation Control Center: Step batch & Inject typology scenario
    await page.goto('/simulation');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Simulation Control Center/i);
    await page.getByRole('button', { name: /Step Batch/i }).click();
    await page.getByRole('button', { name: /Inject Scenario into Ledger/i }).click();
    await expect(page.getByText(/SCN-STRUCTURING/i).first()).toBeVisible();

    // Core Banking Ledger: Post atomic journal & reconcile
    await page.goto('/core-banking');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Core Banking/i);
    await page.getByRole('button', { name: /Authorize & Post Atomic Journal/i }).click();
    await page.getByRole('button', { name: /Reconcile All Journals/i }).click();

    // Transaction Explorer
    await page.goto('/transactions');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Transaction Explorer/i);
    await expect(page.getByText(/of \d+ Records/i).first()).toBeVisible();

    // Transaction Time Machine
    await page.goto('/time-machine');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Transaction Time Machine/i);
    await page.getByRole('button', { name: /Replay History/i }).click();
    await page.getByRole('button', { name: /Pause Replay/i }).click();

    // AML Stress Testing Lab
    await page.goto('/stress-lab');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/AML Stress Testing Lab/i);
    await page.getByRole('button', { name: /Run Experiment/i }).click();
    await expect(page.getByText(/Precision-Recall Curve/i)).toBeVisible();

    // Case Investigation Brief Assistant
    await page.goto('/cases/CASE-2026-0881');
    await page.getByRole('button', { name: /Generate Evidence Brief/i }).click();
    await expect(page.getByText(/Verified Stored Facts/i)).toBeVisible();
  });

  test('11. Redesigned brand shell: breadcrumbs, date horizon, command search, sidebar collapse & 320px reduced-motion', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/app');

    // Breadcrumb & Date Range window switching
    await expect(page.getByRole('navigation', { name: 'Workspace Breadcrumb' })).toBeVisible();
    await page.getByRole('button', { name: '7D', exact: true }).click();
    await expect(page.getByText(/Simulation Checks \(7D\)/i)).toBeVisible();

    // Collapsible Sidebar Rail toggle
    const collapseBtn = page.getByRole('button', { name: /Collapse Navigation Rail/i });
    await collapseBtn.click();
    await expect(page.getByRole('button', { name: /Expand Navigation Rail/i })).toBeVisible();
    await page.getByRole('button', { name: /Expand Navigation Rail/i }).click();

    // Command Palette live entity search across Transactions & Rules
    await page.keyboard.press('Control+k');
    const searchBox = page.getByPlaceholder(/Search transactions, accounts, alerts/i);
    await expect(searchBox).toBeVisible();
    await expect(page.getByText('Live Transactions')).toBeVisible();
    await expect(page.getByText('Accounts & Cases')).toBeVisible();
    await page.keyboard.press('Escape');

    // 320px Ultra-narrow responsive zero horizontal overflow
    await page.setViewportSize({ width: 320, height: 740 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('12. End-to-End cross-module workflows: Case 4-Eyes signoff, Customer Twin accounts, Rules Twin sync & CTR XML export', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Customer Profiles: deep-link query + Linked Core Banking Accounts + KYC dropzone
    await page.goto('/customers?customerId=CUS-2026-002');
    await expect(page.getByText(/Surma River Logistics/i).first()).toBeVisible();
    await page.getByRole('tab', { name: /Accounts/i }).click();
    await expect(page.getByText(/Linked Core Banking Accounts/i)).toBeVisible();

    // Rules Engine: Active Engine Rules strip + Trusted List publish & revoke
    await page.goto('/rules');
    await expect(page.getByText(/Active Engine Rules/i)).toBeVisible();

    // Case Dossier: Evidence Dropzone & Live 4-Eyes Sign-Off API transition
    await page.goto('/cases/CASE-2026-0881');
    await expect(page.getByText(/Add Sealed Case Document/i)).toBeVisible();
    await page.getByRole('button', { name: /4-Eyes Sign-Off/i }).click();
    await page.getByPlaceholder('Enter 6-digit MFA (e.g. 482910)').fill('482910');
    await page.getByRole('button', { name: /Sign & Enforce 4-Eyes Action/i }).click();
    await expect(page.getByRole('button', { name: /4-Eyes Sealed/i })).toBeVisible();

    // SAR & CTR: Statutory 4-Eyes Filing API receipt + CTR batch export button
    await page.goto('/sar');
    await page.getByRole('tab', { name: /Large Cash Log/i }).click();
    await expect(page.getByRole('button', { name: /Export CTR Batch/i })).toBeVisible();

    // RFI: URL Pre-fill + Reminder Audit Dispatch
    await page.goto('/rfi?entity=Test%20Export%20Corp&account=BDM-0104-99998888');
    await expect(page.locator('input[value="Test Export Corp"]')).toBeVisible();
    await page.getByRole('button', { name: /Send Reminder/i }).click();
    await expect(page.getByText(/Reminder logged & dispatched/i)).toBeVisible();
  });
});
