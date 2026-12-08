---
name: secured.cat Dashboard
description: Near-black plum-tinted operations console with restrained rose-pink accents, fine plum-gray rules, and a narrow icon-only left rail.
colors:
  plum-black-canvas: "#09070B"
  rail-ink: "#0C0910"
  plum-charcoal: "#100D14"
  plum-charcoal-hover: "#15111B"
  plum-subtle: "rgba(190, 145, 190, 0.06)"
  plum-elevated: "rgba(190, 145, 190, 0.10)"
  plum-rail-hover: "rgba(190, 145, 190, 0.08)"
  plum-rule: "rgba(190, 145, 190, 0.18)"
  plum-rule-subtle: "rgba(190, 145, 190, 0.10)"
  plum-rule-rail: "rgba(190, 145, 190, 0.16)"
  rose-pink: "#F06BCB"
  rose-pink-hover: "#F584D7"
  rose-blush: "#F4B6E1"
  rose-subtle: "rgba(240, 107, 203, 0.12)"
  rose-rail-active: "rgba(240, 107, 203, 0.14)"
  rose-border: "rgba(240, 107, 203, 0.40)"
  rose-glow: "rgba(240, 107, 203, 0.22)"
  violet-glow: "rgba(168, 85, 247, 0.16)"
  soft-white: "#F6F3F8"
  lavender-gray: "#A496AE"
  muted-plum: "#8D7E99"
  emerald-verified: "#34d399"
  amber-warning: "#fbbf24"
  coral-danger: "#f87171"
  sky-info: "#38bdf8"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.55rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.55rem"
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: "-0.025em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.05em"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.84rem"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0em"
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "14px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.rose-pink}"
    textColor: "{colors.plum-black-canvas}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  button-primary-hover:
    backgroundColor: "{colors.rose-pink-hover}"
    textColor: "{colors.plum-black-canvas}"
  button-secondary:
    backgroundColor: "rgba(255, 255, 255, 0.05)"
    textColor: "{colors.soft-white}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  card-surface:
    backgroundColor: "{colors.plum-charcoal}"
    textColor: "{colors.soft-white}"
    rounded: "{rounded.md}"
    padding: "18px"
  input-field:
    backgroundColor: "{colors.rail-ink}"
    textColor: "{colors.soft-white}"
    rounded: "{rounded.sm}"
    padding: "9px 12px"
  rail-nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.lavender-gray}"
    rounded: "{rounded.sm}"
    width: "42px"
    height: "42px"
  rail-nav-item-active:
    backgroundColor: "{colors.rose-rail-active}"
    textColor: "{colors.rose-pink}"
    rounded: "{rounded.sm}"
    width: "42px"
    height: "42px"
  segmented-control-active:
    backgroundColor: "{colors.rose-pink}"
    textColor: "{colors.plum-black-canvas}"
    rounded: "{rounded.xs}"
    padding: "4px 10px"
  preset-tile-selected:
    backgroundColor: "{colors.rose-subtle}"
    textColor: "{colors.soft-white}"
    rounded: "{rounded.sm}"
    padding: "10px 12px"
  status-badge-success:
    backgroundColor: "rgba(52, 211, 153, 0.13)"
    textColor: "{colors.emerald-verified}"
    rounded: "{rounded.xs}"
    padding: "2px 8px"
---

# Design System: secured.cat Dashboard

## Overview

**Creative North Star: "The Plum-Black Operations Console"**

`secured.cat` is a restrained dark-mode operations console built for high-frequency account securing, live OTP triage, and Discord bot fleet management. Rather than heavy glassmorphism or saturated neon gradients, it anchors the workspace on a near-black plum-tinted canvas (`#09070B`), structured with `#100D14` plum-charcoal cards and fine plum-gray rules (`rgba(190, 145, 190, 0.18)`).

