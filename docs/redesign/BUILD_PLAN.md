# Build plan — Resiliessance redesign (V2 build)

> **V2 build.** This package builds V2 at `/v2`, alongside the current app (V1), which stays untouched. `V2_RULES.md` is the master instruction set and overrides anything in this folder that conflicts with it. V2 shares V1's data and logic but none of its UI; the only element taken from V1's design is the logo, `public/logo.svg`.
>
> In every phase below: each route means its `/v2` version (e.g. `/finance` → `/v2/finance`); every instruction to replace, restyle, rebuild, extract from or remove an existing file means creating a new V2 file in `app/v2`, `components/v2`, `hooks/v2` or `lib/v2` and leaving the original untouched; "keep X unchanged" means import it as-is.

Ten phases. Run them in order, one per agent session or task. Each phase lists its **scope**, a **prompt to paste** into Antigravity, and **acceptance checks** to tick before you commit and move on. Screen codes (S1, O2…) and section numbers refer to `UI_SPEC.md`.

`V2_RULES.md` runs all phases end to end; the prompts below describe each phase's scope. Before each phase, the rules in `V2_RULES.md` apply.

---

## Phase 0 — Read and plan (no code)

**Prompt**
```
Read everything in docs/redesign/: V2_RULES.md, 00_START_HERE.md, UI_SPEC.md (all of it), design-tokens.css,
PRODUCT_BRIEF.md, IMPLEMENTATION_MAP.md. Open prototype-desktop.html and prototype-mobile.html
and click through every screen in the Prototype panel's screen index.

Do not write code yet. Reply with:
1. A file-by-file plan for phases 1–10 of BUILD_PLAN.md: which files you will create, which you
   will restyle, and which logic you will extract from mixed files (IMPLEMENTATION_MAP §7.3) and where to.
2. The component inventory you will build in components/v2/ui and components/v2/rs, mapped to UI_SPEC §3.
3. Every place where UI_SPEC, the brief and the current code disagree, with your proposed resolution.
4. Questions you need answered before starting.
```
**Accept when:** the plan covers every screen in UI_SPEC §4.3, names the logic files it won't touch, and lists no new dependencies beyond fonts.

---

## Phase 1 — Foundations

**Scope:** tokens, fonts, theme, primitives, icons, dev UI-kit page.

**Prompt**
```
Phase 1 — Foundations. Follow UI_SPEC.md §1–§3 and design-tokens.css.
1. Create app/v2/layout.tsx and a V2 stylesheet: design-tokens.css adapted with every selector scoped to
   the V2 root (do not touch app/globals.css). Add the V1 guard from V2_RULES rule 2.
2. app/v2/layout.tsx: load Inter and Space Grotesk with next/font/google
   (variables --font-inter, --font-space-grotesk); V1 keeps DM_Sans. V2 theme: own pre-hydration script,
   localStorage key "resiliessance_v2_ui_theme", dark class on the V2 root, light / dark / system. Use public/logo.svg as the V2 page icon.
3. Build new V2 primitives in components/v2/ui to UI_SPEC §3.2–3.8 (do not modify or import components/ui): Button (variants and sizes, loading, disabled),
   Input, MoneyInput (₹), Select, Combobox (SearchableSelect), Textarea, Switch, Checkbox,
   Chip, SegmentedControl, Tabs (including a RouteTabs variant using next/link + pathname),
   Card / Tile / KpiTile, Row / RowButton / Lead / Avatar, Table, Pill, Count, ProgressBar (with pace marker),
   Ring, Banner, Skeleton, EmptyState, ErrorState, Kbd, Modal, ConfirmDialog, Drawer, BottomSheet, Popover.
   Mount a V2 sonner Toaster per §3.7.
4. Add lib/v2/format.ts helpers: formatINR (en-IN, ₹, U+2212 minus, compact L/Cr), formatDate (§2.9),
   relative day words, durations.
5. Create a dev page at /v2/ui-kit (app/v2/ui-kit/page.tsx) that renders every primitive in every
   variant and state, side by side in light and dark.
Do not touch any feature page yet.
```
**Accept when:**
- [ ] `/v2/ui-kit` shows every component from §3.2–3.8 in both modes, matching the prototype visually.
- [ ] Focus rings appear on keyboard focus only; disabled and loading buttons look right.
- [ ] `D` toggles V2's theme only; reload keeps it; System follows the OS. V1's theme is unaffected.
- [ ] No hex colours in `components/v2/` (only in the V2 stylesheet). V1 pages look exactly as before.

