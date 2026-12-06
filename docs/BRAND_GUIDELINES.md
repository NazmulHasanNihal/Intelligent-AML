# Brand Guidelines — INTELLIGENT-AML

**Brand Name:** INTELLIGENT-AML  
**Descriptor:** FINANCIAL CRIME INTELLIGENCE PLATFORM  
**Voice & Tone:** Authoritative, calm, analytical, precise, institutional. Zero hype, zero playful/gaming metaphors.

---

## 1. Logo Concept Exploration & Final Selection

### Concept A — Intelligence Network
Abstract constellation of financial counterparty nodes linked by directed edges. Communicates graph-based transaction forensics and relationship intelligence. *Weakness alone:* risks looking generic at 16px favicon scale.

### Concept B — Financial Shield
Faceted hexagonal institutional crest representing regulatory containment, 4-eyes authorization, and perimeter protection. Communicates trust and authority. *Weakness alone:* common across traditional security vendors if used without signal geometry.

### Concept C — Signal / Insight
Minimal geometric precision waveform/chevron capturing outlier spike detection. *Weakness alone:* less recognizable as a banking platform emblem at larger lockup sizes.

### Selected Concept: **Concept B+A Hybrid — "Sovereign Intelligence Lattice"**
A crisp geometric hexagonal shield frame (`strokeWidth >= 1.75` scaled for `16px+` clarity) enclosing an ascending **3-node connected transaction lattice**:
- Outer chamfered shield perimeter (`#10B981` emerald dark mode / `#059669` light mode) symbolizes statutory interdiction and governance.
- Three precision nodes linked by two vector paths (`#38BDF8` sky cyan & `#10B981` emerald) form an ascending `"A"` / network flow signature representing real-time wire tracing and round-trip anomaly detection.
- Recognizable at `16px` favicon, `24px` compact topbar/rail badge, `32px` sidebar lockup, `64px` loading emblem, and vector hero displays.

---

## 2. SVG Asset Inventory (`frontend/public/brand/`)

| Asset | File | Intended Surface |
| :--- | :--- | :--- |
| Primary Horizontal | `logo-primary.svg` | Light/Dark neutral primary lockup + header/docs |
| Symbol Mark | `logo-symbol.svg` | Compact square icon, collapsed sidebar, badges |
| Dark Surface Lockup | `logo-dark.svg` | Command center topbar, dark login/role modal, PDF covers |
| Light Surface Lockup | `logo-light.svg` | Light theme header, regulatory report exports |
| Monochrome Lockup | `logo-mono.svg` | Print views, watermarks, high-contrast mode |
| Browser Favicon | `favicon.svg` + `src/app/icon.svg` | Browser tabs & bookmarks (`16px–32px`) |
| App Icon | `app-icon.svg` | PWA / OS shortcut tile (`64px–128px`) |

---

## 3. Component Usage (`src/components/brand/BrandLogo.tsx`)

Variants exposed strictly via `<BrandLogo variant="..." />`:
- `primary` — Horizontal crest + `INTELLIGENT-AML` wordmark + `FINANCIAL CRIME INTELLIGENCE PLATFORM` subtitle
- `compact` — Symbol + concise `INTELLIGENT-AML` wordmark (`CommandHeader`)
- `symbol` — Geometric crest alone (`16px` to `64px`)
- `sidebar` — Collapsible-aware sidebar header lockup
- `mobile` — Compact mobile topbar/drawer header lockup
- `auth` — Auth / Role-Switch elevated institutional emblem
- `loading` — Centered analytical crest with restrained initial pulse/draw animation
- `monochrome` — CurrentColor crisp vector rendering

### Motion Rule
Only `loading` and explicit `animated={true}` mount sequences animate the crest (`<= 450ms`: shield outline -> lattice edges -> nodes -> wordmark fade-in). Sidebar logos remain **static** at rest so analysts never experience peripheral distraction during long shifts.
