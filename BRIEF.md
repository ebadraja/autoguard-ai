# AutoGuard AI — Master Build Brief

**Target delivery:** Working production-grade web application by December 21, 2026.
**Owner:** Ebad Raja (NUML BSSE, FYP).
**Role of this document:** Single source of truth for Claude Code. Do not deviate.

---

## 1. WHAT WE ARE BUILDING

AutoGuard AI is a **vehicle health intelligence web application** that runs in a browser and provides three distinct, polished views of the same underlying system:

1. **Desktop view** — full-feature control center for laptop demo
2. **In-car LCD view** — landscape 1024×600 / 1280×720, touch-first, driver-focused, minimal reading load
3. **Mobile view** — portrait, single-hand use, quick-glance information

The system simulates 8 vehicle sensors in real-time, detects anomalies, and provides two signature innovations:

- **Safe Drive Radius Calculator** — tells the driver exactly how far they can safely continue when a critical fault occurs (in kilometers)
- **Plain Language Fault Explainer** — translates OBD-II DTC codes into everyday English

This is a v1.0 academic prototype. Simulated sensor data (no real OBD-II hardware). Offline-capable. No user authentication, no cloud sync, no database — all state is in-memory for the demo session.

---

## 2. THE 8 SENSORS (SIMULATED)

| Sensor | Unit | Normal Range | Warning | Critical |
|---|---|---|---|---|
| Engine Coolant Temperature | °C | 80–105 | >105 | >110 |
| Oil Pressure | PSI | 25–65 | <25 | <20 |
| Engine RPM | RPM | 600–6000 | — | >6500 |
| Vehicle Speed | km/h | 0–180 | — | — |
| Engine Load | % | 0–85 | >85 | >95 |
| Intake Air Temperature | °C | 10–50 | >55 | — |
| MAF (Mass Air Flow) | g/s | 2–25 | — | — |
| Battery Voltage | V | 12.5–14.8 | <12 | <11 |

**Update interval:** 2 seconds per SRS FR-SIM-01.

---

## 3. THE 5 FAULT SCENARIOS (USER-SELECTABLE)

Switchable via a segmented control on the Dashboard:
1. **Normal Operation** — all sensors within safe ranges
2. **Coolant Overheat** — temperature climbs past 105 then 110 within ~40 seconds
3. **Low Oil Pressure** — oil pressure drops below 25 then 20 within ~30 seconds
4. **Battery Drain** — voltage decays from 13.8 toward 11 over ~60 seconds
5. **High Engine Load** — load spikes past 85 then 95, RPM climbs

Each scenario is deterministic for demo reproducibility.

---

## 4. ADDITIONS AND IMPROVEMENTS TO THE SRS LOGIC

The SRS v1.1 defines the core behaviour. The four items below are deliberate additions and improvements made during implementation.

### 4.1 Radius direction logic (ADDITION)
SRS v1.1 does not specify what happens when a sensor crosses its critical limit. We handle it with **signed distance to the critical limit**:
- For sensors that fail high: `distance = critical - current`. For sensors that fail low (oil pressure, battery voltage): `distance = current - critical`.
- Rate of approach = how fast that distance shrinks. If it is shrinking, extrapolate time-to-critical.
- This also extends SRS Section 4.1 Step 3, whose raw rate of change would read a falling oil pressure or voltage as "improving".
- Distance at or below zero means the limit has been passed: show **STOP NOW** instead of a distance. The map still renders a 0.2 km danger zone and the nearest safe places within walking distance.

### 4.2 Z-score detection (ADDITION)
SRS v1.1 relies on threshold rules only. Threshold rules still decide severity. We add a **z-score > 2.5 check with a minimum jump size** to catch sudden transient spikes that threshold rules miss. A low false-positive rate during Normal Operation is a hard requirement.

### 4.3 Coolant threshold at 110°C (CONFIRMATION)
We use the sensor's own documented critical limit of **110°C**. Applying FR-ML-06's generic "exceeds threshold by more than 20%" rule would give 132°C (110 × 1.2) and overshoot that limit.

### 4.4 DTC code selection (ADDITION)
SRS v1.1 is ambiguous about which DTC maps to the Coolant Overheat scenario. We use **P0217** (engine overheating) rather than P0128, which the SRS mentions as a thermostat fault. For low oil pressure we use **P0524** (oil pressure too low) rather than P0520 from SRS UC-05, which describes a fault in the oil pressure sensor circuit. P0128 and P0520 stay **searchable in the database** with their correct meanings (P0128: engine running too cold).

