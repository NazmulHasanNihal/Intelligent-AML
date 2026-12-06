# End-to-End Presentation Readiness & Feature Completion Plan

**Objective:** Ensure every feature, module transition, cross-screen claim, and API workflow in Intelligent-AML operates genuinely end-to-end with zero no-ops or disconnected mock buttons prior to live demonstration.

---

## Identified Gaps & Upgrade Execution Plan

1. **Landing Claims Accuracy (`frontend/src/app/page.tsx`)**
   - Update Money Flow Map Bento card metric from stale `'2D & 3D View'` to `'2D Live Forensics'` matching the deployed 60fps 2D curved SVG flow engine.

2. **Case Dossier Completeness (`aml-store.ts`, `cases/[caseId]/page.tsx`)**
   - Add `reorderCaseEvidence`, `attachCaseEvidence`, and `signOffCase` actions to `useAppStore()`.
   - Replace the no-op `onReorder={() => {}}` on `/cases/[caseId]` with persistent evidence reordering & SHA-256 `FileDropzone` document upload directly on the dossier page.
   - Connect `/cases/[caseId]` **4-Eyes Sign-Off** to call `POST /api/v1/cases/[caseId]/signoff` and transition case status (`CLOSED` / all milestones complete) cleanly.

3. **Alert Queue -> RFI -> Evidence End-to-End Loop (`triage/page.tsx`, `rfi/page.tsx`)**
   - Pass `?entity=...&account=...&caseId=...` when clicking **Request Info** on selected alerts in `/triage`.
   - Read URL params cleanly inside `/rfi` to pre-fill the neutral request recipient form.
   - Wire `"Send Reminder"` in `/rfi` to append an immutable `RFI_REMINDER_DISPATCHED` SHA-256 audit entry and add `"Simulate Customer Document Upload"` so the full RFI loop (`Issue -> Reminder -> Customer Proof -> Case Vault Sync`) completes live.

4. **SAR / STR / CTR Dual-Channel Regulatory Export (`sar/page.tsx`)**
   - Wire **4-Eyes Filing Gate** in `/sar` to call `POST /api/v1/sar`, render the live statutory filing confirmation receipt (`filingId`, schema version, UTC timestamp), and mark any linked case sealed.
   - Add downloadable **CTR Bulk XML / CSV Export** button inside the `Large Cash Log (CTR)` tab alongside live CTR threshold calculations.

5. **Rules Engine <-> Digital Twin & Allowlist Sync (`rules/page.tsx`, `aml-store.ts`, `twin-store.ts`)**
   - Sync `"Approve Rule Changes (Dual Sign-Off)"` on `/rules` directly into `useTwinStore().updateRuleDefinition(...)` (`RULE-STRUCTURING-CTR`, `RULE-TBML-PRICE`, `RULE-VELOCITY-BURST`) so live simulation batches and stress testing experiments reflect the newly published rules.
   - Add **Revoke Whitelist** capability (`revokeWhitelistEntity`) in `aml-store.ts` & `/rules` Allowlist tab.

6. **Customer Profiles Multi-Account & KYC Upload (`customers/page.tsx`)**
   - Merge primary commercial clearing account + live `useTwinStore().accounts` records inside `/customers` `Accounts` tab with direct jump links to `/core-banking?account=...`.
   - Make `/customers` `Documents` tab support real `FileDropzone` SHA-256 document ingestion alongside RJSC charter verification.

7. **Stress Lab Interactive Chart Visualization (`stress-lab/page.tsx`)**
   - Render a clean `ChartTheme`-aligned Recharts BarChart comparing typology recall rates alongside KPI cards so precision/recall shifts are immediately visual during live presentation.
