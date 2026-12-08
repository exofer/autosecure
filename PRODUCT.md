# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Solo operators:** Securing, inspecting, exporting, and managing Microsoft and Minecraft accounts, running Hypixel/SSID/quarantine tools, and monitoring webmail OTPs.
- **Discord bot owners & teams:** Configuring multi-bot fleets, designing Discord embeds/buttons/modals, managing phisher configs, and coordinating sub-users with claiming/split permissions.

## Product Purpose

**secured.cat** (Autosecure Dashboard) is a standalone web operations console that replaces fragmented Discord slash commands with a unified, responsive interface for account securing, live webmail/OTP extraction, Minecraft/Hypixel inspection, Discord bot fleet management, embed/phisher design, proxy management, and licensing. Success means operators can triage hits, execute bulk or single secures, configure bots, and inspect accounts rapidly with zero reliance on Discord modals.

## Positioning

An all-in-one web operations console replacing clunky Discord slash commands with fast bulk securing, live webmail/OTP extraction, deep account inspection, and an integrated Discord bot fleet, embed/button designer, and phisher setup in one place.

## Operating Context

- Desktop and laptop browsers used during active account-securing, hit-triage, and bot-administration sessions.
- Built on an Express backend (`dashboard/server/index.js`) with a vanilla JavaScript SPA (`dashboard/public/index.html`, `dashboard/public/js/app.js`) and SQLite storage.
- Includes keyboard-driven navigation (`⌘K` command palette) and real-time status/toast feedback for long-running securing and bot tasks.

## Capabilities and Constraints

- **Core views & workflows (all must be preserved):** Overview, Accounts & Account Detail, Secure Studio (OTP, Recovery Code, Zyger TOTP, Bulk Recovery/OTP, Automation Rules), Tools (MC & Hypixel, SSID Checker, Skin/IGN, Cosmetics, Check Lock, Ban Check, Quarantine, Request OTP), Proxies, Setup Guide, Mails (Webmail & OTP extraction), Leaderboard, Discord Designer (Embeds, Buttons, Modals, Phisher Config, Presets, Team/Sub-Users), Bot Fleet, License Hub, Settings, and Owner Control Center.
- **Terminology to preserve:** Hits, Secure Studio, Mails, Bot Fleet, Phisher, Sub-Users, Quarantine Vault, SSID, Recovery Code, Zyger.
- **Technical constraint:** Preserve existing Express routes, API contracts, and vanilla JS SPA structure (`dashboard/public/`).

## Brand Commitments

- **Brand name:** `secured.cat`
- **Brand assets:** `dashboard/public/assets/secured-cat-logo.png`, `dashboard/public/assets/secured-cat-favicon.png` (and SVG equivalents in `dashboard/public/assets/`).

## Evidence on Hand

- Existing working Express + vanilla JS dashboard in `dashboard/` (`dashboard/README.md`, `dashboard/public/index.html`, `dashboard/public/js/views/*.js`).
- Custom SVG icon sprite and catalog in `dashboard/public/assets/icons/sprite.svg`.
- No fabricated metrics, testimonials, or unverified third-party benchmarks.

## Product Principles

1. **Speed & clarity in high-frequency operations:** Triage, copy credentials, extract OTPs, and launch secures with minimal clicks and clear status feedback.
2. **One console, full parity:** Every Discord bot workflow lives cohesively in the web dashboard without awkward modal-by-modal friction.
3. **Scannable hierarchy over visual noise:** Dense operational data (accounts, logs, bot configs, rules) must remain legible, calm, and structured.
4. **Honest system feedback:** Surface real progress, errors, and state changes cleanly without decorative clutter.