### 4.5 Demo clock
The simulation runs at **10× real time**: each demo second counts as 10 seconds of driving. The simulator and radius calculator share this scaled clock. Logged timestamps show real wall-clock time. The header always shows "Demo time: 10× real-time".

### 4.6 Minor severity
A fourth severity, **Minor** (gray, informational), covers readings between the normal range and the warning limit, such as battery voltage at 12.0-12.5 V, and transient spikes. A Minor status never triggers the radius calculation by itself.

---

## 5. THE 5 SCREENS — WHAT EACH ONE DOES

### Screen 1 — Dashboard (Home)
- Live Vehicle Health Dashboard title + Global Status pill (All Good / Watch Out / Stop Now)
- Simulation Control segmented toggle for 5 fault scenarios
- 8 KPI sensor cards in a 4×2 grid (desktop) / 2×4 (LCD) / 1 column (mobile)
  Each card: sensor name, current value + unit, trend arrow, status badge, 30s sparkline
  Critical card has animated red border pulse
- Real-Time Sensor Charts: 2×2 grid of larger charts with time range toggle (1 min / 5 min / 15 min)
- Live Alert Feed: scrollable right-side panel with colored severity dots, timestamps, messages
- Footer strip: Anomaly Rate + Session Uptime

### Screen 2 — Safe Drive Radius (Innovation #1)
- Page title + "Last updated X seconds ago"
- Critical fault banner (only shows when a critical fault is active)
- Interactive Leaflet map with:
  - Centered "You are here" pin
  - Red semi-transparent circle representing safe radius
  - Mechanic / petrol / parking markers inside the circle
  - Click marker → popup with name, distance, drive time
- Right-side stack of 3 cards:
  - Safe driving distance (huge number, severity bar, "Pull over soon")
  - Why this number (plain-English breakdown, no technical calcs)
  - Places to stop nearby (list with distance, time)
- Bottom disclaimer: "This is our best guess. If your car feels unsafe to drive — stop right away, even if this number says you can keep going."

### Screen 3 — Fault Explainer (Innovation #2)
- "What's Wrong With My Car?" title
- "Problems found right now" section with count badge
- Problem cards (expanded by default):
  - Big severity icon + "STOP NOW" / "WATCH OUT" label
  - Plain English title and one-line description
  - Small "Problem code: P0217" box on the right
  - 4 info pills: how serious / safe to drive / when to fix / what part
  - Two columns: "What does this mean?" + "Why might this happen?"
  - Amber callout: "What should you do?"
  - Row: repair cost estimate in PKR + part needed
  - Collapsible: "Show this to your mechanic" with technical note
- Bottom: "Look up any car problem" search + 6 category tiles

### Screen 4 — Problems History
- Title + summary tiles: Total / Stop Now / Watch Out / Minor
- Filter bar: sensor dropdown, severity dropdown, time range, search box, Clear filters
- Problems table with navy header, alternating rows:
  Time | What happened | Part of car | Reading | Safe range | How serious | Status | Action
- Expandable rows (click → sub-row with plain-English explanation + "Open full details →")
- Pagination at bottom + Download CSV button

### Screen 5 — Reports
- Title + session info pill
- 3 report type cards (Quick Summary / Problems Report / Full Report) with middle selected
- Report preview styled as a document mockup
- Action bar: 2 checkboxes + Download CSV + Download PDF buttons

---

## 6. THE 3 VIEWS — RESPONSIVE BREAKPOINTS

| View | Width | Context | Key Characteristics |
|---|---|---|---|
| **Desktop** | ≥1440px | Laptop demo | Sidebar + main content, full data density |
| **In-car LCD** | 768-1439px landscape (1024×600, 1280×720) | In-vehicle touch display | Bottom nav bar (not sidebar), 48px+ touch targets, high-contrast, larger fonts, minimal reading load, focus on "what's happening + what to do" |
| **Mobile** | <768px or portrait | Driver's phone | Bottom tab bar, cards stacked vertically, swipeable screen transitions, large touch targets, reduced data density |

**Breakpoint detection:** Both screen width AND user-togglable "View mode" switcher in header (so a laptop can preview the LCD and mobile views for the demo).

