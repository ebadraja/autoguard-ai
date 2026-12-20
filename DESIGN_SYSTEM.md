# AutoGuard AI — Design System Reference

> Locked specification. All components must conform.

## 1. Brand

- **Name:** AutoGuard AI
- **Tagline:** Vehicle Health Intelligence
- **Personality:** Premium automotive, calm authority, trustworthy, quietly technical. Think Tesla service screen meets Linear's clarity. Never playful, never alarmist.

## 2. Color Tokens (use CSS variables)

```css
:root {
  /* Brand */
  --color-navy:         #0D1B2A;
  --color-navy-soft:    #1B2838;
  --color-accent:       #1565C0;
  --color-accent-hi:    #4FA8E8;
  --color-teal:         #0097A7;

  /* Surfaces */
  --color-bg:           #FFFFFF;
  --color-bg-alt:       #F8F9FB;
  --color-surface:      #FFFFFF;
  --color-border:       #E5E7EB;
  --color-border-strong:#CBD5E1;

  /* Text */
  --color-text:         #0D1B2A;
  --color-text-muted:   #6B7280;
  --color-text-faint:   #4B5563;  /* faint text, AA compliant */
  --color-decor-faint:  #9CA3AF;  /* decorative elements only, never text */
  --color-text-inverse: #FFFFFF;

  /* Status: All Good (green) */
  --color-good-bg:      #E8F5E9;
  --color-good-fg:      #2E7D32;
  --color-good-border:  #A5D6A7;

  /* Status: Watch Out (amber) */
  --color-warn-bg:      #FFF8E1;
  --color-warn-fg:      #F57F17;  /* icons and accents only, never text */
  --color-warn-text:    #B45309;  /* amber text, AA compliant on warn-bg */
  --color-warn-border:  #FFD54F;

  /* Status: Stop Now (red) */
  --color-crit-bg:      #FFEBEE;
  --color-crit-fg:      #C62828;
  --color-crit-border:  #EF9A9A;

  /* Effects */
  --shadow-sm:  0 1px 2px rgba(13,27,42,0.05);
  --shadow-md:  0 4px 12px rgba(13,27,42,0.08);
  --shadow-lg:  0 12px 32px rgba(13,27,42,0.12);
  --shadow-xl:  0 24px 64px rgba(13,27,42,0.18);
  --shadow-crit:0 0 0 2px rgba(198,40,40,0.2), 0 0 24px rgba(198,40,40,0.3);

  /* Radii */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 999px;
}
```

## 3. Typography

- **Sans:** Inter — weights 400, 500, 600, 700, 800
- **Mono:** JetBrains Mono — weight 500 only

| Token | Size / Weight / LH / Tracking |
|---|---|
| display | 32px / 700 / 1.1 / -0.02em |
| h1 | 24px / 700 / 1.2 / -0.01em |
| h2 | 20px / 600 / 1.3 / -0.01em |
| h3 | 16px / 600 / 1.4 / 0 |
| body | 14px / 400 / 1.5 / 0 |
| small | 12px / 500 / 1.4 / 0 |
| label | 11px / 600 / 1.3 / 0.04em / UPPERCASE |
| kpi | 28px / 700 / 1 / -0.02em |
| kpi-lcd | 36px / 800 / 1 / -0.03em |
| mono | 13px / 500 / 1.4 / 0 (JetBrains Mono) |

## 4. Breakpoints

| Name | Range | Layout Mode |
|---|---|---|
| `mobile` | 0–767px, or any portrait | Portrait, bottom tab bar |
| `lcd` | 768–1439px landscape | Car LCD, bottom nav + large tap targets |
| `desktop` | ≥1440px | Sidebar + main content |

Use the `useBreakpoint` hook. Also support a manual `useViewMode` override via header switcher for demo purposes.

## 5. Components Reference

### Badge
- Variants: `good` / `warn` / `crit` / `neutral`
- Shape: rounded-pill with dot prefix
- Sizes: `sm` (18px tall), `md` (22px tall)
- Crit variant has a pulsing dot animation

