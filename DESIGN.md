---
name: secured.cat Dashboard
description: Stealth Plum & Rose 3D Ops console for account securing, live OTP triage, and Discord bot fleet management.
colors:
  rose-pink: "#F06BCB"
  rose-pink-hover: "#F584D7"
  plum-blush: "#F4B6E1"
  rose-subtle: "rgba(240, 107, 203, 0.12)"
  rose-border: "rgba(240, 107, 203, 0.42)"
  rose-glow: "rgba(240, 107, 203, 0.32)"
  violet-glow: "rgba(168, 85, 247, 0.24)"
  emerald-verified: "#34d399"
  amber-warning: "#fbbf24"
  coral-danger: "#f87171"
  cyan-info: "#38bdf8"
  obsidian-ground: "#09090b"
  plum-carbon: "rgba(17, 17, 24, 0.78)"
  plum-carbon-hover: "rgba(25, 24, 34, 0.90)"
  carbon-rail: "rgba(12, 12, 18, 0.88)"
  carbon-input: "rgba(11, 11, 16, 0.85)"
  carbon-modal: "#121119"
  glass-subtle: "rgba(255, 255, 255, 0.045)"
  glass-elevated: "rgba(255, 255, 255, 0.08)"
  ink-primary: "#f4f4f5"
  ink-muted: "#b4b4c0"
  ink-dim: "#9393a1"
  rail-muted: "#a1a1b0"
  edge-ring: "rgba(255, 255, 255, 0.10)"
  edge-subtle: "rgba(255, 255, 255, 0.06)"
typography:
  display:
    fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif"
    fontSize: "1.65rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif"
    fontSize: "1.55rem"
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: "-0.025em"
  title:
    fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "0.72rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.05em"
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.78rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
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
    textColor: "{colors.obsidian-ground}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  button-primary-hover:
    backgroundColor: "{colors.rose-pink-hover}"
    textColor: "{colors.obsidian-ground}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  button-secondary:
    backgroundColor: "{colors.glass-subtle}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  card-panel:
    backgroundColor: "{colors.plum-carbon}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "18px"
  input-field:
    backgroundColor: "{colors.carbon-input}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.sm}"
    padding: "9px 12px"
  badge-tag:
    backgroundColor: "{colors.glass-subtle}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.xs}"
    padding: "2px 8px"
  nav-link:
    backgroundColor: "{colors.carbon-rail}"
    textColor: "{colors.rail-muted}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
  nav-link-active:
    backgroundColor: "{colors.rose-subtle}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
---

# Design System: secured.cat Dashboard

## Overview

**Creative North Star: "Stealth Plum & Rose 3D Ops"**

The **secured.cat** dashboard unifies the brand's landing-page identity with a high-craft dark operations console. A deep obsidian ground sits behind a pointer- and scroll-reactive radial orb field, framing frosted plum-carbon glass panels with 1px top-lip specular highlights and translucent edge rings. Interactive KPI tiles, account cards, method selectors, and plan cards respond to cursor movement with subtle 3D perspective tilt and radial Rose Pink specular sheen.

Operational clarity remains non-negotiable beneath the dimensional craft: metrics enforce tabular numerals across every strip and table, credentials and OTPs sit in monospace copy rows, and Rose Pink (`#F06BCB`) primary actions pair with obsidian `#09090b` ink for crisp >=8:1 legibility. Light-mode paper surfaces and unstyled flat white boxes are rejected in favor of cohesive stealth glass and controlled luminescence.

**Key Characteristics:**
- Deep obsidian ground (`#09090b`) layered beneath a pointer- and scroll-reactive parallax orb backdrop (`#F06BCB` rose and `#A855F7` violet).
- Frosted plum-carbon panels (`rgba(17, 17, 24, 0.78)` with `backdrop-filter: blur(16px)`) bounded by 1px translucent edge rings and top-lip inset highlights.
- Signature Rose Pink (`#F06BCB`) primary accent paired with obsidian `#09090b` ink on filled controls, plus configurable accent and backdrop presets in Settings.
- Pointer-reactive 3D perspective tilt (`perspective(900px)`, max `5.5deg`) and radial hover specular sheen on KPI cells and cards, collapsing cleanly under `prefers-reduced-motion: reduce`.
- Tri-font hierarchy pairing `Plus Jakarta Sans` for display/KPIs, `Inter` for UI copy, and `JetBrains Mono` for credentials, OTPs, and UIDs.

## Colors

A dark obsidian-and-plum glass palette anchored by high-contrast zinc inks and a luminous Rose Pink (`#F06BCB`) brand accent.