---

## Phase 2 — App shell and global overlays

**Scope:** §3.9 navigation, §5.0 shell, O1 palette, O4 alerts, keyboard shortcuts, S34 Spaces, overlay stack.

**Prompt**
```
Phase 2 — App shell. Follow UI_SPEC §3.9, §4.1–4.4, §5.0, O1, O4, S34 and §7.1, §7.5.
1. Build the V2 shell in components/v2/shell (leave components/shell.tsx, sidebar.tsx and header.tsx untouched): desktop sidebar (groups, collapse
   persisted, active pill, counts, sub-items, footer items) and sticky top bar (breadcrumb, a
   page-actions slot, search field, Agent, theme, alerts bell with badge, Capture C).
   Add the tablet icon rail (640–1023 px).
2. Mobile (< 640 px): root and sub-screen app bars, sub-navigation chip rows per §4.2, page-actions
   row, bottom tab bar with the raised Capture button, back-button history per §4.2.
   Leave V1's FloatingActionButton untouched; V2's Capture replaces it on /v2 only.
3. Add a page-level API so each page declares: title, breadcrumb, actions, chip group,
   and view state (normal/loading/empty/error) with the copy from §5.
4. Command palette O1 using the existing search logic (copied into V2) and /api/global-search
   (keep 300 ms debounce, min 2 chars); results open /v2 routes. Alerts popover/sheet O4 from the existing alert computations.
5. Global shortcuts §7.1, active only inside /v2. Spaces page /v2/spaces (S34), redirecting to /v2 on desktop.
6. Overlay stack: modal, drawer, bottom sheet (enter animation on first open only), confirm, toasts.
```
**Accept when:**
- [ ] Every sidebar link and mobile tab reaches the right route; the active states are correct.
- [ ] Back works per §4.2; tapping the active tab returns to its root.
- [ ] ⌘K finds destinations instantly and records after 2 characters; No-results state offers "Ask the Agent instead".
- [ ] Overlays close with Esc, scrim click and the sheet grabber, and return focus to their trigger.
- [ ] Layout is correct at 390, 768 and 1440 px in both themes.

---

## Phase 3 — Today and Timeline (S1, S2, O5, TaskCompletion)

**Prompt**
```
Phase 3 — Today and Timeline. Build S1 (/), S2 (/activity-timeline/*), O5 Weekly Life Review and
the TaskCompletion dialog (§3.12) exactly as specified, reusing the existing data hooks and services.
Persist all manual activity fields (fixes IMPLEMENTATION_MAP §6.5 #5).
Include Loading, Empty and Error states and the mobile layouts.
```
**Accept when:**
- [ ] Briefing values match the current app's numbers; pace label thresholds work; collapse persists.
- [ ] Needs attention shows each alert type with the brief's thresholds; it disappears when there are none.
- [ ] Completing an agenda item (all four time options) works, recurring items spawn the next one, and Undo works.
- [ ] Inline review rating moves the card and updates the next review date.
- [ ] Timeline lists all 8 source types in time order; filters work; manual activity saves every field.
- [ ] The Weekly review's Momentum score matches the current implementation; Copy Markdown works.

---

## Phase 4 — Money (S3–S8, S3a, Master PIN)

