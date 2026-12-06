# Intelligent-AML Testing Strategy

## Automated Test Pyramids & Coverage Gates

1. **Accounting & Double-Entry Tests (`vitest`)**:
   - Assert `SUM(debits) == SUM(credits)` on every posted journal, FX journal, fee split, and reversal.
   - Verify pending transactions affect available/pending balance without corrupting settled balance.
   - Verify duplicate idempotency keys return the original settled posting without creating duplicate ledger rows.
2. **Payment Lifecycle & Rail Validation Tests (`vitest`)**:
   - Assert legal state transitions (`INITIATED -> ... -> SETTLED`, `REVERSED`, `ON_HOLD`) and rejection of invalid jumps (`SETTLED -> INITIATED`).
   - Verify trade finance (`MT700`) cannot run through ordinary payment settlement without documentary checks.
3. **Simulation, 25 Typologies & Stress Lab Tests (`vitest`)**:
   - Verify deterministic seed reproducibility, all 25 typologies emit expected actors/sequences/ground-truth labels, and Precision/Recall/F1/PR-AUC match exact confusion-matrix math.
4. **API Security & Server-Side RBAC Tests (`vitest`)**:
   - Verify `AUDITOR` and `ANALYST_L1` receive HTTP `403` on approval/override/upload APIs directly; verify Zod rejects malformed payloads (`400`) and unsafe uploads (`415`/`413`).
5. **Frontend E2E & Accessibility (`playwright`)**:
   - Verify all routes (existing + `/simulation`, `/core-banking`, `/transactions`, `/time-machine`, `/stress-lab`), interactive filters/sorting/pagination, Money Flow animation, Time Machine scrubbing, AI Assistant grounding, and light/dark responsive layouts (`390px`, `1440px`).