### Card
- Padding: 20px (desktop) / 24px (LCD) / 16px (mobile)
- Border radius: `--radius-md`
- Background: `--color-surface`
- Border: 1px solid `--color-border`
- Hover: lift 2px + shadow bump, accent border

### Button
- Variants: `primary` (accent fill, white text), `secondary` (navy border, navy text), `ghost` (no border, hover tint), `danger` (crit fill)
- Sizes: `sm` (32h), `md` (40h), `lg` (48h — default on LCD)
- Press animation: scale 0.97 for 80ms
- Disabled: opacity 0.4, no interaction

### Pill
- For status labels and category chips
- Fully rounded, small padding
- Icon prefix supported

### Dropdown
- Opens with 180ms fade + 4px slide-down
- Backdrop dismiss
- Max height 400px with internal scroll

### Skeleton
- Shimmer animation: linear gradient sweep, 1.4s loop
- Same dimensions as the component it replaces

### EmptyState
- Centered illustration (160px line-art SVG)
- Title (h2) + description (body muted)
- Optional CTA button

### Sparkline
- SVG, no library — custom path renderer
- Smoothed via Catmull-Rom spline
- Color by severity of the current reading

## 6. Motion Specification

| Interaction | Duration | Easing | Notes |
|---|---|---|---|
| Page transition | 320ms | out-expo | fade + 8px slide up |
| Modal/overlay | 240ms | out-expo | fade + scale 0.98 → 1 |
| Card hover | 180ms | out-quart | lift + shadow |
| Button press | 80ms | out-quart | scale 0.97 |
| Value change | 400ms | spring(stiffness:300,damping:20) | KPI number morph |
| Critical pulse | 1.6s loop | in-out-sine | opacity + glow |
| Scenario switch | 300ms | out-expo | pill morph |
| Alert enter | 420ms | out-back | slide right + fade |
| Splash logo | 400ms | out-back | scale 0.9 → 1 |

All transitions use `transform` and `opacity` only — never animate layout properties.

## 7. Iconography

- Library: Lucide React only, no mixing
- Stroke width: 2 (default), 2.5 for small (16px) icons
- Size standard: 16 / 20 / 24 / 32 px
- Color: inherit from text color or explicit status color

## 8. Charts (Recharts)

- Line stroke width: 2px
- Point markers: hidden by default, show on hover
- Grid: subtle `--color-border` dashed lines, horizontal only
- Axis labels: `small` token, `--color-text-faint`
- Severity bands: filled rectangles behind the line (green safe, red danger zones) at 0.08 opacity
- Anomaly markers: filled circle in `--color-crit-fg`, 6px diameter

## 9. Map (Leaflet)

- Tile source: self-hosted cached OSM tiles for the demo radius area around NUML Islamabad
- Map container: 8px rounded corners, 1px border
- Center pin: custom SVG, navy drop pin with white dot
- Radius circle: `--color-crit-fg` at 0.12 fill + 2px stroke at 0.6 opacity
- Markers: custom SVG per type (wrench, fuel, parking) in brand colors
- Popup: white card style matching the design system (not Leaflet default)

## 10. Accessibility

- Minimum tap target: 44×44 (mobile), 48×48 (LCD)
- Focus ring: 2px `--color-accent-hi`, 4px offset
- Color contrast: AA minimum on all text
- Motion: respect `prefers-reduced-motion` — disable pulse and non-essential animations
- Keyboard: all interactive elements reachable via Tab, Enter to activate, Esc to close overlays

## 11. Do Not

- Do not use gradients beyond the splash background and logo
- Do not use purple, pink, or any color outside the palette
- Do not use emoji in UI text (OK in content/data strings like plain-English descriptions)
- Do not use shadow-xl except on splash and modal overlays
- Do not use italic text
- Do not use more than 2 font sizes in a single component
- Do not animate color transitions (use severity swap, don't interpolate)

END.
