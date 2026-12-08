---
name: secured.cat Dashboard
description: Swiss Timetable Dispatch operations console for account securing, live OTP triage, and Discord bot fleet management.
colors:
  signal-vermilion: "#c93122"
  signal-vermilion-hover: "#ab2619"
  signal-vermilion-subtle: "rgba(201, 49, 34, 0.09)"
  signal-vermilion-border: "rgba(201, 49, 34, 0.35)"
  deep-teal: "#0f766e"
  archival-amber: "#92400e"
  critical-crimson: "#b91c1c"
  spec-cobalt: "#1d4ed8"
  warm-paper: "#f4f3ef"
  crisp-panel: "#ffffff"
  warm-hover: "#faf9f6"
  parchment-subtle: "#edeae2"
  parchment-elevated: "#e6e2d8"
  deep-ink: "#111315"
  rail-hover: "#1b1e22"
  rail-active: "#23272c"
  ink-muted: "#4b5058"
  ink-dim: "#6b7280"
  rail-muted: "#9ca3af"
  hairline-rule: "#dedbd3"
  hairline-subtle: "#ebe8e0"
  hairline-strong: "#c5c0b4"
typography:
  display:
    fontFamily: "'Public Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "1.55rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "'Public Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "1.45rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "'Public Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "0.96rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "'Public Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "'Public Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "0.68rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.06em"
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.78rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  xs: "3px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "14px"
  lg: "18px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.signal-vermilion}"
    textColor: "{colors.crisp-panel}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  button-primary-hover:
    backgroundColor: "{colors.signal-vermilion-hover}"
    textColor: "{colors.crisp-panel}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  button-secondary:
    backgroundColor: "{colors.crisp-panel}"
    textColor: "{colors.deep-ink}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  card-panel:
    backgroundColor: "{colors.crisp-panel}"
    textColor: "{colors.deep-ink}"
    rounded: "{rounded.md}"
    padding: "18px"
  input-field:
    backgroundColor: "{colors.crisp-panel}"
    textColor: "{colors.deep-ink}"
    rounded: "{rounded.sm}"
    padding: "8px 11px"
  badge-tag:
    backgroundColor: "{colors.parchment-subtle}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.xs}"
    padding: "2px 7px"
  nav-link:
    backgroundColor: "{colors.deep-ink}"
    textColor: "{colors.rail-muted}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
  nav-link-active:
    backgroundColor: "{colors.signal-vermilion}"
    textColor: "{colors.crisp-panel}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
---

# Design System: secured.cat Dashboard

## Overview

**Creative North Star: "Swiss Timetable Dispatch"**

The **secured.cat** dashboard is built as a high-clarity operational ledger rather than a decorative dark-glass console. An uncoated warm-paper workspace frames crisp white operational panels divided by 1px hairline rules, anchored by a high-contrast deep-ink left navigation rail. Every account hit, live webmail OTP, and Discord bot status is structured to read in a single horizontal scan.

Density is purposeful and calm: metrics sit in ruled horizontal strips, credentials and SSIDs are isolated in monospace rows with immediate copy affordances, and status is stamped cleanly with restrained signal color. Decorative glows, ambient orbs, gradient chrome, and greeting banners are explicitly rejected in favor of honest, immediate system feedback.

**Key Characteristics:**
- Uncoated warm-paper workspace (`#f4f3ef`) paired with a sticky deep-ink navigation rail (`#111315`).
- Crisp white panels (`#ffffff`) separated by 1px hairline rules (`#dedbd3`) instead of heavy drop shadows.
- Restrained signal vermilion (`#c93122`) reserved for primary actions, active rail state, and critical indicators.
- Strict tabular numerals (`tabular-nums`) across all KPI strips, tables, timers, and credential columns.
- Dual-font pairing of `Public Sans` for interface hierarchy and `JetBrains Mono` for credentials, OTPs, and stamped tags.

## Colors

A high-contrast paper-and-ink palette where neutral surfaces carry the structure and a single WCAG AA-verified Signal Vermilion (`#c93122`) directs action.