### Primary
- **Rose Pink** (`--primary`): Primary action buttons, active segmented pills, active tab underlines, KPI accent numerals, focus outlines, and text selection. Configurable via Settings Appearance presets (`rose`, `mauve`, `ember`, `emerald`, `cobalt`).
- **Rose Pink Hover** (`--primary-hover`): Hover state for primary action buttons.
- **Plum Blush** (`--primary-blush`): Active sub-navigation labels, avatar initials, featured plan prices, and primary badge text.
- **Rose Subtle / Border / Glow** (`--primary-subtle`, `--primary-border`, `--primary-glow`): Active rail item fill, focus ring halos, active row highlights, and ambient button/card glow.

### Secondary
- **Violet Glow** (`--violet-glow`): Lower-left parallax atmospheric orb behind the workspace.
- **Emerald Verified** (`--success`): Verified/secured status badges, live SSE connection dot, and completed stage indicators.
- **Amber Warning** (`--warning`): Pending or warning status badges and amber metric icon tiles.
- **Coral Danger** (`--danger`): Error alerts, disconnected SSE indicator, and destructive action buttons.
- **Cyan Info** (`--info`): Informational badges and cyan metric icon tiles.

### Neutral
- **Obsidian Ground** (`--bg-main`, `--bg-ink`, `--primary-ink`): Base canvas behind the parallax orb layer and high-contrast ink on filled primary, success, and danger buttons.
- **Plum Carbon / Hover** (`--bg-card`, `--bg-card-hover`): Translucent frosted glass panels (`backdrop-filter: blur(16px)`) and elevated hover surfaces.
- **Carbon Rail / Input / Modal** (`--bg-rail`, `--bg-input`, `#121119`): Sticky frosted left navigation rail, dark form inputs, modals, and command palette containers.
- **Glass Subtle / Elevated** (`--bg-subtle`, `--bg-elevated`): Secondary button fills, credential copy boxes, segmented control tracks, and hover highlights.
- **Ink Primary / Muted / Dim / Rail Muted** (`--text-main`, `--text-muted`, `--text-dim`, `--text-rail-muted`): WCAG AA-compliant light zinc text hierarchy on dark obsidian and carbon surfaces.
- **Edge Ring / Edge Subtle** (`--border-color`, `--border-subtle`): 1px translucent hairline dividers around cards, tables, inputs, and rail sections.

### Named Rules
**The Obsidian Ink On Rose Rule.** Filled primary, success, and danger buttons pair luminous accent fills (`#F06BCB`, `#34d399`, `#f87171`) with obsidian `#09090b` text—never white text on bright pink—so primary CTAs always clear WCAG AAA/AA contrast.

**The Specular Glass Rule.** Operational containers use frosted plum-carbon translucency (`rgba(17, 17, 24, 0.78)` with `blur(16px)`) and a 1px top-lip inset highlight (`rgba(255, 255, 255, 0.07)`), never opaque flat boxes or unstyled white surfaces.

## Typography

**Display Font:** `Plus Jakarta Sans` (with `'Inter', sans-serif`)
**Body Font:** `Inter` (with `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`)
**Label/Mono Font:** `JetBrains Mono` (with `ui-monospace, SFMono-Regular, Menlo, monospace`)

**Character:** Geometric, confident display numerals and headings (`Plus Jakarta Sans`) paired with legible grotesque UI copy (`Inter`) and crisp technical monospace (`JetBrains Mono`).

### Hierarchy
- **Display** (`700`, `1.65rem`, `1.15`, `-0.025em`): Primary KPI strip values (`.sc-kpi-value`) and stat callouts.
- **Headline** (`700`, `1.55rem`, `1.18`, `-0.025em`): View-level page titles (`.sc-page-title`).
- **Title** (`600`, `1rem`, `1.3`, `-0.015em`): Card headers, modal titles, and split-panel headings (`.card-title`, `.sc-panel-title`).
- **Body** (`400`, `1rem` base / `0.84rem–0.86rem` UI, `1.5`): Operational descriptions, table cells, and form controls.
- **Label** (`600`, `0.72rem`, `0.05em` uppercase): KPI captions, micro-labels (`.sc-micro-label`), and table column headers.
- **Mono** (`500–700`, `0.72rem–0.82rem`, `1.4`): Account credentials, OTP codes, UIDs, code badges, keyboard shortcuts (`⌘K`), and API docs code blocks.

### Named Rules
**The Tabular Ledger Rule.** Every numeric readout—KPI cells, stat cards, tables, timers, leaderboard positions, and micro-labels—must enforce `font-variant-numeric: tabular-nums` so columns align vertically on scan.

