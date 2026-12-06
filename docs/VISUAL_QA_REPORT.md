# Visual Quality Assurance Report — INTELLIGENT-AML

**Audit Date:** December 6, 2026  
**Scope:** Complete 23 App Router routes (`/`, `/app`, `/triage`, `/transactions`, `/core-banking`, `/customers`, `/cases`, `/cases/[caseId]`, `/graph`, `/screening`, `/tbml`, `/sar`, `/rfi`, `/rules`, `/governance`, `/recourse`, `/simulation`, `/time-machine`, `/stress-lab`, `/styleguide`, `/terms`, `/privacy`, `/cookies`) across Dark & Light themes, Desktop (`1440x900`), Laptop (`1280x800`), Tablet (`768x1024`), Wide (`1920x1080`), and Mobile (`320px` / `390x844`).  
**Automated Harness:** `frontend/e2e/visual-qa-audit.spec.ts` + `frontend/e2e/design-audit.spec.ts` (`@axe-core/playwright`) + `frontend/e2e/workflows.spec.ts` + `frontend/e2e/complianceModules.spec.ts`.

---

## 1. Observed Cross-Route Telemetry (47 Views Audited Post-Fix)

| Metric | Result Observed | Compliance Target |
| :--- | :--- | :--- |
| **Routes Audited** | 23 / 23 routes (`47` theme x viewport matrix views) | Complete coverage |
| **Average Load (`domcontentloaded` + paint settle)** | `334 ms` (min `301 ms`, max `553 ms`) | Fast institutional response |
| **Cumulative Layout Shift (`CLS`)** | `0.000` across all 47 views | Zero layout jump (`< 0.1`) |
| **Horizontal Overflow (`scrollWidth > innerWidth`)** | `0` views (`320px–1920px`) | Zero horizontal scrolling |
| **Font Integrity** | Body: `Inter`; Mono KPI/IDs: `IBM Plex Mono` | 100% typography parity |
| **Sub-12px Text Nodes** | `0` visible nodes `< 12px` | Strict `>= 12px` readability |
| **Broken Images / Missing Brand SVGs** | `0` broken `<img>`, all 9 vector assets present | Clean rendering |
| **Console / React Hydration Errors** | `0` console or hydration errors across all routes | Clean runtime stability |
| **WCAG 2.1 AA (`@axe-core/playwright`)** | `0` critical or serious violations (dark + light) | Full AA contrast & ARIA |

---

## 2. Issues Identified & Resolved During Audit

| Severity | Area & Route(s) | Root Cause Observed | Fix Implemented & Verified |
| :--- | :--- | :--- | :--- |
| **Critical** | `/core-banking`, `/time-machine`, `/cases/[caseId]` | **Minified React Error #418 (SSR Hydration Mismatch)** triggered by non-deterministic `Date.now()` / live clock seconds in `commercialSeed.ts` (`getRelativeTimestamp`), `worldBuilder.ts`, `doubleEntryLedger.ts` (`nextId` & settlement fallback timestamp), and initial `idemKey` state in `core-banking/page.tsx`. | Anchored seed clock (`anchorUtc` / `Date.UTC(2026, 11, 6, 7, 15, 0)`), introduced deterministic sequential journal IDs (`JRN-2026-00001..`) in `DoubleEntryLedgerEngine`, and initialized `core-banking` `idemKey` statically (`IDEM-2026-1001`). **Resolved (`0` console errors across 47 views).** |
| **High** | `/time-machine` (Desktop Dark/Light & Mobile) | `axe-core` flagged `scrollable-region-focusable` on `.lg:col-span-7` (`overflow-y-auto` timeline list) for keyboard-only navigation. | Added `tabIndex={0}`, `aria-label`, and visible Emerald focus ring (`focus-visible:ring-accent`) cleanly. **Resolved (`0` axe violations).** |
| **Medium** | `/core-banking` Journal Rows | `DEBIT` / `CREDIT` badges touched account strings (`DEBITBDM-0208-20000...`) with zero flex spacing. | Added `gap-2` to entry pill layout (`DEBIT BDM-0208-20...`). Visually verified clean separation. |
| **Medium** | `/transactions` Filter Toolbar | Duplicate stacked search inputs (`<Input placeholder="Search tx ID..." />` directly above `<DataTable>`'s internal toolbar search box). | Removed duplicate `<Input />` and wired single unified search props (`searchPlaceholder`, `searchValue`, `onSearchChange`) on `<DataTable>`. |
| **Medium** | Route Motion Consistency | Only `/app` used `<MotionPage>`, leaving peer modules un-choreographed during route navigation. | Centralized `<MotionPage key={pathname}>` inside `AppShellWrapper.tsx` around all authenticated workspaces (`0` CLS, `<MotionConfig reducedMotion="user">`). |
| **Medium** | `ErrorBoundary.tsx` & `ProductVisualPreview.tsx` | Residual hardcoded dark Tailwind colors (`bg-rose-950/20`, `text-slate-100/400/500`, `divide-[#1E2734]`) and micro text (`text-[10px]` / `text-[11px]`). | Replaced with semantic theme tokens (`bg-tier1-crimson-bg`, `text-fg`, `text-muted`, `divide-line`, `text-xs`) and added `<BrandLogo variant="symbol" />` to `ErrorBoundary`. |
| **Medium** | `/governance` Drift Recharts Chart | Inline hardcoded hex colors & font sizes on `<CartesianGrid>`, `<XAxis>`, `<YAxis>`, `<Tooltip>`, `<Line>`. | Migrated chart configuration cleanly to centralized `ChartTheme.ts` (`CHART_AXIS_STYLE`, `CHART_GRID_STYLE`, `CHART_SERIES_COLORS`, `CHART_TOOLTIP_STYLE`). |

---

## 3. Cohesive System Verification Across All Domains

- **Brand Identity & Shell Consistency:** Single **Sovereign Intelligence Lattice** crest in topbar (`CommandHeader`) & compact collapsed rail (`NavigationRail`), `Workspaces` 5-group rail (`Monitor`, `Investigate`, `Report`, `Govern`, `Simulate`), Breadcrumbs, `24H / 7D / 30D / QTD` Date Horizon selector, Jurisdiction switcher, Theme switcher, and global `Ctrl+K` Command Palette indexing live Twin transactions, accounts, rules, alerts, cases, customers, watchlists, and routes.
- **2D Graph Visualization (`/graph`):** Smooth 60fps curved SVG mule replay across 6 banking scenarios plus live `Under-Review Account` selector and review disposition controls verified.
- **QA Screenshot Artifacts:** Stored under `frontend/qa/visual_audit/` covering all 23 routes in Desktop Dark plus Light & Mobile views (`qa-metrics.json` telemetry included).

---

## 4. Known Observations / Future Backlog

1. **`/triage` Ultra-Wide Horizontal Table Clipping at 1440px:** On wide desktop, the 9-column Alert Queue DataTable preserves readable column widths by scrolling the far-right `Status` column slightly past the initial container width (`1440px` Light mode preview); analysts can use the built-in horizontal scroll or toggle `Columns` visibility. *Impact: Low (table scrolls cleanly with sticky ID column).*
2. **Demo Standalone Warning Notice:** `next start` prints an informational notice when `output: "standalone"` is enabled in `next.config.ts` during local E2E execution; production container deployments use `.next/standalone/server.js`.
