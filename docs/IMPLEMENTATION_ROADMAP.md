# Intelligent-AML Implementation Roadmap

## Execution Phases & Final Status

| Phase | Scope | Status | Verification Criteria |
|---|---|---|---|
| **PHASE 0 — Audit** | Full repo audit, stack verification, create 8 `docs/` specs | Done | All 8 docs created from direct codebase inspection |
| **PHASE 1 — Foundation** | Harden `/api/v1/*` Zod validation, server-side RBAC, upload safety & additive Postgres DDL | Done | Verified 400 / 403 / 415 enforcement in Vitest |
| **PHASE 2 — Banking Data Model** | Customer/Account(10 types)/Branch/Beneficiary/Merchant/FX/Rule/Event schemas & seeded synthetic bank world | Done | Seeded PRNG `worldBuilder.ts` reproduces entities cleanly |
| **PHASE 3 — Core Banking & Double-Entry** | Atomic journals (`SUM(debits)==SUM(credits)`), idempotency keys, holds, FX, fees, reversals, lifecycle FSM & `/core-banking` | Done | Accounting invariant, pending vs settled & reversal tests pass |
| **PHASE 4 — Simulation Engine & Control Center** | Institution scale profiles, `/simulation`, `/transactions`, batch/speed/pause/stop/reset/export | Done | Verified stream, ledger posting & UI workflows |
| **PHASE 5 — Advanced AML & Stress Testing** | Rule engine v2, statistical baseline deviations, graph cycle motifs, explainability, `/stress-lab` | Done | 25 typologies + Precision/Recall/F1/PR-AUC/ROC-AUC verified |
| **PHASE 6 — Investigations & Money Flow Upgrade** | Stored Twin Ledger graph mode + export, Evidence-Grounded Case Assistant, `/time-machine` | Done | Verified via Playwright (`/graph`, `/cases/[caseId]`, `/time-machine`) |
| **PHASE 7–10 — Final Validation** | Security tests, 10k-tx evaluation benchmark, 109 Vitest + 22 Playwright + Next build + Final Report | Done | 109/109 Vitest, 22/22 Playwright, 33/33 Next build routes passed |