A narrow `68px` icon-only left rail (`#0C0910`) keeps navigation effortless and leaves maximum horizontal room for dense data grids, ruled KPI strips, and split-panel charts. Interactive focus and primary metrics use a restrained rose-pink accent (`#F06BCB`) paired with soft blush (`#F4B6E1`) and a subtle pink-violet bottom wash (`horizon` default).

**Key Characteristics:**
- Near-black plum-tinted canvas (`#09070B`) with `#100D14` cards and `#0C0910` rail/input surfaces
- Fine plum-gray hairline rules (`rgba(190, 145, 190, 0.18)`) separating KPI cells and split panels
- Restrained rose-pink primary accent (`#F06BCB`) with user-selectable theme presets (Rose, Mauve, Ember, Green, Lime)
- Narrow `68px` icon-only sticky left rail on desktop, collapsing to a compact top bar and drawer below `820px`
- Tabular numerals (`font-variant-numeric: tabular-nums`) across every KPI value, table cell, timer, and monospace credential

## Colors

The palette pairs deep plum-black surfaces with soft white ink and a single vivid rose-pink accent that can be swapped via `data-accent` presets in Settings.

### Primary
- **Rose Pink** (`#F06BCB`): Primary CTA fills, active navigation icons, primary KPI callout (`Accounts secured`), active tabs, focus rings, and chart area stroke.
- **Rose Pink Hover** (`#F584D7`): Hover fill for primary buttons.
- **Rose Blush** (`#F4B6E1`): High-contrast rose text on subtle rose backgrounds, avatar initials, plan prices, and active TOC links.
- **Rose Subtle** (`rgba(240, 107, 203, 0.12)`): Hover/active fills for preset buttons, icon tiles, and active row highlights.
- **Rose Glow** (`rgba(240, 107, 203, 0.22)`) & **Violet Glow** (`rgba(168, 85, 247, 0.16)`): Subtle bottom horizon radial wash and restrained button/tile glow.

### Secondary
- **Emerald Verified** (`#34d399`): Online status dots, active bot slot badges, and completed wizard steps.
- **Amber Warning** (`#fbbf24`): Warning badges and Hypixel MVP++ rank accents.
- **Coral Danger** (`#f87171`): Disconnected states, error banners, and destructive buttons.
- **Sky Info** (`#38bdf8`): Informational badges and shared-link indicators.

### Neutral
- **Plum-Black Canvas** (`#09070B`): Root page background (`--bg-main`) and primary button ink (`--primary-ink`).
- **Rail Ink** (`#0C0910`): Sticky left rail (`--bg-rail`) and form input background (`--bg-input`).
- **Plum Charcoal** (`#100D14`): Card and container surface (`--bg-card`), stepping to `#15111B` (`--bg-card-hover`).
- **Soft White** (`#F6F3F8`): Primary headings, KPI numerals, and body copy.
- **Lavender Gray** (`#A496AE`): Secondary descriptions, inactive rail icons, and info keys.
- **Muted Plum** (`#8D7E99`): Captions, empty-state subtitles, and micro-labels.
- **Plum Rule** (`rgba(190, 145, 190, 0.18)`): Standard 1px borders, KPI cell dividers, and split-panel rules; `rgba(190, 145, 190, 0.10)` for subtle inner row dividers.

### Named Rules
**The Restrained Accent Rule.** Rose Pink (`#F06BCB`) is reserved for primary actions, active navigation state, focus outlines, and the lead KPI numeral; cards and rails remain neutral plum-black so operational data stays calm.
**The Hairline Rule.** Adjacent data cells (the 5-cell KPI strip, 60/40 cadence split, and 3-column summary strip) are divided by `1px solid rgba(190, 145, 190, 0.18)` rather than separate floating card gaps.

## Typography