### Primary
- **Signal Vermilion** (`--primary`): Primary action buttons, active navigation rail item, active tab underline, and primary KPI emphasis. Also configurable via Settings Appearance presets (`teal`, `cobalt`, `ochre`, `ink`).
- **Signal Vermilion Hover** (`--primary-hover`): Hover state for primary buttons and active interactive controls.
- **Signal Vermilion Subtle** (`--primary-subtle`): Focus ring halo, active email row tint, and active method/preset card fill.
- **Signal Vermilion Border** (`--primary-border`): Active icon tile and selected preset card border.

### Secondary
- **Deep Teal** (`--success`): Verified/secured account badges, live SSE connection dot, and completed stage indicators.
- **Archival Amber** (`--warning`): Pending or warning status badges and amber metric icon tiles.
- **Critical Crimson** (`--danger`): Error alerts, disconnected SSE indicator, and destructive action buttons.
- **Spec Cobalt** (`--info`): Informational badges and cobalt metric icon tiles.

### Neutral
- **Warm Paper** (`--bg-main`): Main workspace ground behind all cards and ruled strips. (Configurable to Warm Stone or Night Slate in Settings.)
- **Crisp Panel** (`--bg-card`, `--bg-input`): Elevated operational cards, tables, topbar, modals, and form inputs.
- **Warm Hover** (`--bg-card-hover`): Subtle row hover state in tables, ledger rows, and card footers.
- **Parchment Subtle** (`--bg-subtle`): Table headers, segmented control tracks, credential rows, and inactive icon tiles.
- **Parchment Elevated** (`--bg-elevated`): Higher-contrast neutral fill for nested controls.
- **Deep Ink** (`--bg-ink`, `--bg-rail`, `--text-main`): Left navigation rail, mobile header bar, toast notifications, sticky bulk-action bar, code blocks, and primary body text.
- **Rail Hover / Rail Active** (`--bg-rail-hover`, `--bg-rail-active`): Hover and secondary active states inside the dark navigation rail.
- **Ink Muted / Ink Dim / Rail Muted** (`--text-muted`, `--text-dim`, `--text-rail-muted`): Secondary copy, micro-labels, table headers, and inactive rail labels.
- **Hairline Rule / Subtle / Strong** (`--border-color`, `--border-subtle`, `--border-strong`): 1px structural rules between panels, table cells, and hoverable inputs.

### Named Rules
**The Signal Scarcity Rule.** Reserve Signal Vermilion exclusively for primary actions, active navigation/tab indicators, and critical emphasis so every red element on the page signals immediate actionability.

**The Paper-and-Rule Rule.** Structural separation comes from warm-paper ground contrast (`#f4f3ef`) against crisp white panels (`#ffffff`) and 1px hairline rules (`#dedbd3`), never from colored gradients or neon borders.

## Typography

**Display Font:** `Public Sans` (with `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`)
**Body Font:** `Public Sans` (with `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`)
**Label/Mono Font:** `JetBrains Mono` (with `ui-monospace, SFMono-Regular, Menlo, monospace`)

**Character:** Utilitarian Swiss grotesque clarity paired with crisp technical monospace for machine-readable tokens.

### Hierarchy
- **Display** (`700`, `1.55rem`, `1.15`, `-0.02em`): Primary KPI strip values (`.sc-kpi-value`) and stat callouts.
- **Headline** (`700`, `1.45rem`, `1.2`, `-0.02em`): View-level page titles (`.sc-page-title`).
- **Title** (`600`, `0.96rem`, `1.3`, `-0.01em`): Card headers and split-panel titles (`.card-title`, `.sc-panel-title`).
- **Body** (`400`, `1rem` base / `0.84rem–0.86rem` UI, `1.5`): Operational descriptions, table cells, and form controls.
- **Label** (`600`, `0.68rem–0.72rem`, `0.05em–0.06em` uppercase): KPI captions, micro-labels (`.sc-micro-label`), and table column headers.
- **Mono** (`500–700`, `0.7rem–0.82rem`, `1.4`): Account credentials, OTP codes, UUIDs, keyboard shortcuts (`⌘K`), and stamped status tags.

