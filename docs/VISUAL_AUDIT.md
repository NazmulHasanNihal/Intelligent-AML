# Visual Audit — Intelligent-AML

**Audit Date:** December 2026  
**Target Surface:** Next.js 16 Application (`frontend/src/`) & Public Entry (`/`, `/app`, and 17 operational routes)  
**Compliance Constraints Checked:** `static-hygiene.test.ts`, `design-audit.spec.ts` (WCAG 2.1 AA, zero `font-size < 12px`, zero horizontal overflow `320px–1920px`), `workflows.spec.ts`

---

## 1. Executive Visual Diagnosis

The Intelligent-AML application already possesses deep domain functionality—including a Double-Entry Ledger, 25-typology Banking Digital Twin, Stress Testing Lab, Transaction Time Machine, and 60fps curved SVG 2D Money Flow Map. However, an end-to-end visual inspection of the UI layer revealed fragmentation across branding, tokens, top-level orientation, command search, and motion choreography.

### Root Findings

1. **Brand Identity Deficit**
   - `CommandHeader.tsx` currently renders a minimal `10px` colored dot next to plain `"Intelligent-AML"` typography.
   - `NavigationRail.tsx` lacks a branded anchor lockup, compact collapse mark, and mobile header emblem.
   - No unified vector logo system exists in `public/brand/` or `src/components/brand/`; login/role-switch dialogs, route loading transitions, and marketing/sandbox surfaces lack consistent institutional branding.

2. **Dual Token Fragmentation & Font Mismatch**
   - `src/styles/tokens.css` defines legacy Obsidian RGB channels (`#0F1115` / `#151820`), while `src/app/globals.css` defines `--theme-canvas: #080C14` and `--theme-panel: #101725`.
   - Font stack uses `Geist` + `JetBrains_Mono` instead of the institutional target pairing (`Inter` for crisp analyst UI legibility + `IBM Plex Mono` for tabular ledger IDs, timestamps, BICs, and multi-currency values).
   - Dedicated tokens for border elevations, motion durations, easing curves, z-index layers, and radius hierarchy are partially hardcoded across feature components.

3. **Shell & Navigation Orientation Gaps**
   - `CommandHeader.tsx` lacks dynamic route **Breadcrumbs** (e.g., `Monitor / Alert Queue`) and an interactive **Date Range Selector** (`24h`, `7d`, `30d`, `QTD`) wired to live surveillance state.
   - `NavigationRail.tsx` organizes 16 items under 4 groups without separating core Digital Twin simulations (`Banking Simulation`, `Transaction Time Machine`, `AML Stress Testing`, `Core Banking`) and system administration (`Governance`, `Internal Controls`, `Users & Roles`) into dedicated `SIMULATE` and `ADMINISTRATION` tiers.

4. **Command Search Coverage (`Ctrl/Cmd + K`)**
   - `GlobalCommandPalette.tsx` covers 11 primary routes and demo alerts/customers, omitting live Digital Twin transactions (`useTwinStore().transactions`), core banking accounts (`useTwinStore().accounts`), AML detection rules (`useTwinStore().rules`), active investigation cases (`cases`), watchlist hits (`screeningRecords`), and simulation routes (`/transactions`, `/core-banking`, `/simulation`, `/time-machine`, `/stress-lab`).

5. **Motion Choreography Gap**
   - Although `motion` (`^14.14.0`) is installed in `frontend/package.json`, no shared `src/lib/motion.ts` preset library or `<MotionConfig reducedMotion="user">` provider wraps the application, resulting in inconsistent route changes, modal entrances, and static loading transitions.

6. **Legacy File Hygiene**
   - `frontend/src/components/ui/` retains older `.jsx` wrappers alongside active TypeScript primitives (`primitives.tsx`, `data-table.tsx`, `mobile-sheet.tsx`, `resizable-workspace.tsx`, `StateFeedback.tsx`).

---

## 2. Target Fix Matrix

| Area | Current State | Target Redesign State |
| :--- | :--- | :--- |
| **Brand System** | Green circle dot + text | Bespoke SVG **Sovereign Intelligence Lattice** (`BrandLogo` + 7 `public/brand/*.svg` assets + restrained SVG load entrance) |
| **Color & Theme** | Split `#080C14` / `#0F1115` vars | Unified `#080D18` / `#0B1220` / `#111B2B` / `#162236` / `#1B2A40` / `#25364D` dark command center + full light theme |
| **Typography** | `Geist` + `JetBrains Mono` | `Inter` + `IBM Plex Mono` + `Noto Sans Bengali` with strict `>= 12px` floor & `.tabular-aml` |
| **Navigation** | 4 groups (`Monitor..Govern`) | 6 collapsible groups (`MONITOR`, `INVESTIGATE`, `REPORT`, `GOVERN`, `SIMULATE`, `ADMINISTRATION`) with active indicators |
| **Topbar** | Controls without breadcrumbs/date | Breadcrumbs, `24h/7d/30d/QTD` Date Selector, Environment pill, Jurisdiction, Notifications, Theme, User/Role |
| **Command Search** | Static 11 pages + 2 entity lists | Full-index search across Transactions, Accounts, Alerts, Cases, Customers, Screening, Rules & All 17 Routes |
| **Motion** | Ad-hoc CSS transitions | Centralized `MOTION_PRESETS` (`motion/react`), `<MotionConfig reducedMotion="user">`, route `loading.tsx` |
