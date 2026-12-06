# Intelligent-AML Master Repository Audit

**Audit Date:** 2026-12-06  
**Target Stack Inspected:** Next.js 16.4.6 (`frontend/`) + Python FastAPI (`src/engine/api.py`, PostgreSQL/SQLite persistence, Docker Compose / Helm deployment)

## 1. Repository & Runtime Verification Summary

| Layer | Technology & Version Verified | Executable in Current Environment | Notes |
|---|---|---:|---|
| Frontend Web & BFF | Next.js `16.4.6`, React `19.3.1`, TypeScript `5.8.2`, Tailwind CSS `v4`, Zustand `5.0.3`, Cytoscape `3.31.0`, Recharts `2.15.1` | Yes | 28 routes built; 104 Vitest + 21 Playwright checks passing |
| Backend Services (Reference) | FastAPI `>=0.112`, Pydantic `>=2.0`, SQLAlchemy `>=2.0`, PostgreSQL 16 schema ([init-postgres.sql](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/deploy/docker/init-postgres.sql)) | No local Python runtime | `bin/python/python.exe` lacks stdlib `encodings` on host; system `python3` alias absent |
| Infrastructure | Docker Compose (`postgres:16-alpine`, `redpanda:v24.1.1`), Helm chart | Reference manifests | Hybrid BFF ([backend-bridge.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/lib/backend-bridge.ts)) routes to `FASTAPI_BACKEND_URL` or executes TypeScript fallback engine |

## 2. Structural Gap Analysis Against Enterprise Digital Twin Target

1. **Core Banking & Double-Entry Ledger Missing (`PART 2 & PART 3`)**: Neither `init-postgres.sql` nor `frontend/src/` models double-entry journals (`SUM(debits) == SUM(credits)`), idempotency keys, pending vs. settled balances, holds, reversals, FX legs, fees, or rail-specific lifecycles.
2. **Hardcoded Baseline Statistics vs. Derived Ledger Telemetry (`PART 0 & PART 19`)**: Baseline counters (`148,312`, `146,284`) in `commercialSeed.ts` and `persistence.py` exist alongside the live stream rather than deriving dynamically from Digital Twin transaction, ledger, and alert stores during simulation runs.
3. **Money Flow Map & Customer Traceability (`PART 5 & PART 12`)**: While Money Flow Map playback was stabilized in `a193d3a`, it primarily consumes scenario graph payloads (`/api/v1/graph/subgraph/[nodeId]`) rather than dynamically reconstructing edges directly from stored/simulated double-entry transaction records and filters (amount, currency, rail, risk, date).
4. **AML Typology Coverage (`PART 6`)**: Currently covers ~4 core demo typologies (TBML over-invoicing, MFS split cash structuring, offshore pass-through, payroll) instead of 25 configurable, reproducible scenarios with ground-truth labels and class-imbalance mixing.
5. **Server-Side API RBAC & Input Validation (`PART 17 & PART 26`)**: Next.js API routes ([signoff/route.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/app/api/v1/cases/%5BcaseId%5D/signoff/route.ts), [override/route.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/app/api/v1/alerts/%5Bid%5D/override/route.ts), [upload/route.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/app/api/v1/rfi/upload/route.ts)) lack full server-side role checks, Zod validation on overrides, and file-type/size validation on uploads.
6. **Missing Workbenches (`PART 20, 21, 22, 23, 28`)**: Dedicated routes/views for **Banking Simulation Control Center** (`/simulation`), **Core Banking & Double-Entry Explorer** (`/core-banking`), **Transaction Explorer** (`/transactions`), **Transaction Time Machine** (`/time-machine`), **AML Stress Testing Lab** (`/stress-lab`), and **Evidence-Grounded AI Investigation Assistant** are not yet present.