### Named Rules
**The Tabular Ledger Rule.** Every numeric readout—KPI cells, tables, timers, leaderboard positions, code blocks, and micro-labels—must enforce `font-variant-numeric: tabular-nums` so columns align vertically on scan.

**The Mono Credential Rule.** Use `JetBrains Mono` exclusively for credentials, OTP codes, UUIDs, API endpoints, keyboard hints, and uppercase stamped status tags; keep prose and navigation in `Public Sans`.

## Layout

The application uses a fixed-rail + fluid-workspace shell:
- **Desktop Rail & Topbar:** A sticky `224px` (`--rail-width`) deep-ink left sidebar (collapsing to `64px`) paired with a `52px` (`--topbar-height`) sticky white breadcrumb and status topbar.
- **Workspace Container:** `.content-area` centers content up to `1440px` with `24px` padding (`14px` below `820px`), stacking `.sc-page` sections with an `18px` vertical gap.
- **Ruled Grid Grammar:** Overview metrics use a 4-column ruled `.sc-kpi-strip` (`repeat(4, minmax(0, 1fr))`), collapsing to 3 columns at `<=1120px` and 1 column at `<=820px`. Split panels use `1.5fr 1fr` (`.sc-main-split`) and `1.25fr 1fr` (`.sc-overview-ops-grid`), stacking to `1fr` at `<=1120px`.
- **Mobile Breakpoint (`<=820px`):** Hides the desktop rail and topbar, revealing a sticky dark `.sc-mobile-bar` and collapsible `.sc-mobile-drawer`.

## Elevation & Depth

Surfaces are flat-by-default and rely on tonal contrast plus 1px hairline borders rather than heavy elevation. Cards carry only a whisper-light resting shadow (`--shadow-sm`) to separate crisp white panels from warm paper, while modals, command palettes, and floating bulk/toast bars step up to structural overlays (`--shadow-md`, `--shadow-lg`).

### Shadow Vocabulary
- **Resting Panel** (`box-shadow: 0 1px 2px rgba(17, 19, 21, 0.05)`): Default `.sc-card`, `.card`, and active segmented buttons.
- **Floating Bar / Toast** (`box-shadow: 0 6px 20px rgba(17, 19, 21, 0.12)`): Sticky `.sc-bulk-bar` and `.toast-container` notifications.
- **Modal & Command Palette** (`box-shadow: 0 16px 40px rgba(17, 19, 21, 0.18)`): `.modal-container` and `.sc-cmdk-modal` over a `rgba(17, 19, 21, 0.55)` backdrop.

### Named Rules
**The Flat-By-Default Rule.** Operational cards never use large ambient drop shadows or glowing halos; depth is communicated by 1px `#dedbd3` rules and surface contrast.

## Shapes

Sharp, utilitarian Swiss geometry with tightly controlled corner radii:
- **Micro & Stamp Radius (`3px`):** Stamped `.badge-tag` pills, `.sc-cmdk-kbd` keycaps, and segmented button thumbs.
- **Control Radius (`4px`):** All buttons (`.btn`), inputs (`.form-input`, `.form-select`), nav links, credential rows, and toast notifications.
- **Panel Radius (`6px`):** Cards (`.sc-card`, `.card`), tables (`.table-wrapper`), modals, and account cards.
- **Circular Indicators (`50%` / `9999px`):** Status dots (`.sc-sse-dot`, `.sc-status-dot`, `.sc-avatar-online`) and progress bar tracks.

## Components

