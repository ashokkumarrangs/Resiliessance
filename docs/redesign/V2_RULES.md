Build V2 of the Resiliessance UI, completely and end to end, without stopping for my approval. Work through every phase yourself, verify your own work, and commit after each phase.

V2 is a brand-new interface that runs ALONGSIDE the current app (V1) in this same Next.js 16 / React 19 / Tailwind v4 / shadcn codebase, at /v2. V1 must keep working and looking exactly as it does today. V2 shares V1's data and logic, but none of its UI. The ONLY thing V2 takes from V1's design is the logo file public/logo.svg.

=====================================================================
STEP 1 — GET THE FILES IN PLACE
=====================================================================
The attached zip (Resiliessance_V2_handoff.zip) contains docs/redesign/ with every source file. Extract it at the repository root so the files end up in docs/redesign/. If docs/redesign/V2_RULES.md already exists in the repo, the files are already in place; use them.
docs/redesign/V2_RULES.md is an exact copy of this prompt. If your context resets or I ask you to continue later, re-read docs/redesign/V2_RULES.md and docs/redesign/V2_PROGRESS.md before doing anything else.

=====================================================================
SOURCES (all in docs/redesign/)
=====================================================================
- V2_RULES.md: this prompt. It is the master instruction set.
- UI_SPEC.md: the design (tokens, components, every screen, route map §4.3, feature coverage §6, interactions §7)
- design-tokens.css: every colour, shadow, radius and font value
- prototype-desktop.html and prototype-mobile.html: clickable visual reference. Open them and click through every screen in the Prototype panel's screen index before you start.
- PRODUCT_BRIEF.md: what every feature does
- IMPLEMENTATION_MAP.md: where V1's logic, APIs, tables and storage keys live
- BUILD_PLAN.md: the phase breakdown and acceptance checks
- 00_START_HERE.md: background on the package

These documents have been updated for the V2 build. If any sentence in them still conflicts with V2_RULES.md, V2_RULES.md wins.

