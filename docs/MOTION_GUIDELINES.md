# Motion Guidelines — INTELLIGENT-AML

**Library:** `motion/react` (`motion` ^14.14.0) wrapped globally in `<MotionConfig reducedMotion="user">` inside `AppProviders.tsx`.  
**Philosophy:** Functional choreography only. Motion clarifies spatial transitions, hierarchy, and real-time incoming stream events without delaying analyst throughput or inducing motion fatigue.

---

## 1. Canonical Timing & Easing Tokens (`src/lib/motion.ts`)

| Interaction Type | Duration | Curve (`cubic-bezier`) | Behavior |
| :--- | :--- | :--- | :--- |
| **Button Press / Tactile Tap** | `120ms` | `[0.2, 0, 0, 1]` | Subtle `scale(0.985)` feedback; instant release |
| **Hover Elevation** | `150ms` | `[0.2, 0, 0, 1]` | Subtle border highlight & surface tint |
| **Dropdown / Popover / Tooltip** | `170ms` | `[0.16, 1, 0.3, 1]` | `opacity: 0->1`, `y: -4->0` |
| **Page / Route Transition** | `200ms` | `[0.16, 1, 0.3, 1]` | Crisp `opacity: 0->1`, `y: 6->0` |
| **Card / KPI Stagger Entrance** | `240ms` (`35ms` step) | `[0.16, 1, 0.3, 1]` | Plays **once** on dashboard mount; capped <= 4 items |
| **Modal / Command Dialog** | `220ms` | `[0.16, 1, 0.3, 1]` | Backdrop fade + `scale(0.98 -> 1)` |
| **Drawer / Side Inspector** | `240ms` | `[0.16, 1, 0.3, 1]` | Clean `x` slide-in with overlay fade |
| **Complex Data Viz / SVG Draw** | `380ms` | `[0.22, 1, 0.36, 1]` | Brand crest reveal & Recharts/graph path sweep |

---

## 2. Reusable Motion Primitives (`src/components/ui/motion-wrapper.tsx`)

- `<MotionPage>`: Route-level workspace container entering cleanly without blocking pointer input.
- `<MotionStagger>` + `<MotionItem>`: Progressive reveal for KPI grids and summary strips (uses `viewport={{ once: true }}` / initial mount only).
- `<MotionCard>`: Tactile workspace card with restrained elevation border transitions.
- `<MotionPresence>`: Clean `AnimatePresence` wrapper for conditionally rendered inspection drawers, inline alerts, and tabs.

---

## 3. Accessibility (`prefers-reduced-motion`)

1. `<MotionConfig reducedMotion="user">` disables spatial transforms automatically when the OS setting `prefers-reduced-motion: reduce` is active.
2. CSS `@media (prefers-reduced-motion: reduce)` fallback in `globals.css` enforces `animation-duration: 0.01ms` and `transition-duration: 0.01ms` across pure-CSS utilities (including SVG Money Flow Map & skeleton shimmers).
3. Sidebar logo and persistent status pills remain strictly static during routine monitoring.
