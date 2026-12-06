# UI Implementation Roadmap — INTELLIGENT-AML

**Execution Tracker for Master UI/UX, Brand Identity & Motion Redesign**

---

## Phase A — Visual Audit & Governance Docs
- [x] Inspect live codebase tokens, shell chrome, typography, search, motion deps, and brand slots
- [x] Author `VISUAL_AUDIT.md`, `BRAND_GUIDELINES.md`, `DESIGN_SYSTEM.md`, `MOTION_GUIDELINES.md`, `UI_IMPLEMENTATION_ROADMAP.md`

## Phase B — Original Brand Identity & SVG Assets
- [x] Generate vector SVG files in `frontend/public/brand/` (`logo-primary.svg`, `logo-symbol.svg`, `logo-dark.svg`, `logo-light.svg`, `logo-mono.svg`, `favicon.svg`, `app-icon.svg`)
- [x] Sync `frontend/src/app/icon.svg` & `frontend/public/icon.svg` to the Sovereign Intelligence Lattice mark
- [x] Build `frontend/src/components/brand/BrandLogo.tsx` with all variants (`primary`, `compact`, `symbol`, `sidebar`, `mobile`, `auth`, `loading`, `monochrome`) + restrained crest reveal animation

## Phase C — Design System Tokens, Typography & Motion Foundation
- [x] Switch root Next.js Google Fonts to `Inter` + `IBM_Plex_Mono` + `Noto_Sans_Bengali`
- [x] Align `globals.css` and `tokens.css` to the `#080D18` / `#0B1220` / `#111B2B` / `#162236` / `#1B2A40` / `#25364D` dark palette & institutional light palette
- [x] Build `src/lib/motion.ts` (`MOTION_PRESETS`, `MOTION_TIMINGS`), `src/components/ui/motion-wrapper.tsx`, and wrap root in `<MotionConfig reducedMotion="user">`
- [x] Create shared `src/components/charts/ChartTheme.ts` and elevate `primitives.tsx` / `StateFeedback.tsx`

## Phase D — Application Shell, Navigation, Topbar & Command Search
- [x] Upgrade `NavigationRail.tsx`: collapsible transition, 5 workspace groups (`MONITOR`, `INVESTIGATE`, `REPORT`, `GOVERN`, `SIMULATE`), 17 live routes + Role drawer trigger, keyboard accessible tooltips
- [x] Upgrade `CommandHeader.tsx`: dynamic route Breadcrumbs, Date Range selector (`24H`/`7D`/`30D`/`QTD`), Jurisdiction/Env indicators, Notification bell, Theme toggle, Role pill
- [x] Expand `GlobalCommandPalette.tsx` (`Ctrl/Cmd + K`): live index over Transactions, Accounts, Alerts, Cases, Customers, Screening records, Rules & Routes

## Phase E & F — Module Visual Elevation & Loading Experience
- [x] Add `src/app/loading.tsx` route skeleton with animated loading crest
- [x] Upgrade `Overview` (`/app`), `RoleSwitchModal`, `FirstRunTour`, `Landing` (`/`) to shared design/motion tokens while preserving every real Digital Twin computation & KPI link

## Phase G & H — Responsive, Contrast, Motion & Regression Verification
- [x] Add unit tests (`brand-and-motion.test.ts`) + Playwright responsive/contrast/reduced-motion audit (`320px–1920px`)
- [x] Run `npm run lint`, `npm test`, `npm run build`, and `npx playwright test --reporter=list`
