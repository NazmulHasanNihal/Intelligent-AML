# Intelligent-AML Engineering Changelog

## [End-to-End Presentation Readiness — 2026-12-06] Full Cross-Module Wiring
- **Complete Cross-Screen Wiring**:
  - Updated landing page claim (`app/page.tsx`) to `2D Live Forensics` matching the live curved 2D flow engine.
  - Wired `/cases/[caseId]` evidence reorder (`reorderCaseEvidence`), SHA-256 `FileDropzone` attachment (`attachCaseEvidence`), and live `POST /api/v1/cases/[caseId]/signoff` sealing (`signOffCase`).
  - Pre-filled `/rfi` from `/triage` / `/customers` URL parameters, connected `"Send Reminder"` to the immutable SHA-256 audit log, and synced uploaded customer proof into the linked case dossier.
  - Wired `/sar` **4-Eyes Filing Gate** to `POST /api/v1/sar` (rendering statutory filing confirmation receipt) and added downloadable goAML `.xml` batch export on `Large Cash Log (CTR)`.
  - Synchronized `/rules` thresholds directly into `useTwinStore().updateRuleDefinition(...)`, added `revokeWhitelistEntity`, linked `/customers` `Accounts` tab to live Core Banking Twin balances + `FileDropzone` KYC uploads + `?customerId=` deep links, and added Recharts typology recall charts to `/stress-lab`.

## [Visual QA Audit Complete — 2026-12-06] Cross-Route Verification & Polish
- **47-View Browser QA Crawl (`e2e/visual-qa-audit.spec.ts`, `docs/VISUAL_QA_REPORT.md`)**: Audited all 23 routes across Dark & Light modes (`320px–1920px`), achieving `0` console/React hydration errors, `0.000` CLS, `0` horizontal overflows, `334 ms` avg load time, and `0` WCAG AA `axe-core` violations.
- **Resolved Bugs & Consistency Fixes**:
  - Eliminated React #418 SSR hydration mismatches across `/core-banking`, `/time-machine`, and `/cases/[caseId]` via deterministic timestamps/sequential journal IDs.
  - Added keyboard accessibility (`tabIndex={0}` + focus ring) to `/time-machine` scrollable timeline region.
  - Fixed flush `DEBIT`/`CREDIT` entry label spacing on `/core-banking`, deduplicated stacked search bars on `/transactions`, centralized `<MotionPage key={pathname}>` transitions in `AppShellWrapper.tsx`, migrated `governance/page.tsx` charts to `ChartTheme.ts`, and eliminated legacy hardcoded colors/sub-12px text in `ErrorBoundary.tsx` and `ProductVisualPreview.tsx`.

## [UI/UX Brand & Motion Redesign — 2026-12-06] Sovereign Intelligence Lattice
- **Brand Identity System (`public/brand/*`, `src/components/brand/BrandLogo.tsx`)**:
  - Designed original geometric vector mark (**Sovereign Intelligence Lattice** — chamfered shield perimeter + 3-node transaction constellation) across 7 SVG assets (`logo-primary.svg`, `logo-symbol.svg`, `logo-dark.svg`, `logo-light.svg`, `logo-mono.svg`, `favicon.svg`, `app-icon.svg`) plus synced `app/icon.svg` and `public/icon.svg`.
  - Built reusable `<BrandLogo />` component (`primary`, `compact`, `symbol`, `sidebar`, `mobile`, `auth`, `loading`, `monochrome`, `light`, `dark`) with optional restrained vector entrance animation.
- **Design Tokens, Typography & Motion (`globals.css`, `tokens.css`, `layout.tsx`, `src/lib/motion.ts`, `motion-wrapper.tsx`, `ChartTheme.ts`)**:
  - Unified dark command palette (`#080D18` canvas, `#0B1220` sidebar, `#111B2B` primary panel, `#162236` secondary surface, `#1B2A40` elevated surface, `#25364D` border, WCAG AA semantic accents) and high-contrast institutional light mode (`#F4F7FB`, `#FFFFFF`, `#065F46`, `#075985`).
  - Migrated Google Fonts to `Inter`, `IBM_Plex_Mono`, and `Noto_Sans_Bengali`; centralized `MOTION_PRESETS` & `<MotionPage>`/`<MotionStagger>` primitives honoring `<MotionConfig reducedMotion="user">`.
