# Design System — INTELLIGENT-AML

**Architecture:** Tailwind CSS v4 `@theme inline` CSS custom properties in `frontend/src/app/globals.css` + semantic surface variables in `frontend/src/styles/tokens.css`.  
**Strict Hygiene Rule:** Components use semantic Tailwind tokens (`bg-canvas`, `bg-panel`, `bg-surface`, `text-fg`, `border-line`, `text-accent`, etc.) and **zero raw arbitrary Tailwind hex utilities** (`bg-[#...]`).

---

## 1. Color Palette Specification

### Dark Command Center (`[data-theme="dark"]`, Default)
| Token Role | CSS Variable | Hex Value | Usage |
| :--- | :--- | :--- | :--- |
| App Canvas | `--theme-canvas` | `#080D18` | Global viewport backdrop |
| Sidebar / Shell | `--theme-sidebar` | `#0B1220` | Left navigation rail & persistent shell chrome |
| Primary Surface | `--theme-panel` | `#111B2B` | Cards, command bar, workspace containers |
| Secondary Surface | `--theme-surface` | `#162236` | Inset panels, alternating table bands, toolbars |
| Elevated Surface | `--theme-panel-raised` | `#1B2A40` | Popovers, dropdowns, hovered table rows, modals |
| Hairline Border | `--theme-line` | `#25364D` | Crisp 1px structural dividers & card frames |
| Primary Text | `--theme-fg` | `#F1F5F9` | Headings, table primaries, KPI numbers |
| Secondary Text | `--theme-fg-secondary` / `--theme-muted` | `#94A3B8` | Field labels, subheadings, axis ticks |
| Muted / Disabled | `--theme-dim` | `#64748B` | Captions, placeholders (checked for >= 4.5:1 where interactive) |
| Brand Emerald | `--theme-accent` | `#10B981` | Cleared/STP states, primary CTAs, brand accent |
| Signal Cyan | `--theme-accent-2` | `#38BDF8` | Active route highlight, graph flows, live stream |
| Warning Amber | `--theme-tier-2` | `#F59E0B` | Tier-2 officer review, watchlist warnings |
| Critical Red | `--theme-tier-1` | `#EF4444` | Tier-1 interdiction holds, sanctions matches |
| Intelligence Purple | `--theme-purple` | `#A78BFA` | AML typologies, anomaly clusters, simulation tags |

### Light Institutional Theme (`[data-theme="light"]`)
- **Canvas:** `#F4F7FB` | **Sidebar:** `#FFFFFF` | **Primary Surface:** `#FFFFFF` | **Secondary Surface:** `#F1F5F9` | **Elevated:** `#E2E8F0`
- **Borders:** `#CBD5E1` | **Primary Text:** `#0F172A` | **Secondary Text:** `#475569` | **Emerald Accent:** `#059669` | **Cyan Accent:** `#0284C7` | **Purple:** `#7C3AED`
- All text/surface pairings meet **WCAG 2.1 AA (>= 4.5:1 normal text, >= 3:1 UI bounds)**.

---

## 2. Typography Tokens

- **Primary Interface Sans:** `'Inter', 'Noto Sans Bengali', system-ui, sans-serif` (`--font-inter`)
- **Financial & Telemetry Mono:** `'IBM Plex Mono', ui-monospace, monospace` (`--font-ibm-plex-mono`)
- **Minimum Floor:** `12px` (`text-xs`) minimum across all HTML UI elements (enforced by automated E2E audit).
- **Numeric Discipline:** Apply `.tabular-aml` (`font-variant-numeric: tabular-nums`) on all monetary balances, risk scores, IDs, latencies, and column totals.

---

## 3. Elevation, Radius, Spacing & Z-Index Scale

- **Spacing Grid:** `4px` base (`space-1` = 4px, `space-2` = 8px, `space-3` = 12px, `space-4` = 16px, `space-6` = 24px).
- **Radius Scale:** `--radius-sm: 6px` (chips/inputs), `--radius-md: 8px` (buttons/rows), `--radius-lg: 10px` (workspace panels), `--radius-xl: 12px` (dialogs/command palette).
- **Z-Index Layers:** `--z-base: 1`, `--z-sticky: 20`, `--z-shell: 40`, `--z-drawer: 50`, `--z-modal: 60`, `--z-toast: 80`, `--z-tooltip: 90`.
- **Charts (`ChartTheme.ts`):** Standardized Recharts grid (`#25364D` dark / `#E2E8F0` light), muted axes (`12px`), emerald/cyan/amber/red/purple semantic series colors, zero heavy drop shadows.