**Display & Body Font:** System UI stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`) with zero external font imports.
**Mono Font:** System monospace (`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`).

**Character:** Crisp, high-legibility system sans-serif tuned with tight negative tracking on headings and strict `tabular-nums` alignment on all numeric readouts.

### Hierarchy
- **Display / KPI** (`700`, `1.55rem`, line-height `1.15`, `-0.02em`): Primary KPI strip numerals (`.sc-kpi-value`).
- **Headline** (`700`, `1.55rem`, line-height `1.18`, `-0.025em`): View-level page titles (`.sc-page-title`).
- **Title** (`600`, `1rem`, line-height `1.3`, `-0.015em`): Card titles, split-panel headings, and settings section titles.
- **Body** (`400`, `1rem`, line-height `1.5`): Standard UI copy, descriptions, and form controls (`0.84rem`–`0.86rem` in dense panels).
- **Label** (`600`, `0.7rem`–`0.72rem`, uppercase, letter-spacing `0.05em`–`0.06em`): KPI strip labels, micro-labels, and table column headers.
- **Mono** (`600`, `0.78rem`–`0.84rem`): Account UIDs, credentials, code badges, chart axis labels, and API paths.

### Named Rules
**The Tabular Numerals Rule.** Every KPI value, stat counter, leaderboard score, table cell, and timer enforces `font-variant-numeric: tabular-nums` so live updates never jitter horizontally.

## Layout

The application shell pairs a sticky `68px` vertical icon rail on the left with a flexible main workspace (`max-width: 1440px`, `24px` padding) stacked in `18px` vertical gaps (`.sc-page`).

- **Overview Grid:** Opens with a ruled header (`14px` bottom padding, `1px` bottom border), followed by a 5-column KPI strip (`repeat(5, minmax(0, 1fr))`), a 60/40 split card (`3fr 2fr`) for `Secure cadence` and `Reclaimed`, a 3-column summary strip (`repeat(3, minmax(0, 1fr))`), and a full-width `Your bots` panel.
- **Settings Stack:** Vertical stack (`14px` gap) with underline tabs (`Account`, `Sessions`, `API Keys`, `Appearance`) and responsive preset grids (`repeat(auto-fill, minmax(170px, 1fr))`, `10px` gap).
- **Responsive Breakpoints:**
  - `<= 1120px`: KPI strip wraps to 3 columns; 60/40 split and inspector grids collapse to 1 column with horizontal dividers.
  - `<= 820px`: Left rail hides; a sticky compact mobile header (`sc-mobile-bar`) and collapsible drawer (`sc-mobile-drawer`) appear; workspace padding drops to `14px`; KPI strip wraps to 2 columns; 3-column summary strip stacks to 1 column.

## Elevation & Depth

Surfaces rely on flat tonal separation (`#09070B` canvas vs. `#0C0910` rail/inputs vs. `#100D14` opaque cards) and `1px` plum-gray borders, without card backdrop blurs or resting card shadows. Hovering a `.sc-card` reveals a subtle radial pointer sheen (`360px circle at var(--mx) var(--my)`), and status indicators use crisp `3px` subtle rings (`0 0 0 3px var(--success-subtle)`).

### Shadow Vocabulary
- **Shadow SM** (`0 2px 8px rgba(0, 0, 0, 0.28)`): Available token for lightweight elevated surfaces.
- **Shadow MD** (`0 8px 24px rgba(0, 0, 0, 0.42)`): Rail hover tooltips and toast notifications.
- **Shadow LG** (`0 16px 40px rgba(0, 0, 0, 0.56)`): Modals, command palette (`⌘K`), and sticky bulk-action bars.

### Named Rules
**The Tonal Separation Rule.** Elevation is established by stepping from `#09070B` to `#100D14` with `1px` plum-gray borders; cards are flat and opaque at rest without drop shadows or glow halos.

## Shapes

The geometry uses crisp, moderately rounded rectangles across the entire interface:
- **4px (`--radius-xs`)**: Badges, code pills, copy buttons, and info-row hover highlights.
- **8px (`--radius-sm`)**: Primary/secondary buttons, form inputs, segmented controls, preset buttons, and icon tiles.
- **12px (`--radius-md`)**: Cards, tables, modals, and command palette containers (`10px` on `42px x 42px` rail nav buttons).
- **9999px (`--radius-full`)**: Status dots, color swatches, and notification badges.