---

## 7. VISUAL DESIGN SYSTEM (STRICT — DO NOT DEVIATE)

### Color Palette

```
--navy:       #0D1B2A   (sidebar, header, primary brand)
--navy-soft:  #1B2838   (card hover, sidebar hover)
--accent:     #1565C0   (primary CTA, active states)
--accent-hi:  #4FA8E8   (accent highlights, focus rings)
--teal:       #0097A7   (secondary accent)
--bg:         #FFFFFF   (content background, light mode)
--bg-alt:     #F8F9FB   (page background, subtle sections)
--surface:    #FFFFFF   (card background)
--border:     #E5E7EB   (card borders, dividers)
--text:       #0D1B2A   (primary text)
--text-muted: #6B7280   (secondary text, labels)

--status-good-bg:    #E8F5E9
--status-good-fg:    #2E7D32
--status-warn-bg:    #FFF8E1
--status-warn-fg:    #F57F17   (icons/accents only)
--status-warn-text:  #B45309   (text)
--status-crit-bg:    #FFEBEE
--status-crit-fg:    #C62828
```

### Typography

- **Primary font:** Inter (via Google Fonts or self-hosted)
- **Monospace:** JetBrains Mono (for DTC codes, timestamps, numeric values)
- **Scale:**
  - Display: 32px / 700
  - H1: 24px / 700
  - H2: 20px / 600
  - Body: 14px / 400
  - Small: 12px / 500
  - KPI value: 28px / 700 (desktop), 36px / 800 (LCD)
  - Status badge: 11px / 700 / uppercase / letter-spacing 0.05em

### Spacing scale

4, 8, 12, 16, 20, 24, 32, 48, 64 px.

### Corners

- Cards: 8px
- Pills/badges: 999px (full round)
- Buttons: 8px
- Modals: 12px

### Shadows

- `sm`: 0 1px 2px rgba(13,27,42,0.05)
- `md`: 0 4px 12px rgba(13,27,42,0.08)
- `lg`: 0 12px 32px rgba(13,27,42,0.12)
- `xl`: 0 24px 64px rgba(13,27,42,0.18)

### Motion rules

- **Default easing:** cubic-bezier(0.22, 1, 0.36, 1) (smooth deceleration)
- **Default duration:** 240ms
- **Page transitions:** 320ms fade + 8px upward slide
- **KPI value changes:** 400ms spring, slight scale bump (1 → 1.04 → 1) on critical threshold crossings
- **Critical pulse:** 1.6s infinite ease-in-out, opacity 1 → 0.6 → 1 + 2px glow pulse
- **Hover lift:** cards rise 2px with shadow bump md → lg in 180ms
- **Button press:** scale 1 → 0.97 in 80ms

### Micro-interactions required

- Sidebar nav item: left-border slide-in on hover (0 → 3px width in 140ms)
- KPI card: entire card gets accent-hi 1px border on hover, subtle lift
- Status badge: tiny dot pulses when CRITICAL
- Alert feed: new alerts slide in from the right with fade + slight bounce
- Fault scenario toggle: active button has a sliding pill background that morphs between options

---

## 8. LOGO SPECIFICATION

**Concept:** A geometric shield containing a stylized car silhouette with a radar-sweep arc behind it. Represents: **protection (shield) + vehicle + intelligence/scanning (radar arc)**.