**The Tri-Font Role Rule.** Reserve `Plus Jakarta Sans` for page titles, panel headings, and KPI/stat numerals; keep body copy, navigation, and form controls in `Inter`; isolate credentials, OTPs, UIDs, and code blocks in `JetBrains Mono`.

## Layout

The application uses a fixed-rail + parallax-backdrop + fluid-workspace shell:
- **Atmospheric Backdrop:** Fixed `#sc-bg-layer` (`z-index: 0`) renders three blurred radial orbs (`.sc-orb-rose`, `.sc-orb-violet`, `.sc-orb-deep`) that shift subtly with pointer coordinates (`--px`, `--py`) and scroll depth (`--sy`). Three backdrop presets (`horizon`, `nebula`, `stealth`) are selectable in Settings.
- **Desktop Rail & Topbar:** A sticky `216px floating capsule` (`--rail-width`) frosted carbon left sidebar (collapsing to `60px`) paired with a `54px` (`--topbar-height`) sticky translucent breadcrumb and SSE status topbar.
- **Workspace Container:** `.content-area` centers content up to `1440px` with `24px` padding (`14px` below `820px`), stacking `.sc-page` sections with an `18px` vertical gap.
- **Responsive Grids:** Overview KPIs use a 4-column `.sc-kpi-strip` (`repeat(4, minmax(0, 1fr))` with `12px` gap), collapsing to 2 columns at `<=1120px` and 1 column at `<=820px`. Split panels use `1.4fr 1fr` (`.sc-main-split`) and `1.25fr 1fr` (`.sc-overview-ops-grid`), stacking to `1fr` at `<=1120px`.
- **Mobile Breakpoint (`<=820px`):** Hides the desktop rail and topbar, revealing a sticky frosted `.sc-mobile-bar` and collapsible `.sc-mobile-drawer`.

## Elevation & Depth

Depth is expressed through layered translucent glass, 1px top-lip inset highlights, pointer-reactive 3D perspective tilt, and controlled Rose Pink luminescence rather than opaque drop shadows alone.

### Shadow Vocabulary
- **Resting Glass Panel** (`box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.07)`): Default `.sc-card`, `.card`, and `.sc-kpi-cell`.
- **Interactive Lift / Featured Card** (`box-shadow: 0 12px 30px -6px rgba(0, 0, 0, 0.55), 0 0 22px -6px var(--primary-glow), inset 0 1px 0 rgba(255, 255, 255, 0.10)`): Tilting/hovered 3D cards, featured plans, active method cards, and toast notifications.
- **Overlay / Modal / Command Palette** (`box-shadow: 0 24px 56px -12px rgba(0, 0, 0, 0.72), 0 0 36px -10px var(--primary-glow), inset 0 1px 0 rgba(255, 255, 255, 0.12)`): `.modal-container`, `.sc-cmdk-modal`, and sticky `.sc-bulk-bar`.

### Named Rules
**The Restrained Tilt Rule.** Interactive 3D perspective tilt (`perspective(900px)`, max `5.5deg` via `fx.js`) applies only to discrete KPI tiles and cards—never to whole-page wrappers, data tables, or text inputs—and resets cleanly under `prefers-reduced-motion: reduce`.

## Shapes

Modern rounded geometry with consistent nested radii across controls and glass panels:
- **Micro & Stamp Radius (`4px`):** Stamped `.badge-tag` / `.code-badge` pills, `.sc-cmdk-kbd` keycaps, and `.cred-copy-btn` triggers.
- **Control Radius (`8px`):** All buttons (`.btn`), inputs (`.form-input`, `.form-select`), nav links, segmented tracks, and credential copy rows.
- **Panel Radius (`12px`):** Cards (`.sc-card`, `.card`), KPI tiles (`.sc-kpi-cell`), tables (`.table-wrapper`), modals, and account cards.
- **Large / Pill Radius (`16px` / `9999px`):** Large feature containers, status dots, progress bar tracks, and scrollbars.

## Components

### Buttons
Tactile, spring-transitioned triggers (`8px` radius) with subtle `-1px` hover lift and luminous primary glow.
- **Shape:** Smooth `8px` corners, `600` weight, `0.84rem` (`0.78rem` for `.btn-sm`), `8px 14px` padding (`6px 11px` small).
- **Primary:** Rose Pink (`#F06BCB`) fill with obsidian `#09090b` text and `--primary-glow` shadow.
- **Hover / Focus:** Shifts to `#F584D7` with `-1px` vertical lift on hover; `:focus-visible` renders a `2px solid var(--primary)` outline with `2px` offset.
- **Secondary / Semantic:** Translucent glass fill (`rgba(255, 255, 255, 0.05)`) with `1px solid rgba(255, 255, 255, 0.10)` border, plus solid `--success` and `--danger` variants with `#09090b` ink.