## Components

### Buttons
- **Shape:** Gently rounded (`8px` radius).
- **Primary:** `#F06BCB` fill with `#09070B` ink and `8px 14px` padding (`6px 11px` for `.btn-sm`).
- **Hover / Focus:** Shifts to `#F584D7` with `-1px` vertical lift; `:focus-visible` shows a `2px solid #F06BCB` outline with `2px` offset.
- **Secondary:** `rgba(255, 255, 255, 0.05)` fill, `#F6F3F8` text, `1px solid rgba(190, 145, 190, 0.18)` border.

### Segmented Controls & Tabs
- **Segmented Control (`.sc-segmented`):** `3px` padded track with `1px` border and `8px` radius; active segment uses `#F06BCB` fill and `#09070B` ink (`5px` radius).
- **Section Tabs (`.sc-tabs`):** Bottom-bordered tab strip; active tab highlights text and `2px` bottom indicator in `#F06BCB`.

### Cards / Containers
- **Corner Style:** `12px` radius (`--radius-md`).
- **Background:** Opaque `#100D14` (`--bg-card`), stepping to `#15111B` (`--bg-card-hover`) on KPI cell hover.
- **Shadow Strategy:** Flat at rest (no card shadow or backdrop blur); interactive tile hover shifts border to `rgba(240, 107, 203, 0.40)` with `-2px` lift.
- **Border:** `1px solid rgba(190, 145, 190, 0.18)`.
- **Internal Padding:** `18px` standard (`18px 20px` for KPI cells, `20px` for split panels).

### Inputs / Fields
- **Style:** `#0C0910` background, `1px solid rgba(190, 145, 190, 0.18)` border, `8px` radius, `9px 12px` padding.
- **Focus:** Border shifts to `#F06BCB` with `0 0 0 3px rgba(240, 107, 203, 0.12)` focus ring.

### Navigation
- **Desktop Left Rail (`.sc-sidebar`):** `68px` wide sticky `#0C0910` rail with `32px` brand logo, `42px x 42px` icon-only nav buttons (`10px` radius), hover tooltips (`#14101A`), active state (`rgba(240, 107, 203, 0.14)` fill, `rgba(240, 107, 203, 0.40)` border, `#F06BCB` icon), and bottom profile avatar with green online indicator.
- **Mobile (`<= 820px`):** Replaced by a sticky `sc-mobile-bar` and collapsible `sc-mobile-drawer`.

### Appearance Preset Tiles
- **Accent & Background Presets (`.sc-preset-btn`):** `10px 12px` padded tiles (`8px` radius) with a `16px` circular color swatch or `24px x 16px` background miniature preview; selected state applies `rgba(240, 107, 203, 0.12)` background and `#F06BCB` border.

## Do's and Don'ts

### Do:
- **Do** use `#09070B` for the canvas, `#0C0910` for the rail/inputs, and `#100D14` for cards with `1px solid rgba(190, 145, 190, 0.18)` borders.
- **Do** enforce `font-variant-numeric: tabular-nums` on all KPIs, tables, timers, and counters.
- **Do** keep the left rail icon-only at `68px` with `data-tooltip` labels on hover/focus.
- **Do** respect `prefers-reduced-motion: reduce` by disabling background wash animations and hover transforms.

### Don't:
- **Don't** import external web fonts; preserve the system UI and monospace stacks.
- **Don't** replace hairline-divided KPI or summary strips with disconnected floating cards.
- **Don't** apply Rose Pink (`#F06BCB`) as a full-card background; keep it for primary actions, active states, and key metric callouts.
- **Don't** hardcode a single accent color in component styles when `var(--primary)` / `var(--primary-subtle)` / `var(--primary-border)` allow Settings presets (`rose`, `mauve`, `ember`, `green`, `lime`) to propagate.
