---
name: "BistroSoft"
description: "Tactile Neumorphism (Soft UI) design system for a dine-in restaurant management platform."
---

## Overview

**BistroSoft** is a tactile **Neumorphism (Soft UI)** design system crafted for dine-in restaurant managers, hosts, and kitchen leads. Every surface feels sculpted from a single, calm, cool-alabaster slate—buttons rise softly to invite a tap, form inputs press gently into the surface, and active states settle into a recessed channel. The mood is composed, hospitable, and unhurried during peak dinner service.

## Colors

The palette pairs a soft cool-mist Soft UI canvas (`#E7EEFC`) with a warm culinary terracotta primary (`#972B15`) for primary actions, sage green (`#396754`) for available tables and live service indicators, and warm amber (`#794500`) for prep warnings.

- **Primary:** Warm terracotta for primary calls to action, active bottom navigation indicators, and key highlights.
- **Secondary:** Culinary sage for available tables, active menu items, and positive service trends.
- **Tertiary:** Warm saffron-amber for pending kitchen tickets and low-stock alerts.
- **Surface:** Soft cool-mist `#E7EEFC` so both white top-left highlights and cool-slate bottom-right shadows read clearly without harsh borders.

```yaml
colors:
  light:
    primary: "#972B15"
    on-primary: "#FFFFFF"
    primary-container: "#B8432A"
    on-primary-container: "#FFE6E0"
    secondary: "#396754"
    on-secondary: "#FFFFFF"
    secondary-container: "#BBEDD5"
    on-secondary-container: "#204F3D"
    tertiary: "#794500"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDCBE"
    on-tertiary-container: "#4A2800"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#E7EEFC"
    on-background: "#141C26"
    surface: "#E7EEFC"
    surface-dim: "#D3DAE8"
    surface-bright: "#F4F7FE"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EDF2FC"
    surface-container: "#E7EEFC"
    surface-container-high: "#DEE6F5"
    surface-container-highest: "#D5DFEF"
    on-surface: "#141C26"
    surface-variant: "#FCDBD4"
    on-surface-variant: "#575F6A"
    outline: "#707883"
    outline-variant: "#C4CEDF"
    inverse-surface: "#29313B"
    inverse-on-surface: "#E9F1FF"
    inverse-primary: "#FFB4A4"
    shadow: "#A4ACB8"
    scrim: "#000000"
  dark:
    primary: "#FFB4A4"
    on-primary: "#630E00"
    primary-container: "#B8432A"
    on-primary-container: "#FFE6E0"
    secondary: "#A0D1BA"
    on-secondary: "#033828"
    secondary-container: "#204F3D"
    on-secondary-container: "#8FBFA9"
    tertiary: "#FFB871"
    on-tertiary: "#4A2800"
    tertiary-container: "#9B5A00"
    on-tertiary-container: "#FFE6D2"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#141C26"
    on-background: "#DBE3F0"
    surface: "#141C26"
    surface-dim: "#0C141D"
    surface-bright: "#29313B"
    surface-container-lowest: "#070F18"
    surface-container-low: "#18202A"
    surface-container: "#1E2733"
    surface-container-high: "#26303D"
    surface-container-highest: "#2F3A49"
    on-surface: "#DBE3F0"
    surface-variant: "#58413D"
    on-surface-variant: "#ADB5BF"
    outline: "#89919E"
    outline-variant: "#3F4752"
    inverse-surface: "#DBE3F0"
    inverse-on-surface: "#29313B"
    inverse-primary: "#A83820"
    shadow: "#070F18"
    scrim: "#000000"
```

## Typography

**Instrument Serif** brings editorial warmth to restaurant names and page titles, **Instrument Sans** delivers crisp legibility across dense order tables and form controls, and **Source Code Pro** formats prices, table numbers, and timestamps with `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Instrument Serif"
    fontSize: 44px
    fontWeight: 400
    lineHeight: 50px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Instrument Serif"
    fontSize: 34px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Instrument Sans"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop screens use a centered `1200px` max-width 12-column grid with `24px` gutters and `28px` page padding. Mobile screens collapse to a single fluid column with `16px` gutters and `16px` side padding. All authenticated app screens reserve `112px` of bottom padding so content scrolls cleanly above the floating Soft UI bottom navigation bar.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
  dock-clearance: 112px
```

## Elevation & Depth

Neumorphism (Soft UI) replaces harsh drop shadows and hairline borders with dual-directional light and shadow extruded from the same `#E7EEFC` surface:

- **Extruded (Raised Cards, Buttons, Floating Bottom Nav):** Light source from top-left (`-6px -6px 14px rgba(255, 255, 255, 0.85)`) paired with a soft cool-slate shadow on bottom-right (`6px 6px 14px rgba(164, 172, 184, 0.45)`).
- **Pressed / Recessed (Text Inputs, Search Bars, Active Nav Pills, Toggles):** Inner shadow on top-left (`inset 4px 4px 8px rgba(164, 172, 184, 0.45)`) and inner highlight on bottom-right (`inset -4px -4px 8px rgba(255, 255, 255, 0.85)`).
- **Do's and Don'ts:** Do not use sharp `1px` borders to separate raised cards; let the dual shadows define edges. Do not apply `backdrop-blur` or glassmorphism. Keep inner radii smaller than outer container radii.

## Shapes

Generous, pillowy corners reinforce the Soft UI tactile feel. Buttons and navigation pills use `full`, cards and form containers use `lg` (`24px`) or `xl` (`32px`), and inputs use `md` (`18px`).

```yaml
rounded:
  sm: 8px
  DEFAULT: 14px
  md: 18px
  lg: 24px
  xl: 32px
  full: 9999px
```

## Motion & Micro-interaction

Interactions mimic physical switches pressing into soft clay. Buttons subtly depress on `:active` by shifting from extruded to recessed shadows within `100ms`, while panels enter smoothly with a gentle deceleration curve.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, clear, and operational—written for busy restaurant staff ("Table 12 · 4 Guests", "Save Menu Item", "Update Password").
- **Capitalisation:** Title Case for screen headings and primary navigation items (`Dashboard`, `Add Menu`, `Settings`); sentence case for helper text and descriptions.
- **Button labels:** Always use specific verb phrases (`Sign In to Kitchen`, `Publish Menu Item`, `Save Restaurant Settings`).
- **Numbers:** Currency (`$24.50`), table numbers (`T-04`), and times (`12m ago`) always use `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