**Color treatment:**
- Shield outline: 2px stroke in #0D1B2A
- Shield fill: linear gradient from #1565C0 to #0D1B2A (diagonal top-left to bottom-right)
- Car silhouette: white (#FFFFFF), filled
- Radar arc: 3 concentric arcs behind car in #4FA8E8 at opacities 0.2 / 0.4 / 0.8

**Deliverables inside the app:**
- SVG logo component (`<Logo size="sm|md|lg" variant="full|mark" />`)
- `mark` variant = shield only, `full` variant = shield + "AutoGuard AI" wordmark to the right
- Wordmark: Inter 700, tracking -0.02em, text color inherits from prop

**Favicon:** 32×32 PNG of the mark variant.

---

## 9. SPLASH SCREEN (REQUIRED)

**On first load:** 1.6 second splash screen before the app mounts.

- Full viewport, background gradient #0D1B2A → #1B2838
- Centered logo (mark variant, 120px)
- Logo starts at opacity 0 scale 0.9, animates to opacity 1 scale 1 over 400ms
- Radar arc animation plays once: arcs sweep from center outward
- 800ms hold
- "AutoGuard AI" wordmark fades in below the logo at 600ms
- Thin progress bar at bottom fills 0 → 100% over the full 1.6s
- Then crossfades into the Dashboard screen (240ms)

---

## 10. LOADING STATES (REQUIRED)

Every data fetch or screen transition shows skeleton UI, NEVER a spinner:

- **Card skeleton:** animated gradient shimmer (left-to-right, 1.4s loop), same dimensions as the real card
- **Chart skeleton:** flat line with shimmer, placeholder axis
- **Table skeleton:** 5 rows of pulsing gray bars

Spinners only acceptable for: Download PDF action (brief, inside button).

---

## 11. EMPTY STATES (REQUIRED)

Every screen that could be empty gets a thoughtful empty state:

- Centered illustration (simple line-art SVG)
- Short title ("Nothing to report yet")
- One line explanation ("Problems will appear here as we detect them")
- Optional primary action button when relevant

Required empty states:
- Anomaly History when no problems yet detected
- Live Alert Feed when no alerts in buffer
- Fault Explainer when no active faults

---

## 12. ERROR STATES

If the simulation engine fails to initialize or any computed value is invalid:

- Inline error banner at top of affected screen: pale red background, warning icon, one-line message, "Retry" text button
- Never show raw exception text to the user
- Console-log the technical detail for debugging

---

## 13. FEATURES MATRIX — WHAT MUST WORK

Every feature below must be fully functional. No placeholder buttons. No "coming soon" labels. If it's on the screen, it works.

| # | Feature | Where | Must Do |
|---|---|---|---|
| 1 | Live sensor stream | Dashboard | Updates every 2s, 8 sensors, deterministic per scenario |
| 2 | Scenario switcher | Dashboard | 5 options, switching takes effect within 2s |
| 3 | Anomaly detection | Core | Threshold + z-score, correct severity assignment |
| 4 | Global status pill | Header | Reflects worst current severity across all sensors |
| 5 | KPI card trend arrows | Dashboard | Up/down/flat based on last 10 readings |
| 6 | Sparklines | KPI cards | Last 30s of data, smooth path, severity-colored |
| 7 | Live charts | Dashboard | 4 charts in 2×2, time range toggle works |
| 8 | Alert feed | Dashboard | Newest first, auto-scrolls, new alerts animate in |
| 9 | Safe drive radius calc | Radius screen | Correct direction logic, 25% buffer, updates live |
| 10 | Interactive map | Radius screen | Leaflet map, pin, radius circle, markers, popups |
| 11 | Nearby help list | Radius screen | 4 places with distance + drive time |
| 12 | Fault cards | Fault screen | Full expanded card for each active fault |
| 13 | DTC search | Fault screen | Type P0217 → finds entry, search works for 50+ codes |
| 14 | Category browse | Fault screen | 6 category tiles, click → filtered list |
| 15 | Problems table | History | Sortable, filterable, paginated, click to expand |
| 16 | CSV export | History + Reports | Downloads valid .csv with session data |
| 17 | PDF generation | Reports | Downloads valid .pdf matching the preview design |
| 18 | View switcher | Header | Toggle Desktop / LCD / Mobile previews on any device |
| 19 | Splash screen | App root | Plays once per session |
| 20 | Settings dropdown | Header gear icon | Opens overlay with units toggle, theme toggle, sound toggle |
| 21 | Notifications dropdown | Header bell | Shows last 3 alerts with click-outside close |
| 22 | User dropdown | Header avatar | Profile / Help / About / Sign out items |
| 23 | Responsive layout | All screens | Adapts cleanly at desktop/LCD/mobile breakpoints |

---

## 14. FEATURES EXPLICITLY OUT OF SCOPE FOR V1.0

To prevent scope creep:

- User authentication / login / registration
- Multi-user support, role-based access
- Real OBD-II hardware integration (ELM327, Bluetooth)
- Cloud sync, backend API, database
- Payments, subscriptions, pricing page
- Social sharing of reports
- Historical sessions beyond the current one
- Settings that actually persist (settings dropdown shows UI but values reset on refresh — this is intentional for v1.0)

If Claude Code suggests any of the above, reject.

---

## 15. TECH STACK (LOCKED)

- **Framework:** React 18 + Vite
- **Language:** TypeScript (strict mode)
- **Styling:** TailwindCSS 3 + custom CSS variables for the design tokens
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **Charts:** Recharts (lightweight, good for small charts and sparklines)
- **Map:** React Leaflet + OpenStreetMap tiles (cached offline via bundled tiles for the demo radius area)
- **PDF generation:** @react-pdf/renderer (or jsPDF as fallback)
- **State management:** Zustand (lightweight, no boilerplate)
- **Routing:** React Router v6
- **Date/time:** date-fns
- **Testing (lite):** Vitest for the anomaly detector and radius calculator only

**DO NOT ADD:** Redux, MobX, styled-components, Material UI, Chakra UI, any CSS-in-JS beyond Tailwind, GraphQL, any backend framework.

---

## 16. FILE STRUCTURE (TARGET)

```
autoguard-ai/
├── public/
│   ├── logo.svg
│   ├── favicon.png
│   ├── map-tiles/              (bundled OSM tiles for demo area)
│   └── fonts/                   (Inter + JetBrains Mono)
├── src/
│   ├── main.tsx                 (app entry)
│   ├── App.tsx                  (router + splash + layout shell)
│   ├── index.css                (tailwind directives + CSS vars)
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── BottomNav.tsx    (LCD + mobile)
│   │   │   ├── ViewSwitcher.tsx
│   │   │   └── Logo.tsx
│   │   ├── ui/                  (reusable primitives)
│   │   │   ├── Badge.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Button.tsx
│   │   │   ├── Pill.tsx
│   │   │   ├── Dropdown.tsx
│   │   │   ├── Skeleton.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   └── Sparkline.tsx
│   │   ├── dashboard/
│   │   │   ├── KPICard.tsx
│   │   │   ├── ScenarioSwitcher.tsx
│   │   │   ├── SensorChart.tsx
│   │   │   └── AlertFeed.tsx
│   │   ├── radius/
│   │   │   ├── RadiusMap.tsx
│   │   │   ├── RadiusCard.tsx
│   │   │   ├── WhyCard.tsx
│   │   │   └── NearbyList.tsx
│   │   ├── fault/
│   │   │   ├── FaultCard.tsx
│   │   │   ├── DTCSearch.tsx
│   │   │   └── CategoryGrid.tsx
│   │   ├── history/
│   │   │   ├── FilterBar.tsx
│   │   │   ├── SummaryTiles.tsx
│   │   │   └── ProblemsTable.tsx
│   │   └── reports/
│   │       ├── ReportTypeCard.tsx
│   │       └── ReportPreview.tsx
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── Radius.tsx
│   │   ├── Fault.tsx
│   │   ├── History.tsx
│   │   ├── Reports.tsx
│   │   └── Splash.tsx
│   ├── core/
│   │   ├── simulator.ts         (sensor data generator per scenario)
│   │   ├── anomaly.ts           (threshold + z-score detection)
│   │   ├── radius.ts            (safe drive radius with direction fix)
│   │   ├── session.ts           (in-memory event log)
│   │   ├── reports.ts           (CSV + PDF generation)
│   │   └── types.ts             (shared TS types)
│   ├── data/
│   │   ├── dtc-database.json    (50+ codes with plain-English content)
│   │   ├── thresholds.json
│   │   ├── scenarios.json
│   │   └── nearby-places.json   (demo mechanics/petrol/parking near NUML)
│   ├── store/
│   │   └── useSimulation.ts     (Zustand store)
│   ├── hooks/
│   │   ├── useBreakpoint.ts
│   │   └── useViewMode.ts
│   └── styles/
│       └── tokens.css           (CSS variables for the design system)
├── tests/
│   ├── anomaly.test.ts
│   └── radius.test.ts
├── index.html
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── vite.config.ts
├── BRIEF.md                     (this file)
├── DESIGN_SYSTEM.md
└── SRS_v1_1.docx
```

---

## 17. QUALITY BARS (NON-NEGOTIABLE)

For every component and screen Claude Code builds:

- ✅ TypeScript strict — no `any`, every prop typed
- ✅ Responsive — must work at desktop (1440px), LCD (1024px landscape), mobile (375px)
- ✅ Keyboard accessible — tab order correct, focus rings visible
- ✅ All interactive elements have hover/active/disabled states
- ✅ No orphaned/dead UI — every button does something, no "coming soon"
- ✅ Loading and empty states implemented
- ✅ Animations smooth — no janky layout shifts
- ✅ No console errors on any screen
- ✅ Dark text on light backgrounds meets WCAG AA contrast

If any of the above fail, the component is not done.

---

## 18. BUILD ORDER FOR CLAUDE CODE (DEPENDENCY-ORDERED)

Execute in this exact order. Do NOT start the next step until the previous is working and verified.

**Phase 1 — Foundation (~90 min)**
1. Vite + React + TypeScript project scaffold
2. TailwindCSS config with design tokens from Section 7
3. Install all dependencies (Framer Motion, Zustand, Recharts, React Leaflet, react-pdf, Lucide)
4. Font loading (Inter + JetBrains Mono)
5. CSS variables + base styles in `tokens.css`
6. Logo component (both variants)
7. Splash screen
8. Router + base layout shell (Sidebar + Header + outlet)

**Phase 2 — Core Engine (~90 min)**
9. `core/types.ts` — all shared TypeScript types
10. `data/thresholds.json` + `data/scenarios.json` + `data/dtc-database.json` (50+ codes)
11. `core/simulator.ts` — deterministic sensor generator for all 5 scenarios
12. `core/anomaly.ts` — threshold + z-score detection with corrected logic
13. `core/radius.ts` — safe drive radius with direction fix
14. `core/session.ts` — in-memory anomaly log
15. `store/useSimulation.ts` — Zustand store wiring it all together
16. Unit tests for anomaly and radius (Vitest)

**Phase 3 — Reusable UI primitives (~45 min)**
17. Badge, Card, Button, Pill, Dropdown, Skeleton, EmptyState, Sparkline

**Phase 4 — Dashboard screen (~90 min)**
18. KPICard with hover + critical pulse animation
19. ScenarioSwitcher with sliding pill animation
20. SensorChart with time range toggle
21. AlertFeed with slide-in animation
22. Full Dashboard page assembly

**Phase 5 — Radius screen (~60 min)**
23. RadiusMap with Leaflet, markers, popups
24. RadiusCard, WhyCard, NearbyList
25. Full Radius page assembly + bundled OSM tiles for demo area

**Phase 6 — Fault Explainer screen (~45 min)**
26. FaultCard (fully expanded with all sections)
27. DTCSearch with live filter
28. CategoryGrid
29. Full Fault page assembly

**Phase 7 — History + Reports (~60 min)**
30. FilterBar, SummaryTiles, ProblemsTable with expand rows
31. History page
32. ReportTypeCard, ReportPreview
33. CSV export function
34. PDF generation function
35. Reports page

**Phase 8 — Responsive views (~60 min)**
36. `useBreakpoint` + `useViewMode` hooks
37. BottomNav component for LCD and Mobile
38. ViewSwitcher in header
39. Responsive adjustments for all 5 screens across 3 breakpoints

**Phase 9 — Polish & QA (~45 min)**
40. Notifications dropdown, User dropdown, Settings dropdown
41. All loading skeletons and empty states
42. Framer Motion page transitions
43. Full end-to-end demo rehearsal — run all 5 scenarios, all 3 views
44. Fix any issues found

---

## 19. HOW CLAUDE CODE SHOULD WORK

- Build phase-by-phase. Do not jump ahead.
- After each phase, run `npm run dev`, open in browser, verify it works, and describe what's visible.
- Commit after every phase with a clear message.
- Use TodoWrite to track phases and mark them complete as you go.
- If any step is ambiguous, ask ONE clarifying question; do not assume.
- If you cannot complete a feature to the quality bar in Section 17, say so and propose a scope cut — do NOT ship broken.

---

## 20. HOW TO VERIFY COMPLETION

The build is "done" when:
- All 5 screens render correctly on Desktop, LCD, and Mobile views
- All 5 scenarios can be switched and produce correct sensor behavior
- Safe Drive Radius shows a non-zero value during Coolant Overheat scenario
- Fault Explainer shows P0217 with full plain-English content during Coolant Overheat
- History records at least 5 anomalies during a 2-minute demo run
- CSV and PDF both download valid files
- All animations play smoothly, no jank, no console errors
- Splash screen appears on first load

END OF BRIEF.