- **Application Shell, Navigation & Command Search (`CommandHeader.tsx`, `NavigationRail.tsx`, `GlobalCommandPalette.tsx`, `RoleSwitchModal.tsx`, `loading.tsx`)**:
  - Added dynamic Breadcrumbs (`routeBreadcrumbs.ts`), global Date Range Selector (`24H`/`7D`/`30D`/`QTD`) synced with `aml-store`, collapsible 5-group workspace sidebar (`Monitor`, `Investigate`, `Report`, `Govern`, `Simulate`) + Roles footer trigger, branded `loading.tsx` boundary, and full live search indexing across Transactions, Accounts, Alerts, Cases, Customers, Watchlists, Rules & Routes (`Ctrl/Cmd + K`).

## [Phase 1–10 Complete — 2026-12-06] Enterprise Banking Digital Twin & AML Upgrade
- **Foundation & Security (`BUG-01..03`, `SEC-01..03`)**: Added server-side RBAC guard (`serverGuard.ts`), Zod bounds validation on alert overrides, 4-Eyes checker role authorization on `/api/v1/cases/[caseId]/signoff`, hardened file upload validation on `/api/v1/rfi/upload`, and additive PostgreSQL schema `deploy/docker/02-digital-twin-core-banking.sql`.
- **Banking Digital Twin Core (`src/lib/twin/*`, `src/store/twin-store.ts`)**:
  - Seeded deterministic PRNG (`prng.ts`, `worldBuilder.ts`) modeling fictional bank branches, customers, corporate owners, merchants, beneficiaries, and all 10 account types + GL accounts.
  - Built `DoubleEntryLedgerEngine` enforcing `SUM(debits) == SUM(credits)`, idempotency keys, pending holds vs. settled balances, FX conversions, rail fee splits, atomic reversals, and payment FSM transitions (excluding `MT700` trade docs from wire settlement).
  - Implemented all 25 reproducible AML typology scenario generators (`typologyEngine.ts`) and hybrid rule/statistical/graph/temporal evaluation + stress tester + evidence-grounded assistant (`detectionEngine.ts`).
- **New Enterprise Workbenches & Upgrades**:
  - `/simulation`: Banking Simulation Control Center (scale presets, stream speed/mix controls, 25-typology injector, dataset export).
  - `/core-banking`: Account balances across 10 product types, manual transfer & idempotency tester, double-entry journal viewer, reversals, reconciliation.
  - `/transactions`: Searchable, filterable, sortable Transaction Explorer with lifecycle & rule attribution drawer.
  - `/time-machine`: Deterministic chronological replay cursor & balance trajectory viewer.
  - `/stress-lab`: Reproducible dataset evaluation measuring Precision, Recall, F1, PR-AUC, ROC-AUC, and typology breakdown.
  - `/graph` & `/cases/[caseId]`: Added Stored Twin Ledger graph source + min amount filter + JSON export on Money Flow Map, plus Evidence-Grounded Investigation Brief Assistant on case detail pages.
- **Verification**: 22 Vitest files (`109/109` tests), `tsc --noEmit` (`0` errors), `next build` (`33/33` routes), and Playwright E2E (`22/22` passed).

## [Phase 0 — 2026-12-06] Repository Audit & Architectural Baseline
- Completed repository inspection and created `MASTER_AUDIT.md`, `BUG_REGISTER.md`, `SYSTEM_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `IMPLEMENTATION_ROADMAP.md`, `TESTING_STRATEGY.md`, `SECURITY_AUDIT.md`, and `CHANGELOG.md`.
