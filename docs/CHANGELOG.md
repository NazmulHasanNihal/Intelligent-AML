# Intelligent-AML Engineering Changelog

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