### Buttons
Compact, high-contrast rectangular triggers (`4px` radius) with `140ms` ease transitions.
- **Shape:** Tightly squared corners (`4px` radius), `600` weight, `0.84rem` (`0.78rem` for `.btn-sm`).
- **Primary:** Signal Vermilion (`#c93122`) fill with crisp white text and `8px 14px` padding (`5px 10px` small).
- **Hover / Focus:** Shifts to `#ab2619` on hover; `:focus-visible` renders a `2px solid var(--primary)` outline with `2px` offset.
- **Secondary / Semantic:** White panel fill with `1px solid #dedbd3` border (hover `#edeae2` / `#c5c0b4`), plus solid `--success` and `--danger` variants.

### Stamped Status Tags (Chips)
Monospace departure-board stamps for account state, Discord link status, and Hypixel ranks.
- **Style:** `3px` radius, `JetBrains Mono` `0.7rem` uppercase `600` weight, `2px 7px` padding, `1px` tinted border.
- **State:** Neutral parchment by default; semantic `.success`, `.warning`, `.danger`, `.info`, and `.primary` tinted fills.

### Cards / Containers
Ruled operational panels with optional divided internal grids.
- **Corner Style:** `6px` radius (`--radius-md`).
- **Background:** Crisp white (`#ffffff`), with `#faf9f6` hover on interactive rows and card footers.
- **Shadow Strategy:** Resting `--shadow-sm` only.
- **Border:** `1px solid #dedbd3` (`--border-color`), with `#ebe8e0` (`--border-subtle`) for internal header/row dividers.
- **Internal Padding:** `18px` card body (`14px 18px` headers; `16px 18px` KPI cells).

### Inputs / Fields
Clean, single-line white fields with hairline borders and subtle vermilion focus halos.
- **Style:** `1px solid #dedbd3`, `#ffffff` background, `4px` radius, `8px 11px` padding, `0.86rem` text.
- **Focus:** Border shifts to `--primary` with `box-shadow: 0 0 0 2px var(--primary-subtle)`.
- **Labels:** Placed above fields in `0.78rem` `600` weight (`--text-muted`).

### Navigation
Sticky deep-ink (`#111315`) left rail with grouped sub-links, `⌘K` quick-jump trigger, and profile footer.
- **Style:** `224px` rail (`64px` collapsed) with `1px solid rgba(255, 255, 255, 0.1)` right divider.
- **States:** Muted rail text (`#9ca3af`) shifts to `#ffffff` on `#1b1e22` hover; active view uses solid `--primary` fill with white bold text.
- **Mobile Treatment:** Below `820px`, switches to a sticky dark top bar (`.sc-mobile-bar`) and collapsible drawer (`.sc-mobile-drawer`).

### Ruled KPI Strip & Credential Row (Signature Components)
- **Ruled KPI Strip (`.sc-kpi-strip`):** A 4-cell horizontal `.sc-card` divided internally by `1px solid #dedbd3` vertical rules, pairing `1.55rem` tabular numerals with `0.7rem` uppercase labels.
- **Credential Row (`.sc-cred-row`):** Compact `4px`-radius `#edeae2` box pairing monospace credential text with an inline `.cred-copy-btn` that highlights in `--primary` on hover.

## Do's and Don'ts

### Do:
- **Do** use warm paper (`#f4f3ef`) for the workspace ground and crisp white (`#ffffff`) with `1px solid #dedbd3` rules for operational panels.
- **Do** apply `font-variant-numeric: tabular-nums` to every metric, table column, timer, and monospace value.
- **Do** reserve Signal Vermilion (`#c93122`) for primary CTAs, active navigation state, and critical emphasis.
- **Do** keep corners crisp (`3px` stamps, `4px` controls, `6px` panels) and use `Public Sans` for UI copy with `JetBrains Mono` for credentials and codes.
- **Do** respect `prefers-reduced-motion: reduce` by collapsing transition durations.

### Don't:
- **Don't** add ambient glow orbs, gradient backgrounds, glassmorphism (`backdrop-filter`), or greeting hero banners.
- **Don't** replace 1px hairline dividers with heavy drop shadows on resting cards.
- **Don't** use non-tabular proportional numerals in KPI strips, tables, or live counters.
- **Don't** mix legacy dark-purple or pink icon/surface tokens into the warm-paper timetable system.
