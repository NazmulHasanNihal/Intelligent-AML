# Intelligent-AML System Architecture

## 1. Hybrid Target & Runtime Architecture

```
Next.js 16 App Router (React 19, TypeScript, Tailwind CSS)
 ├── Banking Workstation UI (/app, /transactions, /core-banking, /simulation, /time-machine, /stress-lab,
 │                           /customers, /accounts, /beneficiaries, /triage, /cases, /graph, /screening,
 │                           /tbml, /sar, /rfi, /rules, /governance, /admin)
 ├── Hybrid BFF & Server APIs (/api/v1/*)
 │     ├── Authoritative RBAC & Zod Validation Guard
 │     └── Proxies to FASTAPI_BACKEND_URL (if configured) OR runs deterministic TypeScript engine
 └── Banking Digital Twin Core Engine (src/lib/twin/*)
       ├── Deterministic PRNG & Seeded World Builder (Banks, Branches, Customers, Entities, Accounts, Merchants)
       ├── Double-Entry Accounting Ledger (Journal -> Debit/Credit Postings, Idempotency Keys, Holds, Reversals, FX)
       ├── Rail-Specific Payment State Machine (Domestic RTGS/BEFTN/NPSB/MFS + International MT103/MT202/pacs.008; Trade MT700 separate)
       ├── 25-Typology Simulation & Ground-Truth Injector
       ├── Hybrid AML Detection Engine (Rules + Statistical Z-Score/Baseline + Scored Risk Factors + Graph Motifs + Sequences)
       ├── Investigation, Evidence, AI Case Assistant & SAR/STR/CTR Dossier Engine
       └── Deterministic Time-Machine Replay & Stress Testing Evaluator (Precision, Recall, F1, PR-AUC, ROC-AUC)
```

## 2. Boundary & Invariant Rules
1. **Single Source of Financial Truth**: Account ledger balance changes ONLY through balanced double-entry journals (`SUM(debits) == SUM(credits)`).
2. **Trade Finance Isolation**: `SWIFT MT700` / `MT707` documentary credit events remain modeled as trade finance instruments rather than ordinary payment messages.
3. **Simulation Provenance**: Synthetic transactions carry deterministic provenance tags and clear `SIMULATION MODE` indicators; regulatory reporting uses draft/review/approval/simulated submission states only.
4. **Server-Side RBAC Enforcement**: Write/approval/PII API routes validate role capability (`x-aml-role` / signed session) on the server in addition to UI state guards.
