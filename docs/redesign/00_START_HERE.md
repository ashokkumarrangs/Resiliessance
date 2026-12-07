# Resiliessance redesign — handoff package (V2 build)

> **V2 build.** This package builds V2 at `/v2`, alongside the current app (V1), which stays untouched. `V2_RULES.md` is the master instruction set and overrides anything in this folder that conflicts with it. V2 shares V1's data and logic but none of its UI; the only element taken from V1's design is the logo, `public/logo.svg`.

This folder is everything an AI coding agent (Google Antigravity) needs to build V2 of the Resiliessance interface at `/v2`, alongside the existing app, in the same codebase. It contains the new design, its exact values, and a step-by-step build plan. V2 reuses the existing logic, data and APIs; the existing app's UI is not changed and is not reused.

## What's in the package

| File | What it is | Who reads it |
|---|---|---|
| `V2_RULES.md` | **The master prompt and rules for the V2 build.** Paste it into Antigravity; it overrides everything else here | You and the agent |
| `00_START_HERE.md` | This file: what's in the package and how to use it | You, then the agent |
| `BUILD_PLAN.md` | The build split into 10 phases, each with a paste-ready prompt and acceptance checks | You (to drive the agent) |
| `UI_SPEC.md` | The design specification: visual direction, tokens, component library, information architecture and route map, every screen, feature coverage, interactions and animations | The agent (main reference) |
| `design-tokens.css` | Token values for light *Steel blue* and dark *Midnight slate*. For V2, adapt into a stylesheet scoped to the V2 root; never paste into `app/globals.css` | The agent (phase 1) |
| `prototype-desktop.html` | Clickable desktop prototype (1440 px). Open it in a browser | Both: the visual reference |
| `prototype-mobile.html` | Clickable iPhone prototype (390 × 844 frame; fills the screen on a phone) | Both: the visual reference |
| `PRODUCT_BRIEF.md` | Your functional brief: what every feature does | The agent (behaviour reference) |
| `IMPLEMENTATION_MAP.md` | Your codebase map of V1: routes, files, APIs, logic that must be preserved | The agent (what logic and data V2 reuses) |
| `V2_PROGRESS.md` | Created by the agent: plan, decisions, phase checklist, "Needs backend" list | You and the agent |

## How to use it with Antigravity

1. **Commit your current code** so you can always go back.
2. **Paste the contents of `V2_RULES.md` into Antigravity and attach this zip.** The agent extracts the zip at the repo root (files land in `docs/redesign/`), creates the branch `v2-redesign`, writes its plan to `docs/redesign/V2_PROGRESS.md`, and then builds every phase in `BUILD_PLAN.md` on its own, checking and committing after each one.
3. **If it stops partway,** paste: "Continue building V2. Re-read docs/redesign/V2_RULES.md and docs/redesign/V2_PROGRESS.md, then carry on from the next unfinished step, following the same rules and end-of-phase checks. Don't redo finished phases."
4. **Check `/v2` on your laptop and your phone** as phases finish. V1 at its usual URLs must look and work exactly as before.

## Guardrails for the agent

All rules for the agent are in `V2_RULES.md`. The original in-place-redesign guardrails have been removed because they conflict with building V2 alongside V1.

## Key decisions already made

- **Theme:** Steel blue (light) and Midnight slate (dark), soft raised cards (shadows instead of borders), and one blue accent for selection and primary actions. All text colours pass WCAG AA contrast.
- **Type:** Inter for interface text; Space Grotesk for headings and all numbers.
- **Navigation:** sidebar on desktop; on iPhone, a bottom tab bar (Today, Money, Capture, Routines, Spaces).
- **Logo:** your existing `public/logo.svg` (the "R" square in the prototypes is a placeholder). This is the only element V2 takes from the current design.
- **Auth:** the sign-in screen is designed. Wiring it to real multi-user auth (Supabase Auth, per-user RLS) is backend work listed in `IMPLEMENTATION_MAP.md` §6.4 and is outside this redesign. Phase 9 builds the UI at `/v2/sign-in` and leaves a clearly marked hook; no auth gating is added.
- **Known bugs in the current code** (IMPLEMENTATION_MAP §6.5) are fixed in V2's code only, in the phases that build those screens. V1 is not changed.

## Definition of done

- Every screen and overlay in `UI_SPEC.md` §5 exists at its `/v2` routes, matches the prototype in light and dark mode at 390 px and 1440 px, and has all four view states.
- Every row in `UI_SPEC.md` §6 works end to end on real data.
- The brief's non-negotiables (§6) still hold: balances update atomically, vault secrets stay client-side, the AI passcode gate and Undo work, habit scoring is unchanged, recurrence and deadline promotion work.
- No hard-coded colours or `$` symbols in V2 (`grep -rE "#[0-9a-fA-F]{6}|\\$[0-9]" app/v2 components/v2 lib/v2 hooks/v2` returns only the V2 token stylesheet).
- V2 imports no V1 UI code, and the only V1 asset it uses is `public/logo.svg`.
- V1 is unchanged: the only edits outside the V2 folders are the guard lines recorded in `V2_PROGRESS.md`, and V1's pages look and work exactly as before.