**Prompt**
```
Phase 4 — Money. Build S3 Money overview (/finance, /finance/net-worth), S3a transaction drawer
(served by /finance/transactions/*), S4 Accounts & Vault (/finance/accounts, /finance/liquidity),
S5 Recurring, S6 Budget monitor + planner (route tabs), S7 Savings, S8 Capital (route tabs; keep the
add-/update-/view- redirects) and the Master PIN dialog. Keep lib/vault.ts, the rollback logic and the
balance rules exactly. Fix the Budget plan save (IMPLEMENTATION_MAP §6.5 #2).
```
**Accept when:**
- [ ] Expense, Income and Transfer update balances; a forced failure rolls back with "Nothing was changed."
- [ ] Fuel and pet blocks appear for the right categories; odometer validation and live mileage work.
- [ ] Vault: wrong PIN shakes; 4+ characters unlock for the session only; copy shows the 30 s countdown and the clipboard clears.
- [ ] Recurring: single and bulk payments create the expense and timeline entry, deduct the balance and advance the due date; Delete appears only for paused items.
- [ ] Budget monitor excludes income categories; the planner saves and reloads.
- [ ] Savings caps per account and the over-allocation warning work.
- [ ] Assets, liabilities and receivables follow the brief's balance rules; net worth breakdowns expand.

---

## Phase 5 — Routines (S9–S15)

**Prompt**
```
Phase 5 — Routines. Build S9 Daily log, S10 Habit library (route tabs incl. inactive/groups),
S11 Event log, S12 New/Edit habit (4 steps with tolerance and critical band switches, live preview),
S13 Tasks (route tabs, tree, edit drawer, Show completed), S14 Work, S15 Skills.
lib/habit-scoring.ts and lib/task-recurrence.ts stay unchanged. Fix IMPLEMENTATION_MAP §6.5 #3.
```
**Accept when:**
- [ ] Status pills update while typing, for every input type; batch save and clearing a value work.
- [ ] Joker is offered only on Today and Yesterday, within the monthly limit, on Failure or Not entered; batch Joker and Reclaim work.
- [ ] Flexible weekly and monthly quotas show correct progress; event roll-ups sync.
- [ ] The builder blocks invalid bands; input type and frequency are locked in edit; renames cascade.
- [ ] Deadline promotion runs on load; recurrence clones subtasks; completed items show with "Show completed".
- [ ] Work: project delete cascades after confirm; Today sync works.
- [ ] Skills: one focus only; promotion archives the old focus; a linked habit gets credit.

---

## Phase 6 — Body (S16–S20)

**Prompt**
```
Phase 6 — Body. Build S16 Workouts (Templates, Schedule, History day/week, Timers link), S17 Logger
(with RestTimerBar, PR flags, ?template= support — forward query params from /workout),
S18 Timers (stopwatch laps, sequence player, saved sequences in "resiliessance_sequence_templates"),
S19 Nutrition day, S20 Library & biometrics (+ new thin route /nutrition/targets).
Use one nutrition table (diet_logs) for all writers (IMPLEMENTATION_MAP §6.5 #4).
```
**Accept when:**
- [ ] Completing a set locks it and starts the rest timer; +30s, Pause and Skip work; audio and vibration fire.
- [ ] Saving replaces the logs for that date and routine and completes the scheduled workout.
- [ ] Starting from a template opens the logger with that template loaded.
- [ ] Stopwatch marks the fastest and slowest laps; the sequence player's −10s, +30s and Skip work, with toggles.
- [ ] All four food logging methods work; water floors at 0; supplement toggles work; targets save.
- [ ] Deleting a biometric metric cascades after confirm.

---

## Phase 7 — Life (S21–S28)

**Prompt**
```
Phase 7 — Life. Build S21 Vehicles (route tabs, fuel/service/odometer modals, component health,
replace workflow, details; replace every $ with ₹), S22 Pets, S23 Inventory (?view= tabs),
S24 People + birthdays, S25 Heritage tree, S26 Kinship master, S27 Second Brain (Inbox, Vault,
editor, links, serendipity), S28 Review queue. Keep relationshipEngine, bloodTree and the
vehicle calculations unchanged.
```
**Accept when:**
- [ ] Fuel validation and mileage math match the current app; "Paid by me" creates the linked expense.
- [ ] Component health statuses and predicted expiry dates are right; Replace writes the history and service log and resets the baseline.
- [ ] Pet age formats correctly; "Paid by me" logs the expense.
- [ ] Inventory: deleting a location with sub-locations is blocked; lending and borrowing transitions work; warranty and maintenance groups are correct; wishlist promotion works.
- [ ] Heritage: focusing a person recalculates Tamil terms; bloodline view hides the in-law family with counts; adding relatives links both ways.
- [ ] Kinship Rule 1 blocks invalid saves; audit counts, export and reset work.
- [ ] Review intervals follow Hard ×0.5 (min 1), Medium ×1, Easy ×2 (max 60); Space and 1/2/3 keys work.

