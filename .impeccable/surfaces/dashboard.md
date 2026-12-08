---
version: 1
slug: "dashboard"
primary_target: "dashboard"
related_targets: ["dashboard/public/index.html","dashboard/public/css/styles.css"]
---

# Surface Brief: secured.cat Dashboard

- **Mode:** Operate
- **Target:** `dashboard/public/index.html`, `dashboard/public/css/styles.css`, `dashboard/public/js/views/*.js`
- **Audience & Job:** Solo operators and Discord bot owners triaging hits, running bulk/single account secures, extracting live webmail OTPs, inspecting Minecraft/Hypixel accounts, and configuring bot fleets and phishers.
- **Primary Action:** Quick-secure an account or triage/inspect hits from the Overview and Accounts views.
- **Constraints:** Preserve `secured.cat` name/logo/favicon, all existing routes, subviews, `⌘K` command palette, and Express API contracts. No decorative glows, orbs, gradient chrome, or greeting fluff.

## Direction contract

THESIS: Swiss Timetable Dispatch replaces dark-glass gradient clutter and greeting fluff with a crisp, warm-paper (#f4f3ef) and deep-ink (#111315) departure-board ledger where every account hit, OTP, and bot status reads in a single horizontal scan.

OWN-WORLD: Uncoated warm-paper ground (#f4f3ef), crisp white operational panels (#ffffff) separated by 1px hairline rules (#dedbd3), a deep-ink left navigation rail (#111315), WCAG-verified signal vermilion (#c93122) for primary actions and critical alerts, and deep teal (#0f766e) for verified/secured state. Typography uses Public Sans with strict tabular numerals (`font-variant-numeric: tabular-nums`) and JetBrains Mono exclusively for credentials, SSIDs, UIDs, and OTP codes.

STORY: The operator opens the console, immediately sees live securing capacity, recent hits with stamped clearance status, and an inline Quick-Secure strip without greeting banners or decorative chrome, then jumps seamlessly between Accounts, Mails, Secure Studio, Tools, and Bot Fleet with identical component discipline.

FIRST VIEWPORT: Deep-ink 224px left rail with brand mark, `⌘K` quick-jump, and grouped navigation. Main warm-paper workspace opens on a compact single-line header (view title + live system/license status pill + primary action), followed by a 4-column ruled KPI strip, an inline Quick-Secure bar (OTP / Recovery / Zyger tabs + input + submit), and a two-column lower grid pairing the Hits Departure table with the Securing Cadence & Live OTP ledger.

FORM: 1 (Swiss Timetable Dispatch, Impeccable's Pick) · seed:9f72ed539939034b

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