=====================================================================
RULES
=====================================================================
A. V1 STAYS UNTOUCHED
1. Do not edit, move, rename, restyle or delete any existing file: app/globals.css, app/layout.tsx, components/**, hooks/**, lib/**, app/api/**, next.config.mjs, app/manifest.ts, public/sw.js, public/logo.svg, the database schema.
2. The ONLY allowed V1 change: a minimal guard (a few lines in app/layout.tsx and/or components/shell.tsx) so that on /v2 routes V1's Shell (Sidebar, Header, FloatingActionButton, PullToRefresh, DialogProvider) and V1's Toaster are not rendered. On every other route V1 must behave exactly as before. Record the exact lines in V2_PROGRESS.md.
3. Wherever any document says "replace", "restyle", "rebuild", "extract into" or "remove" an existing file, create a new V2 file instead and leave the original alone. Never delete V1 code.

B. WHERE V2 LIVES
4. Every route in UI_SPEC §4.3 is served under /v2 with the same path after it: / → /v2, /finance → /v2/finance, /habits/daily-log → /v2/habits/daily-log, /sign-in → /v2/sign-in, /spaces → /v2/spaces, and so on. The spec's redirects apply inside /v2 only. Links inside V2 go only to /v2 routes. V1 gets no links to V2.
5. Code: pages in app/v2/**; components in components/v2/ui, components/v2/rs and components/v2/shell; V2 hooks and services in hooks/v2/ and lib/v2/; V2 styles inside app/v2/.
6. One URL, two designs (UI_SPEC §4.1): under 640 px = the iPhone design (app bars, chip rows, bottom tab bar, bottom sheets) from prototype-mobile.html; 640–1023 px = desktop design with the icon rail; 1024 px and up = the desktop design from prototype-desktop.html. Mobile is its own layout, not a shrunk desktop. Switch live on resize and rotation, with no flash of the wrong layout on first load.

C. ISOLATION
7. CSS: do NOT paste design-tokens.css into app/globals.css. Adapt it into a V2 stylesheet loaded only by app/v2/layout.tsx, with every selector scoped to a V2 root element (e.g. .rs-v2 instead of :root, .rs-v2.dark instead of .dark, base rules on .rs-v2 instead of html / body / * / a). Token values stay identical. Generate V2's Tailwind utilities (bg-surface, text-ink-2, shadow-card…) without adding global preflight or base styles and without changing V1's theme.
8. Theme: V2's own theme, independent of V1. Key resiliessance_v2_ui_theme (light | dark | system); dark class on the V2 root, not <html>; its own pre-hydration script in the V2 layout; D toggles it. Never read or write resiliessance_ui_theme or V1's data-theme attribute.
9. Toasts: V2 has its own sonner Toaster (bottom-center, UI_SPEC §3.7). V1 and V2 never show each other's toasts.
10. Fonts: Inter + Space Grotesk via next/font in the V2 layout only.
11. No PWA changes: don't add or change a service worker, manifest or push setup. V2 uses the existing push API routes.
12. Neutralise V1's global styles on /v2: the V2 root fills the viewport and sets its own background, text colour, font, border colour, selection colour and scrollbar styling, so no V1 global CSS shows through anywhere. While a /v2 page is open, the page background (including iOS overscroll areas) and the browser theme-color are V2's canvas colour for the current theme. Do this from V2 code only.

D. NO V1 UI IN V2 — LOGO ONLY
13. V2 must not import any V1 UI code: nothing from components/** (including components/ui, dashboard, fab panels, ai modals, shell, header, sidebar, PageHeader, PageWrapper, SectionNav, dialog-provider, theme files), no app/** page components, nothing from @phosphor-icons. The only V1 code V2 may import is pure logic and data: lib/** (services, engines, types, utils, vault, ai), hooks/**, app/api/** via fetch, and components/fab/nlp/* (parsers only).
14. From lib/habit-ui-utils.tsx and lib/navigation.tsx, use only non-visual logic. All icons, colours, labels and styling come from UI_SPEC (lucide-react icons per Appendix B, V2 tokens).
15. Copy no JSX, class names, styles or wording from V1. Every label, message and empty state comes from UI_SPEC.
16. The logo is the ONLY element taken from V1's design. Use the existing file public/logo.svg, unchanged, wherever the design shows the brand mark: the desktop sidebar brand row, the mobile Today header, the sign-in screen, and as V2's page icon (via metadata in app/v2/layout.tsx). It replaces the square "R" placeholder in the prototypes. Do not copy or recreate any other V1 visual element: no colours, fonts, icons, illustrations, spacing, components, layouts or wording.

E. SAME DATA, SAME LOGIC
17. V2 reads and writes the same Supabase tables, API routes and localStorage/sessionStorage keys as V1 (IMPLEMENTATION_MAP §6.2), except the theme key. Data saved in V2 appears in V1 and vice versa. New V2-only preferences use the prefix resiliessance_v2_.
18. Import and reuse IMPLEMENTATION_MAP §7.2 files unchanged.
19. For mixed files in §7.3: do not extract logic out of them. Copy the data and mutation logic you need into hooks/v2 or lib/v2 with identical behaviour, and note the source file at the top of each copy.
20. Fix the bugs in IMPLEMENTATION_MAP §6.5 in V2 code only.
21. No database or API changes of any kind. If a V2 feature can't work without one, build everything else, show a clear "not available yet" state for that part, and log it under "Needs backend" in V2_PROGRESS.md.
22. S0 sign-in: build the UI at /v2/sign-in with a single auth adapter module and TODOs. Add no auth gating that blocks V1 or V2.

F. DESIGN
23. Behaviour = PRODUCT_BRIEF.md. Appearance and layout = UI_SPEC.md + the prototypes. On behaviour conflicts the brief wins; on appearance UI_SPEC wins. When something is unclear, choose the option closest to the prototypes, log the decision in V2_PROGRESS.md, and keep going.
24. Only V2 tokens (Tailwind utilities or var(--rs-*)). No hard-coded hex colours, shadows, radii or fonts in components.
25. UI_SPEC copy is final: exact labels, empty states and errors, in sentence case.
26. Money: ₹ with Indian grouping (en-IN); negatives use the real minus sign (−).
27. Every screen has Normal, Loading (skeleton), Empty and Error states, in light and dark, at 390 px and 1440 px.
28. Don't build the prototype's yellow "Prototype" panel, demo hints, demo PIN/passcode or quota "Max out" controls.
29. No new dependencies except next/font. Icons: lucide-react.

=====================================================================
HOW TO WORK
=====================================================================
1. Create and switch to the git branch v2-redesign.
2. Read all the sources and the current app/layout.tsx, components/shell.tsx, app/globals.css, components/theme-provider.tsx, the PostCSS config and components.json. Write your plan into docs/redesign/V2_PROGRESS.md: the /v2 route list, folder structure, isolation approach, component inventory, the logic you'll import vs copy, and a phase checklist. Then start building immediately; don't wait for me.
3. Build in this order, finishing each phase completely before starting the next. Use BUILD_PLAN.md's scope and acceptance checks for each phase, adapted to /v2 and these rules:
   Phase 1  Foundations: V2 layout, scoped stylesheet, fonts, theme, V1 guard, all V2 primitives, lib/v2/format.ts, a /v2/ui-kit page
   Phase 2  App shell and overlays: desktop sidebar and top bar, tablet rail, mobile app bars, chip rows and tab bar, command palette, alerts, shortcuts, /v2/spaces, modal/drawer/sheet/confirm/toasts
   Phase 3  Today, Activity timeline, Weekly Life Review, Task completion
   Phase 4  Money: overview, transaction drawer, accounts and vault, recurring, budget and planner, savings, capital, Master PIN
   Phase 5  Routines: habit daily log, library, event log, habit builder, tasks, work, skills
   Phase 6  Body: workouts, logger, timers, nutrition day, library and biometrics
   Phase 7  Life: vehicles, pets, inventory, people and birthdays, heritage tree, kinship master, second brain, review queue
   Phase 8  Insights: reports, summaries, correlations
   Phase 9  Settings, AI usage, Capture (Type / Speak / Ask), quick-add hub, Data Agent, sign-in UI
   Phase 10 QA: every screen and overlay in UI_SPEC §4.3 under /v2 in all four states, light and dark, at 390 / 768 / 1440 px against the prototypes; motion (§7.2) and accessibility (§7.6); every row of UI_SPEC §6 and every non-negotiable in PRODUCT_BRIEF §6 on real data; create, edit and delete an expense, a habit log and a task in V2 and confirm they appear in V1, and the reverse.
4. At the end of EVERY phase:
   a. Make sure the app builds with no errors.
   b. Walk through that phase's acceptance checks from BUILD_PLAN.md on the /v2 pages and fix anything that fails.
   c. V1 check: list every file changed outside the V2 folders (must be only the guard from rule 2) and confirm /, /finance, /habits/daily-log and /settings in V1 still look and work the same in light and dark.
   d. V1-UI check: grep app/v2, components/v2, lib/v2 and hooks/v2 for imports from "@/components/" (other than "@/components/v2/" and "@/components/fab/nlp/") and "@phosphor-icons", plus hard-coded hex colours and "$" amounts. Fix anything found. Confirm the only V1 asset referenced is /logo.svg.
   e. Update V2_PROGRESS.md: phase done, what was built, decisions made, anything in "Needs backend", and the next step.
   f. Commit with the message "V2 Phase N: <summary>".
   Then go straight to the next phase.
5. Only stop to ask me if something would require breaking a rule above. Otherwise, make the best decision, log it, and continue.
6. When everything is done, give me: the V2 URL, a checklist of flows to test on desktop and on my phone, the "Needs backend" list, and any places where V2 differs from the prototypes.