---

## Phase 8 — Insights (S29–S31)

**Prompt**
```
Phase 8 — Insights. Build S29 Reports with route tabs (move Nutrition into the tab set) and the shared
range control, S30 Summaries, S31 Correlations. Recharts styled per UI_SPEC Appendix C.
Load TASKS data on /reports/tasks (IMPLEMENTATION_MAP §6.5 #1). Keep /api/ai/correlations unchanged.
```
**Accept when:**
- [ ] Every chart listed for each Reports tab exists and responds to the range control.
- [ ] The debt simulator updates live; Plateau and recovery labels match the brief's rules.
- [ ] Summaries compare correct periods with delta pills (spending deltas inverted); period navigation works.
- [ ] Correlations: r matches the current implementation; Not enough data appears for n < 4 or zero variance; AI insight and the 15-pair scan work and count against the quota.

---

## Phase 9 — System, Capture, Agent, Sign-in (S32, S33, S35, O2, O3, S0)

**Prompt**
```
Phase 9 — System and AI. Build S32 Settings, S33 AI usage (/tokens-usage, ₹ display),
O2 Capture (Type with Guided + AI multi-event, Speak, Ask, review batch, new entities,
clarifying question, passcode gate, 429, commit, Undo, last-batch row, quick launch),
S35 Quick-add hub, O3 Data Agent, and the S0 Sign-in UI at /sign-in.
Reuse components/fab/nlp/*, lib/ai/*, the /api/ai/* routes and the localStorage keys unchanged.
For S0, build the UI and a single auth adapter module with TODOs; do not change the data layer.
```
**Accept when:**
- [ ] Guided mode asks only for missing fields and saves directly; unsupported text switches to AI.
- [ ] An AI batch can be edited, entities approved or rejected, the question answered, and committed; Undo reverts in reverse order and restores balances.
- [ ] 401 opens the passcode dialog; "Remember on this device" persists; 429 shows the banner.
- [ ] Voice works in supported browsers; other browsers show the unsupported state.
- [ ] The Agent shows tool traces, tokens and latency; history persists; Clear confirms.
- [ ] Settings: theme, AI mode, passcode, push subscribe/test/VAPID, backup export (28 tables) and vault lock all work.

---

## Phase 10 — Polish and QA

**Prompt**
```
Phase 10 — QA pass. For every screen and overlay in UI_SPEC §4.3:
1. Verify Normal, Loading, Empty and Error states with the exact copy, at 390, 768 and 1440 px,
   in light and dark. Fix differences from the prototypes.
2. Verify motion per §7.2 (no entrance animations on re-render) and prefers-reduced-motion.
3. Accessibility per §7.6: keyboard order, focus rings, labels, focus trap and restore, aria-live toasts,
   40 px touch targets.
4. Run through every row of UI_SPEC §6 and every non-negotiable in PRODUCT_BRIEF §6 on real data,
   and report pass/fail with notes.
5. Do NOT remove any V1 code. Confirm V1 is unchanged apart from the guard lines, and that data created in
   V2 appears in V1 and vice versa.
6. grep app/v2, components/v2, lib/v2 and hooks/v2 for hard-coded colours, "$" amounts and imports of V1 UI
   code; fix any you find. The only V1 asset used must be public/logo.svg.
```
**Accept when:** the agent's report shows every §6 row and every non-negotiable passing, and your own click-through against the prototypes finds no visual differences you care about.