### Status Tags & Code Badges (Chips)
Compact uppercase tags (`4px` radius) for account state, Hypixel ranks, and inline code tokens.
- **Style:** `4px` radius, `2px 8px` padding, `0.72rem` `600` uppercase, `1px` tinted border (`.code-badge` switches to `JetBrains Mono`).
- **State:** Neutral translucent glass by default; semantic `.success`, `.warning`, `.danger`, `.info`, and `.primary` (Plum Blush) tinted fills.

### 3D Glass Cards & KPI Tiles
Frosted plum-carbon containers with theme-reactive radial pointer-tracking specular sheen (`var(--primary-subtle)` in `::after` / `::before`) and optional 3D tilt.
- **Corner Style:** `12px` radius (`--radius-md`).
- **Background:** `rgba(17, 17, 24, 0.78)` with `backdrop-filter: blur(16px)`.
- **Shadow Strategy:** Resting `--shadow-sm` stepping up to `--shadow-md` on tilt/hover.
- **Border:** `1px solid rgba(255, 255, 255, 0.10)` shifting to `var(--primary-border)` on hover/tilt.
- **Internal Padding:** `18px` card body (`14px 18px` headers; `16px 18px` KPI cells).

### Inputs / Fields
Deep carbon single-line and multiline fields with translucent borders and Rose Pink focus halos.
- **Style:** `1px solid rgba(255, 255, 255, 0.10)`, `rgba(11, 11, 16, 0.85)` background, `8px` radius, `9px 12px` padding, `0.86rem` text.
- **Focus:** Border shifts to `var(--primary)` with `box-shadow: 0 0 0 3px var(--primary-subtle)`.
- **Labels:** Placed above fields in `0.78rem` `600` weight (`--text-muted`).

### Navigation
Sticky frosted carbon (`rgba(12, 12, 18, 0.88)`) left rail with grouped sub-links, `⌘K` quick-jump trigger, and profile footer.
- **Style:** `216px floating capsule` rail (`60px` collapsed) with `1px solid rgba(255, 255, 255, 0.08)` right divider and `blur(18px)`.
- **States:** Muted rail text (`#a1a1b0`) shifts to `#f4f4f5` with `2px` spring nudge on hover; active view uses `--bg-rail-active` (`rgba(240, 107, 203, 0.14)`), `--primary-border`, white bold text, and subtle rose glow.
- **Mobile Treatment:** Below `820px`, switches to a sticky frosted `.sc-mobile-bar` and collapsible `.sc-mobile-drawer`.

### 3D KPI Strip & Credential Row (Signature Components)
- **3D KPI Strip (`.sc-kpi-strip`):** A 4-column grid of independent frosted `.sc-kpi-cell` tiles (`12px` gap) that tilt smoothly toward the pointer (`fx.js`), pairing `1.65rem` `Plus Jakarta Sans` tabular numerals with `0.72rem` uppercase labels.
- **Credential Row (`.sc-cred-row`):** Compact `8px`-radius translucent box pairing `JetBrains Mono` credential text with an inline `.cred-copy-btn` that highlights in Plum Blush on hover.

## Do's and Don'ts

### Do:
- **Do** use obsidian `#09090b` for the base ground and frosted plum-carbon (`rgba(17, 17, 24, 0.78)` with `blur(16px)`) for operational panels.
- **Do** pair filled primary (`#F06BCB`), success (`#34d399`), and danger (`#f87171`) buttons with obsidian `#09090b` text for high contrast.
- **Do** apply `font-variant-numeric: tabular-nums` to every metric, table column, timer, and monospace value.
- **Do** keep corners consistent (`4px` stamps, `8px` controls, `12px` panels) and preserve `Plus Jakarta Sans` / `Inter` / `JetBrains Mono` role separation.
- **Do** disable 3D tilt transforms and collapse animation/transition durations under `prefers-reduced-motion: reduce`.

### Don't:
- **Don't** place white text on `#F06BCB` Rose Pink buttons—always use `#09090b` ink.
- **Don't** apply 3D tilt transforms to data tables, form inputs, or full-page containers.
- **Don't** reintroduce light-mode warm-paper surfaces or opaque unstyled boxes into the dark glass console.
- **Don't** use non-tabular proportional numerals in KPI strips, tables, or live counters.
