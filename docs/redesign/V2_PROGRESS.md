# V2 Redesign Progress & Plan

**Branch:** `v2-redesign`  
**Root URL:** `/v2`  
**Master Rules:** `docs/redesign/V2_RULES.md`  
**Design Spec:** `docs/redesign/UI_SPEC.md`

---

## 1. `/v2` Route List (from `UI_SPEC.md` §4.3)

Every route in `UI_SPEC.md` §4.3 served under `/v2`:

- **Auth & Overview**
  - `/v2/sign-in` — S0 Sign in / Create account (UI + single auth adapter stub, no gating)
  - `/v2` — S1 Today (Morning briefing & action centre)
  - `/v2/spaces` — S34 Spaces (Mobile launcher; redirects to `/v2` on desktop ≥ 640 px)
  - `/v2/ui-kit` — Phase 1 dev UI-kit page (all V2 primitives in light & dark)
- **Timeline**
  - `/v2/activity-timeline` → redirect `/v2/activity-timeline/timeline`
  - `/v2/activity-timeline/timeline` — S2 Activity timeline
  - `/v2/activity-timeline/day` — S2 Day at a glance (scrolls to Day at a glance)
  - `/v2/activity-timeline/add-activity` — S2 Log activity (focuses Activity field)
- **Money**
  - `/v2/finance` — S3 Money overview
  - `/v2/finance/daily-entry` → redirect `/v2/finance/transactions/expense`
  - `/v2/finance/net-worth` — S3 Money overview with Liquidity breakdown expanded
  - `/v2/finance/transactions` → redirect `/v2/finance/transactions/expense`
  - `/v2/finance/transactions/expense` — S3a Transaction drawer (Expense) over Money overview
  - `/v2/finance/transactions/income` — S3a Transaction drawer (Income) over Money overview
  - `/v2/finance/transactions/transfer` — S3a Transaction drawer (Transfer) over Money overview
  - `/v2/finance/accounts` — S4 Accounts & Vault
  - `/v2/finance/liquidity` — S4 Accounts & Vault
  - `/v2/finance/subscriptions` — S5 Recurring payments
  - `/v2/finance/current-budget` — S6 Budget monitor
  - `/v2/finance/budget-plan` — S6 Budget planner
  - `/v2/finance/savings` — S7 Savings goals & envelopes
  - `/v2/finance/capital` → redirect `/v2/finance/capital/assets`
  - `/v2/finance/capital/assets` — S8 Capital · Assets
  - `/v2/finance/capital/liabilities` — S8 Capital · Liabilities
  - `/v2/finance/capital/receivables` — S8 Capital · Receivables
  - `/v2/finance/view-assets` → `/v2/finance/capital/assets`
  - `/v2/finance/view-liability` → `/v2/finance/capital/liabilities`
  - `/v2/finance/view-receivable` → `/v2/finance/capital/receivables`
  - `/v2/finance/add-asset` → `/v2/finance/capital/assets?action=add`
  - `/v2/finance/update-asset` → `/v2/finance/capital/assets?action=update`
  - `/v2/finance/add-liability` → `/v2/finance/capital/liabilities`
  - `/v2/finance/add-receivable` → `/v2/finance/capital/receivables`
- **Routines**
  - `/v2/habits` → redirect `/v2/habits/daily-log`
  - `/v2/habits/daily-log` — S9 Habits · Daily log
  - `/v2/habits/manage` — S10 Habit library (Active)
  - `/v2/habits/manage/inactive` — S10 Habit library (`?tab=paused|archived|trash`)
  - `/v2/habits/manage/groups` — S10 Habit library (group-edit mode)
  - `/v2/habits/event-log` — S11 Event log
  - `/v2/habits/add` — S12 New habit (4-step builder)
  - `/v2/habits/manage/[id]` — S12 Edit habit
  - `/v2/habits/view` → redirect `/v2/reports/habits`
  - `/v2/tasks` → redirect `/v2/tasks/today`
  - `/v2/tasks/inbox` — S13 Tasks · Inbox
  - `/v2/tasks/today` — S13 Tasks · Today
  - `/v2/tasks/week` — S13 Tasks · This week
  - `/v2/tasks/workspace` — S13 Tasks · Workspace
  - `/v2/squareshift` → redirect `/v2/squareshift/today`
  - `/v2/squareshift/notes` — S14 Work · Notes
  - `/v2/squareshift/today` — S14 Work · Today
  - `/v2/squareshift/[id]` — S14 Work · Project
  - `/v2/skills` → redirect `/v2/skills/focus`
  - `/v2/skills/focus` — S15 Skills (Focus)
  - `/v2/skills/plan` — S15 Skills (Up next scroll)
  - `/v2/skills/archive` — S15 Skills (Archive scroll)
- **Body**
  - `/v2/workout` → redirect `/v2/workout/logger` (forwarding query params e.g. `?template=`)
  - `/v2/workout/templates` — S16 Workouts (Templates & Schedule)
  - `/v2/workout/history` → redirect `/v2/workout/history/day`
  - `/v2/workout/history/day` — S16 Workouts · History Day
  - `/v2/workout/history/week` — S16 Workouts · History Week
  - `/v2/workout/logger` — S17 Workout logger
  - `/v2/workout/stopwatch` — S18 Timers · Stopwatch
  - `/v2/workout/timer` — S18 Timers · Sequence timer
  - `/v2/nutrition` → redirect `/v2/nutrition/logs`
  - `/v2/nutrition/logs` — S19 Nutrition day
  - `/v2/nutrition/library` → redirect `/v2/nutrition/library/foods`
  - `/v2/nutrition/library/foods` — S20 Nutrition library · Foods
  - `/v2/nutrition/library/combos` — S20 Nutrition library · Combos
  - `/v2/nutrition/biometrics` — S20 Nutrition · Biometrics
  - `/v2/nutrition/targets` — S20 Nutrition · Daily targets
- **Life**
  - `/v2/vehicles` → redirect `/v2/vehicles/fuel`
  - `/v2/vehicles/fuel` — S21 Vehicles · Fuel
  - `/v2/vehicles/service` — S21 Vehicles · Service
  - `/v2/vehicles/mileage` — S21 Vehicles · Mileage
  - `/v2/vehicles/components` — S21 Vehicles · Components
  - `/v2/vehicles/master` — S21 Vehicles · Details
  - `/v2/pets` — S22 Pets (redirects to first pet or `/v2/pets/add`)
  - `/v2/pets/pets` — S22 Pets (redirects to first pet or `/v2/pets/add`)
  - `/v2/pets/add` — S22 Add pet
  - `/v2/pets/pets/[id]` — S22 Pet profile & care logs
  - `/v2/inventory` — S23 Inventory (`?view=browse|lending|warranties|maintenance|wishlist`)
  - `/v2/people` → redirect `/v2/people/directory`
  - `/v2/people/directory` — S24 People · Directory & Birthdays
  - `/v2/people/birthdays` — S24 People · Birthdays spotlight first
  - `/v2/people/heritage` — S25 Family heritage tree
  - `/v2/people/relationships` — S26 Tamil kinship master
  - `/v2/second-brain` → redirect `/v2/second-brain/cards`
  - `/v2/second-brain/cards` — S27 Second Brain · Vault
  - `/v2/second-brain/inbox` — S27 Second Brain · Inbox
  - `/v2/second-brain/review` — S28 Review queue
- **Insights**
  - `/v2/reports` → redirect `/v2/reports/all`
  - `/v2/reports/all|finance|habits|workout|vehicles|pets|skills|tasks|nutrition` — S29 Reports
  - `/v2/reports/summary` → redirect `/v2/reports/summary/weekly`
  - `/v2/reports/summary/weekly|monthly|yearly` — S30 Summaries
  - `/v2/reports/correlations` — S31 Correlations
- **System & Quick Add**
  - `/v2/settings` — S32 Settings
  - `/v2/tokens-usage` — S33 AI usage & cost
  - `/v2/quick-add` → redirect `/v2/quick-add/daily`
  - `/v2/quick-add/daily|weekly|monthly` — S35 Quick-add hub (desktop) / opens Capture sheet (mobile)

---

## 2. Folder Structure

- `app/v2/**` — Next.js App Router pages, `layout.tsx`, and `v2-tokens.css`
- `components/v2/ui/*` — Pure V2 UI primitives (§3.2–3.8)
- `components/v2/rs/*` — Product-specific V2 components (§3.11, §3.12)
- `components/v2/shell/*` — V2 app shell, navigation, command palette, alerts, agent, capture, weekly review
- `hooks/v2/*` — Copied/adapted data & mutation logic from mixed V1 files (§7.3)
- `lib/v2/*` — V2 formatting (`format.ts`), theme (`theme.ts`), auth adapter stub (`auth.ts`), search/alert/finance/habit/routine/body/life/insights helpers

---

## 3. Isolation Approach (V1 Guard + CSS/Theme/Toaster/Viewport)

1. **V1 Guard** (only edit outside V2 folders):
   - In `components/shell.tsx` and `app/layout.tsx` (via a client wrapper for V1 Toaster or `Shell` pathname check): when `pathname?.startsWith("/v2")`, V1's `<Shell>` (Sidebar, Header, FloatingActionButton, PullToRefresh, DialogProvider) and V1's `<Toaster>` are NOT rendered; children pass straight through.
   - Note: `app/layout.tsx` renders `<body className="bg-background sm:shadow-2xl sm:max-w-md ...">`. Because we cannot style `body` globally from `v2-tokens.css`, `.rs-v2` root uses `position: relative; min-height: 100dvh; width: 100%;` and we will ensure V2 renders full-bleed inside the viewport (or `app/layout.tsx`'s body constraint is overridden cleanly inside `app/v2/v2-tokens.css` only if needed, OR wait — let's check rule 2 & 7!).
     - Rule 2: "a minimal guard (a few lines in app/layout.tsx and/or components/shell.tsx) so that on /v2 routes V1's Shell ... and V1's Toaster are not rendered."
     - Rule 7: "do NOT paste design-tokens.css into app/globals.css. Adapt it into a V2 stylesheet loaded only by app/v2/layout.tsx, with every selector scoped to a V2 root element (e.g. .rs-v2 instead of :root, .rs-v2.dark instead of .dark, base rules on .rs-v2 instead of html / body / * / a)."
     - Rule 12: "Neutralise V1's global styles on /v2: the V2 root fills the viewport and sets its own background, text colour, font, border colour, selection colour and scrollbar styling, so no V1 global CSS shows through anywhere. While a /v2 page is open, the page background (including iOS overscroll areas) and the browser theme-color are V2's canvas colour for the current theme. Do this from V2 code only."
     - Important observation about `app/layout.tsx` line 50: `<body className="bg-background sm:shadow-2xl sm:max-w-md md:max-w-2xl lg:max-w-4xl xl:max-w-5xl sm:mx-auto min-h-screen">` — `sm:max-w-md ... xl:max-w-5xl` restricts `<body>` width to `1024px` (`max-w-5xl`) on desktop! And `.rs-v2` inside `<body>` needs to fill the full viewport (`100vw` / full width) and `app/globals.css` has `input[type="text"] { font-size: 13px !important; }` and `.page-stagger-container` etc.
     - In `app/v2/layout.tsx` (and V2's client theme/viewport script), we can:
       1) Make `.rs-v2` break out cleanly or use `fixed inset-0` / `min-h-dvh w-screen` OR in V2's client effect / `v2-tokens.css` use `body:has(.rs-v2)` (a scoped selector tied strictly to `.rs-v2`!) to reset `max-width: none; margin: 0; box-shadow: none; background: var(--rs-canvas);` and set `html:has(.rs-v2)` background & `color-scheme`, plus in V2's pre-hydration script set `document.documentElement.style.backgroundColor` and `<meta name="theme-color">` while on `/v2`, restoring on unmount! That keeps `app/globals.css` 100% untouched AND only applies when `.rs-v2` is mounted on `/v2`!
       2) Also in `app/v2/v2-tokens.css`, neutralize V1's `app/globals.css` global rules inside `.rs-v2`: reset `input[type="text"]`, `input[type="number"]`, `input[type="date"]`, `input[type="time"]`, `select`, `button[type="button"] span` font-size overrides, reset `h1..h6` `font-weight: 900` (`font-black`) and `letter-spacing`, reset `selection:*` and `* { border-color }` to V2's `--rs-*` tokens, without touching V1!
2. **Tailwind v4 in `v2-tokens.css`**:
   - V1 `app/globals.css` already loads `@import "tailwindcss";`, `@import "tw-animate-css";`, and `@import "shadcn/tailwind.css";`.
   - Loading `@import "tailwindcss"` a second time in `v2-tokens.css` could duplicate preflight/base styles, so in `app/v2/v2-tokens.css` we use `@import "tailwindcss/theme" reference;` or `@theme inline { ... }` (plus `@custom-variant dark (&:is(.rs-v2.dark *, .rs-v2.dark));`) so Tailwind v4 generates all V2 utilities (`bg-surface`, `text-ink-2`, `bg-brand`, `shadow-card`, `rounded-card`, `font-display`, etc.) without re-importing preflight or overriding V1's CSS! Let's verify in Phase 1 build that all Tailwind V2 classes are emitted properly and V1 utilities remain 100% unchanged.
3. **Theme**:
   - Storage key: `resiliessance_v2_ui_theme` (`light` | `dark` | `system`).
   - `.dark` class placed on `.rs-v2` root element, never on `<html>`.
   - Pre-hydration inline script in `app/v2/layout.tsx` sets `data-v2-theme-resolved` / `.rs-v2.dark` immediately and updates `document.documentElement.style.backgroundColor` & `<meta name="theme-color">` for iOS overscroll & browser chrome.
   - `D` shortcut toggles V2 theme only (ignored when typing in inputs/textareas/selects/contentEditable).
4. **Fonts**:
   - `Inter` (`--font-inter`) and `Space_Grotesk` (`--font-space-grotesk`) loaded via `next/font/google` in `app/v2/layout.tsx`.
5. **Toasts**:
   - Dedicated V2 `<Toaster />` (`sonner`) mounted inside `.rs-v2` with `position="bottom-center"`, styled via `.rs-v2 [data-sonner-toaster]`. V1's Toaster is gated off on `/v2`.

---

## 4. Component Inventory (`components/v2/*`)

### `components/v2/ui/*` (UI_SPEC §3.2–3.8)
- `Button.tsx` — variants (`primary`, `secondary`, `ghost`, `danger`, `danger-soft`, `joker`), sizes (`sm`, `md`, `lg`, `xl`, `icon`, `block`), `loading`, `disabled`, `selected`, `Kbd` hint support
- `Field.tsx` — label + required `*` + hint + error with alert icon
- `Input.tsx` — `Input` (sizes `default`, `lg`, `compact`, error/disabled), `MoneyInput` (₹ prefix, `en-IN` decimal), `Textarea`, `Select`, `Combobox` (SearchableSelect), `DateInput`, `TimeInput`, `Stepper`
- `Toggle.tsx` — `Switch`, `Checkbox` (square & round variants)
- `Chip.tsx` — `Chip` (sm/md, selected, count), `SegmentedControl` (`full` option), `Tabs` + `RouteTabs` (`<Link>` + `usePathname`)
- `Card.tsx` — `Card` (`default`, `sm`, `flat`, `clickable`), `CardHeader`, `Tile`, `KpiTile`, `StatCell`, `Sunk`
- `List.tsx` — `Row` (`default`, `tight`), `RowButton`, `Lead` (`default`, `acc`, `sm`), `Avatar` (6 deterministic color pairs), `Table`, `SortableHeader`, `BulkBar`, `TreeRow`
- `Status.tsx` — `Pill` (`neutral`, `ok`, `tol`, `fail`, `crit`, `joker`, `warn`, `err`, `acc`, `ink`), `Dot`, `Count`, `AlertBadge`, `ProgressBar` (with pace marker), `Ring`, `DeltaPill`, `Legend`
- `Charts.tsx` — `BarsChart` (Recharts BarChart), `SparkBars` (CSS proportional bars), `LineChart` (Recharts LineChart), `HBar`, `HeatMap`, `CalendarCell`, `ScatterPlot`
- `Feedback.tsx` — `Banner` (`info`, `ok`, `warn`, `err`), `Skeleton`, `EmptyState`, `ErrorState`
- `Kbd.tsx` — OS-aware (`⌘` on Mac, `Ctrl` elsewhere), `Divider`, `V2Link`
- `Overlay.tsx` — `Modal`, `ConfirmDialog`, `Drawer`, `BottomSheet` (first-open animation only, grabber tap/swipe-down close, focus trap + restore, Esc close), `ResponsiveModal` (Modal on desktop, BottomSheet on mobile), `Popover`
- `Toaster.tsx` — V2 Sonner Toaster + `v2Toast` helpers

### `components/v2/shell/*`
- `V2Shell.tsx` — Responsive layout switcher (< 640px mobile, 640–1023px tablet rail, ≥ 1024px desktop sidebar), global keyboard shortcuts (`⌘K`, `⌘J`, `C`, `D`, `[`, `Esc`), pull-to-refresh on mobile
- `PageContext.tsx` — Page-level API (`title`, `breadcrumb`, `actions`, `chipGroup`, `viewState`)
- `DesktopSidebar.tsx` — Full sidebar + tablet 72px icon rail
- `DesktopTopBar.tsx` — Sticky top bar
- `MobileAppBar.tsx` — Root & sub-screen app bars, sub-nav chip rows, page actions row, tab bar with raised Capture button, back-button history stack
- `CommandPalette.tsx` — O1 (`⌘K`)
- `AlertsOverlay.tsx` — O4 (`Bell`)
- `CaptureModal.tsx` — O2 (`C`, Type Guided + AI multi-event, Speak, Ask, Quick launch, Last batch undo)
- `DataAgentDrawer.tsx` — O3 (`⌘J`)
- `WeeklyReviewModal.tsx` — O5

### `components/v2/rs/*` (UI_SPEC §3.11–3.12)
- `TaskCompletionModal.tsx`, `MasterPinModal.tsx`, `AppPasscodeModal.tsx`
- `HabitRow.tsx`, `DayStrip.tsx`, `ScoringLegend.tsx`, `ConsistencyCard.tsx`, `StickySaveBar.tsx`, `FlexQuotaRow.tsx`, `HabitBuilderStepper.tsx`
- `TaskRow.tsx`
- `TransactionDrawer.tsx`, `AccountCard.tsx`, `VaultSecretRow.tsx`, `RecurringRow.tsx`, `BudgetCategoryRow.tsx`, `GoalCard.tsx`, `EnvelopeTable.tsx`
- `SetRow.tsx`, `RestTimerBar.tsx`, `StopwatchDisplay.tsx`, `SequencePlayer.tsx`
- `WaterStepper.tsx`, `SupplementToggle.tsx`, `MealSection.tsx`
- `VehicleHeader.tsx`, `ComponentHealthCard.tsx`
- `PetCard.tsx`, `LocationTree.tsx`, `ContactCard.tsx`, `HeritageNode.tsx`, `KinshipTable.tsx`
- `BrainCard.tsx`, `BlockEditor.tsx`, `ReviewCard.tsx`
- `TimelineItem.tsx`, `MomentumRing.tsx`, `QuotaCard.tsx`

---

## 5. Logic Import vs Copy

- **Imported unchanged (§7.2):**
  - `lib/supabase.ts`, `lib/utils.ts`, `lib/vault.ts`, `lib/types/{index,people}.ts`
  - `lib/services/{base,finance,habits,tasks,activity,workout,diet,skills,vehicles,pets,inventory,people,relationships,relationshipEngine,bloodTree}.ts`
  - `lib/habit-scoring.ts`, `lib/task-recurrence.ts`, `lib/vehicle-calculations.ts`, `lib/blockParser.ts`
  - `lib/ai/{config,gemini,matcher,model-preference,pricing,prompts}.ts`, `lib/ai/agent/{engine,tools}.ts`
  - `components/fab/nlp/{intents,parseIntent,clarifyEngine}.ts`
  - `hooks/{use-habits,useHabits,use-tasks,use-activity,use-finance,useBrain,usePets,useVehicles,useVehicleComponents}.ts`
  - All `app/api/**` endpoints via `fetch`
- **Copied into `lib/v2/*` & `hooks/v2/*` (from mixed §7.3 files, with source file header & bug fixes):**
  - `lib/v2/nlp-executors.ts` (from `components/fab/nlp/executors.ts` — fixes `diet_log` → `diet_logs`)
  - `hooks/v2/useAlerts.ts` (from `app/page.tsx` & `ActionCenterPanel.tsx` alert thresholds)
  - `hooks/v2/useBriefing.ts` (from `app/page.tsx` & `MorningBriefingCard.tsx`)
  - `hooks/v2/useWeeklyReview.ts` (from `components/reports/WeeklyLifeReviewModal.tsx`)
  - `hooks/v2/useTransactions.ts` (from `app/finance/transactions/TransactionsForm.tsx`)
  - `hooks/v2/useFinanceData.ts` (from `app/finance/{accounts,liquidity,subscriptions,current-budget,budget-plan,savings,net-worth,capital/*}/page.tsx`)
  - `hooks/v2/useHabitsV2.ts` (from `app/habits/{daily-log,event-log,add,manage/**}/page.tsx`)
  - `hooks/v2/useTasksV2.ts` (from `app/tasks/**` & `app/squareshift/**` — fixes `showDone` & workspace `is_inbox`)
  - `hooks/v2/useWorkoutV2.ts` & `hooks/v2/useNutritionV2.ts`
  - `hooks/v2/useLifeV2.ts` (Vehicles, Pets, Inventory, People, Heritage, Kinship, Second Brain)
  - `hooks/v2/useReportsV2.ts` (from `UnifiedReportEngine.tsx` — fixes `'TASKS'` data loading; summaries & correlations)
  - `hooks/v2/useSettingsV2.ts` (Settings, Push, Backup, AI Tokens)

---

## 6. Guard Edits (Outside V2 Folders)

- `app/layout.tsx`: removed `import { Toaster } from "sonner";` (line 29) and `<Toaster position="bottom-right" richColors />` (line 52), moving V1's Toaster into `components/shell.tsx` so it is gated off on `/v2`.
- `components/shell.tsx`: added `import { Toaster } from "sonner";` (line 10), early guard `if (pathname?.startsWith("/v2")) { return <>{children}</>; }` (lines 16–18), and `<Toaster position="bottom-right" richColors />` inside the V1 `DialogProvider` return (line 42).

---

## 7. Phase Checklist

- [x] **Phase 1 — Foundations**: V2 layout, scoped stylesheet (`app/v2/v2-tokens.css`), fonts (`Inter`, `Space_Grotesk`), theme (`resiliessance_v2_ui_theme`), V1 guard, all V2 UI primitives (`components/v2/ui/*`), `lib/v2/format.ts`, `/v2/ui-kit`
- [x] **Phase 2 — App shell and overlays**: Desktop sidebar/top bar, tablet rail, mobile app bars/chips/tab bar, Command palette (O1), Alerts (O4), Shortcuts, `/v2/spaces` (S34), overlay stack
- [x] **Phase 3 — Today and Timeline**: S1 Today, S2 Activity timeline, O5 Weekly Life Review, TaskCompletion
- [x] **Phase 4 — Money**: S3, S3a, S4, S5, S6, S7, S8, Master PIN
- [x] **Phase 5 — Routines**: S9, S10, S11, S12, S13, S14, S15
- [x] **Phase 6 — Body**: S16, S17, S18, S19, S20
- [x] **Phase 7 — Life**: S21, S22, S23, S24, S25, S26, S27, S28
- [x] **Phase 8 — Insights**: S29, S30, S31
- [x] **Phase 9 — System, Capture, Agent, Sign-in**: S32, S33, O2, O3, S35, S0
- [x] **Phase 10 — QA**: All states, viewports, themes, motion, accessibility, real-data checks, V1 parity & grep checks

---

## 8. Decisions & Needs Backend Log

### What was built in Phase 1
- `app/v2/v2-tokens.css` — Tailwind v4 utilities (`@import "tailwindcss/theme.css"` + `utilities.css` scoped to `app/v2`, `components/v2`, `lib/v2`, `hooks/v2` with NO preflight), `--rs-*` tokens scoped to `.rs-v2` / `.rs-v2.dark`, V1 global CSS neutralisation, and V2 Sonner toaster overrides.
- `app/v2/layout.tsx` — Inter + Space Grotesk fonts, `/logo.svg` icon metadata, synchronous pre-hydration theme script, `V2ThemeProvider`, and `V2Toaster`.
- `lib/v2/theme.tsx` — `resiliessance_v2_ui_theme` persistence (`light` | `dark` | `system`), `D` hotkey, dynamic canvas background & `<meta name="theme-color">` sync.
- `lib/v2/format.ts` — `formatINR`, `formatINRCompact`, `formatNumber`, `formatDate`, `formatWeekdayDate`, `formatRelativeDay`, `formatTime12h`, `formatDurationHHMM`, `formatDurationHuman`, `formatTimerMMSS`, `formatStopwatch`, `formatPercent`.
- `components/v2/ui/*` — All §3.2–3.8 primitives (`Button`, `Field`, `Input`, `MoneyInput`, `Textarea`, `Select`, `Combobox`, `DateInput`, `TimeInput`, `Stepper`, `Switch`, `Checkbox`, `Chip`, `SegmentedControl`, `Tabs`, `RouteTabs`, `Card`, `CardHeader`, `Tile`, `KpiTile`, `StatCell`, `Sunk`, `Row`, `RowButton`, `Lead`, `Avatar`, `Table`, `SortableHeader`, `BulkBar`, `TreeRow`, `Pill`, `Dot`, `Count`, `AlertBadge`, `ProgressBar`, `Ring`, `DeltaPill`, `Legend`, `BarsChart`, `SparkBars`, `LineChart`, `HBar`, `HeatMap`, `CalendarCell`, `ScatterPlot`, `Banner`, `Skeleton`, `ScreenSkeleton`, `EmptyState`, `ErrorState`, `Kbd`, `Divider`, `V2Link`, `Modal`, `ConfirmDialog`, `Drawer`, `BottomSheet`, `ResponsiveModal`, `Popover`, `V2Toaster`, `v2Toast`).
- `app/v2/ui-kit/page.tsx` — Dev UI Kit showcasing all primitives side-by-side in Light & Dark.

### What was built in Phase 2
- `lib/v2/navigation.ts` — Full V2 navigation tree, mobile tab ownership, sub-navigation chip rows, route metadata/breadcrumbs, and 51 command palette destinations.
- `hooks/v2/useShellData.ts` — Live sidebar counts (`tasks`, `work`, `brain`), all 7 system alert thresholds (`PRODUCT_BRIEF §4.1`), and mobile Spaces metadata.
- `components/v2/shell/*` — `V2Shell`, `V2ShellStateProvider`, `V2PageProvider` & `V2Page` (Normal/Loading/Empty/Error frames), `DesktopSidebar` (with collapse persistence & 72px tablet rail expandable via hover or `[`), `DesktopTopBar`, `MobileTopBar` & `MobileTabBar` (with per-tab back history stack, centered sub-nav chips, raised Capture FAB, pull-to-refresh), `CommandPalette` (O1, `⌘K`, 300ms debounced `/api/global-search` >= 2 chars), `AlertsPopover` / `AlertsMobileSheet` (O4), and global shortcuts (`⌘K`, `⌘J`, `C`, `[`, `Esc`).
- `app/v2/spaces/page.tsx` — S34 mobile Spaces launcher (editable pins up to 8 persisted in `resiliessance_v2_spaces_pins`, live group counts/meta, redirects to `/v2` on desktop `>= 640px`).
- `app/v2/page.tsx` — Phase 2 shell landing page (replaced by full S1 Today in Phase 3).

### What was built in Phase 3
- `hooks/v2/useTodayData.ts` & `app/v2/page.tsx` — S1 Today (Morning briefing 4-cell strip with persisted collapse in `resiliessance_morning_briefing_expanded` & pace label thresholds, Needs attention, Today's agenda segmented All/Personal/Work with TaskCompletion + recurring cloning + Undo, inline Review due via `useBrain`, Work projects, Training 7-day SparkBars, Focus skill ring + streak, Pets, Fleet table/cards).
- `components/v2/rs/TaskCompletionModal.tsx` — §3.12 completion dialog (Now, 15m ago, 1h ago, Custom date/time, next occurrence preview).
- `components/v2/rs/MomentumRing.tsx` & `hooks/v2/useWeeklyReview.ts` & `components/v2/shell/WeeklyReviewModal.tsx` — O5 Executive Weekly Life Review (week navigation, 0–100 Momentum score, 5 component bars, KPIs with deltas, Markdown preview & Copy Markdown).
- `components/v2/rs/TimelineItem.tsx`, `components/v2/rs/MarkdownPreview.tsx`, `hooks/v2/useActivityTimelineV2.ts`, `components/v2/rs/ActivityTimelineScreen.tsx`, and `app/v2/activity-timeline/{page,timeline/page,day/page,add-activity/page}.tsx` — S2 Activity timeline (all 8 source types chronologically sorted, filter chips, 7 KPI Day at a glance, manual activity form persisting all fields including location, people, occasion, mood, time, duration, notes — fixes `IMPLEMENTATION_MAP §6.5 #5`).

### What was built in Phase 4
- `components/v2/rs/MasterPinModal.tsx` & `components/v2/rs/VaultSecretRow.tsx` — WebCrypto PBKDF2 + AES-GCM Vault reveal/copy/auto-hide (reusing `lib/vault.ts`) and session PIN unlock/change dialog.
- `hooks/v2/useTransactions.ts` & `components/v2/rs/TransactionDrawer.tsx` — S3a Expense / Income / Transfer drawer with cascading categories/subcategories/items/vendors, vehicle fuel/service and pet medical/expense hooks, atomic liquidity balance updates & rollback, and activity timeline inserts (`app/v2/finance/{daily-entry,transactions,transactions/{expense,income,transfer}}/page.tsx`).
- `components/v2/rs/MoneyOverviewScreen.tsx` & `app/v2/finance/{page,net-worth/page}.tsx` — S3 Money overview (Net Worth, expandable StatCells, 6-month Cashflow `BarsChart`, top expense categories `HBar`, Budget pace, Upcoming recurring due, recent transaction ledger with delete & Undo).
- `components/v2/rs/AccountsVaultScreen.tsx` & `app/v2/finance/{accounts,liquidity}/page.tsx` — S4 Accounts & Vault (liquidity accounts, encrypted Vault credentials/PINs, Master PIN lock/change).
- `app/v2/finance/subscriptions/page.tsx` — S5 Recurring payments (Subscriptions/Loans/Payments, bulk select, pause/resume, due payment logging with atomic liquidity updates & rollback).
- `components/v2/rs/BudgetMonitorScreen.tsx` & `app/v2/finance/{budget,current-budget,budget-plan}/page.tsx` — S6 Budget Monitor (4 KPIs, pace marker, expandable category/subcategory breakdown, "Unbudgeted" detection) & Budget Planner (`onClick` save handler wired cleanly fixing `IMPLEMENTATION_MAP §6.5 #2`, target/reference comparison months, add subcategory/category).
- `app/v2/finance/savings/page.tsx` — S7 Savings goals & envelopes (savings pool strip, goal pace calculator, capped per-account allocations).
- `components/v2/rs/CapitalTabsLayout.tsx` & `app/v2/finance/capital/{page,assets/page,liabilities/page,receivables/page}.tsx` + legacy redirects (`view-assets`, `add-asset`, `update-asset`, `view-liability`, `add-liability`, `view-receivable`, `add-receivable`) — S8 Capital (Assets add/revalue/sell, Liabilities borrow/repay, Receivables lend/collect, all with liquidity updates & history logs).

### What was built in Phase 5
- `components/v2/rs/HabitStatusPill.tsx` & `app/v2/habits/{page,view/page,daily-log/page,event-log/page}.tsx` — S9 Habits Daily log (date stepper, scheduled vs flexible/off-day segments, boolean/number/duration/time/text inputs, Joker card play/reclaim + batch Joker apply, atomic `habit_data` upsert/cleanup) and S11 Event log (multi-occurrence logging into `event_log` synced into `habit_data`).
- `components/v2/rs/HabitLibraryNav.tsx` & `app/v2/habits/manage/{page,inactive/page,groups/page}.tsx` — S10 Habit library (Active, Groups reorder & inline rename, Inactive Paused/Archived/Trash tabs with restore & permanent delete confirm).
- `components/v2/rs/HabitBuilderScreen.tsx` & `app/v2/habits/{add/page,manage/[id]/page}.tsx` — S12 4-step Habit Builder & Editor (frequency & flexible schedules, scoring bands, tolerance/critical thresholds, streak protections, live scoring tester, cross-table rename sync on edit).
- `components/v2/rs/TasksScreen.tsx` & `app/v2/tasks/{page,today/page,week/page,inbox/page,workspace/page}.tsx` — S13 Tasks (Today / This week / Inbox / Workspace tree, `processTaskDeadlines`, `TaskCompletionModal` with recurring cloning + Undo; fixes `IMPLEMENTATION_MAP §6.5 #3` so Workspace new tasks set `is_inbox: false` and `"Show completed"` renders finished tasks across all views including the Workspace tree).
- `components/v2/rs/WorkScreen.tsx` & `app/v2/squareshift/{page,today/page,notes/page,[id]/page}.tsx` — S14 Work (SquareShift Today / Notes / dynamic projects, project create & delete moving tasks to Notes, deadlines, recurring completion & Undo).
- `components/v2/rs/SkillsScreen.tsx` & `app/v2/skills/{page,focus/page,plan/page,archive/page}.tsx` — S15 Skills (Focus ring & streak, Up next queue reordering & promotion confirm, Archive history & re-queue, session logger with optional linked daily habit streak credit via `resiliessance_skill_habit_links`).

### What was built in Phase 6
- `components/v2/rs/WorkoutNav.tsx` & `app/v2/workout/{page,logger/page,templates/page,history/page,history/day/page,history/week/page,stopwatch/page,timer/page}.tsx` — S16–S18 Workouts & Timers: `/v2/workout` query-forwarding redirect fixing `IMPLEMENTATION_MAP §6.5 #6`, full Logger (`workout_log`, template loading, PR & last-session display, inline Rest Timer bar with WebAudio beep), Templates & `scheduled_workout` scheduler, History Day (with PR badges) & Week (`BarsChart` volume + expandable daily breakdown), Stopwatch (lap splits + fastest/slowest highlights), and Sequence Timer (using `resiliessance_sequence_templates` localStorage + WebAudio/haptics).
- `components/v2/rs/NutritionNav.tsx` & `app/v2/nutrition/{page,logs/page,library/page,library/foods/page,library/combos/page,biometrics/page,targets/page}.tsx` — S19–S20 Nutrition & Biometrics (powered by `dietService`): Daily log with calories/macros/water progress bars, workout burn indicator, quick water increments, library/combo/manual entry modal; Foods library (built-in + custom); Meal combos builder + one-tap log; Biometrics switcher + `LineChart` trend + target editor + custom metric creator; dedicated Daily targets editor (`/v2/nutrition/targets`).

### What was built in Phase 7
- `components/v2/rs/VehicleNav.tsx` & `app/v2/vehicles/{page,fuel/page,service/page,mileage/page,components/page,master/page}.tsx` — S21 Vehicles: Fuel (`vehicle_fuel_logs`, tank-to-tank efficiency), Service (`vehicle_service_logs`), Mileage (`vehicle_mileage_logs`), Components (`useVehicleComponents`, wear bars, replacement history), Master (`vehicle_config` CRUD), optional `financeService.createLinkedExpense`, all currency formatted in `₹` (`formatINR` — fixes `IMPLEMENTATION_MAP §6.5 #7`).
- `app/v2/pets/{page,pets/page,add/page,pets/[id]/page}.tsx` — S22 Pets: Pet switcher tabs, Add pet (`pet_profile`), Care timeline (`pet_logs`) with wellness due dates and optional `financeService.createLinkedExpense`.
- `app/v2/inventory/page.tsx` — S23 Inventory: `?view=browse|lending|warranties|maintenance|wishlist` segmented views, nested location browser (`inventory_locations`, `inventory_items`), lending & return tracker, warranty expiry alerts, maintenance cycle completion (`asset_maintenance_schedules` & `asset_maintenance_logs`), wishlist with one-click acquire.
- `components/v2/rs/PeopleNav.tsx` & `app/v2/people/{page,directory/page,birthdays/page,heritage/page,relationships/page}.tsx` — S24–S26 People, Birthdays, Heritage Tree & Tamil Kinship Master: Directory & Birthdays (`peopleService`), Heritage Blood Tree (`getBloodTree`, `computeTreeLayout`, `calculateAllRelationships` perspective switcher & inspector drawer), Kinship Master (`relationshipService`, Rule 1 enforcement for `Machan`, integrity validation, reset to default).
- `components/v2/rs/SecondBrainNav.tsx` & `app/v2/second-brain/{page,cards/page,inbox/page,review/page}.tsx` — S27–S28 Second Brain (`useBrain`): Vault cards with type filters & Markdown editor/preview, Inbox fleeting note capture & promotion modal, Review queue with SM-2 difficulty rating (`hard` / `medium` / `easy`).

### What was built in Phase 8
- `components/v2/rs/ReportsNav.tsx`, `hooks/v2/useReportsV2.ts`, `components/v2/rs/ReportsScreen.tsx` & `app/v2/reports/{page,all/page,finance/page,habits/page,workout/page,vehicles/page,pets/page,skills/page,tasks/page,nutrition/page}.tsx` — S29 Cross-domain Reports (`15d / 30d / 90d` switcher, `BarsChart`, `HBar`, `HeatMap`, PRs, Tasks combined completions + backlog **fixing `IMPLEMENTATION_MAP §6.5 #1`** by loading `tasks` + `action_tasks` on both `all` and `tasks` tabs).
- `app/v2/reports/summary/{page,weekly/page,monthly/page,yearly/page}.tsx` — S30 Weekly, Monthly & Yearly Summaries (`DeltaPill` YoY/MoM/WoW comparisons, category breakdown `HBar`, annual Spend vs Income `BarsChart`, Habit consistency `LineChart`, and trigger for Executive Weekly Review modal).
- `app/v2/reports/correlations/page.tsx` — S31 Cross-domain Correlations (`ScatterPlot`, Pearson `r` calculation & badge, 7-day rolling `LineChart`, metric/habit axis selectors, AI correlation interpretation via `/api/ai/correlations`).

### What was built in Phase 9
- `lib/v2/auth.ts`, `lib/v2/nlp-executors.ts`, `components/v2/rs/AppPasscodeModal.tsx` — Non-blocking auth adapter stub for `/v2/sign-in`, V2 NLP executors copied & fixed from `components/fab/nlp/executors.ts` (**fixing `IMPLEMENTATION_MAP §6.5 #4`** `diet_log` → `diet_logs` via `dietService.addLogEntry`, plus `action_tasks.text` & `history_expenses.account`), and V2 device passcode modal using shared `resiliessance_ai_passcode`.
- `app/v2/settings/page.tsx` — S32 System Settings: profile first-name greeting sync, independent V2 appearance (`light | dark | system`), AI active model switcher + quota pill + device passcode, Web Push register/unsubscribe/test via `/api/push/*`, and full JSON backup export via `/api/export-backup`.
- `app/v2/tokens-usage/page.tsx` — S33 AI Usage & Cost: `today | 7d | 30d | all` range filter, stacked `BarsChart` daily throughput, INR cost simulator (`₹` converted at INR 84/unit rate, zero `$` currency strings), pricing sync, and recent request log table.
- `components/v2/shell/CaptureOverlay.tsx` & `components/v2/shell/DataAgentPanel.tsx` wired into `components/v2/shell/V2Shell.tsx` — Full O2 Capture overlay (Type guided Q&A + one-tap `Analyze with AI` multi-intent review + `/api/ai/batch-record` + Undo, Speak Web Speech API voice transcription, Ask handoff, and Daily/Weekly/Monthly quick-launch strip) and O3 Read-only Data Agent drawer/sheet persisted in `resiliessance_agent_chat_history`.
- `components/v2/rs/QuickAddCadenceScreen.tsx`, `app/v2/quick-add/{page,daily/page,weekly/page,monthly/page}.tsx`, & `app/v2/sign-in/page.tsx` — S35 Quick-add cadence hub & S0 standalone Sign-in / Create account screen using `/logo.svg`.
- Also relocated `HABIT_ROUTE_TABS` export out of `app/v2/habits/daily-log/page.tsx` into `components/v2/rs/HabitLibraryNav.tsx` so Next 16 strict `page.tsx` typechecking passes cleanly even alongside `.next/dev/types`.

### What was verified in Phase 10 (Final QA)
- **Typecheck & Build**: `rm -rf .next && npm run typecheck && npm run build` passed with exit code `0`, building all 226 routes.
- **Tablet Header Fix**: Updated `components/v2/shell/DesktopTopBar.tsx` to compact the wide `Search everything ⌘K` field into an icon trigger below `1024px` (`lg`) and enable clean flex wrapping so `768px` tablet viewports show zero horizontal overflow.
- **HTTP Route Sweep**: Checked 117 V1 + V2 routes against `next start -p 3199` — `FAILS=0` (all `200` or expected `307` redirects).
- **Headless Chrome QA (`390px`, `768px`, `1440px`)**: Verified zero runtime exceptions (`runtimeErrors: []`), `TOTAL_VIEWPORT_ISSUES=0` (zero horizontal overflow across all tested screens), independent V2 theme state (`resiliessance_v2_ui_theme` toggles without touching `resiliessance_ui_theme` or `<html>.dark`), and untouched V1 `/` (`hasRsV2: false`, `overflow: 0`).
- **Static Isolation Checks**: Zero V1 UI / Phosphor imports in `app/v2`, `components/v2`, `hooks/v2`, `lib/v2`; zero 6-digit hex literals in non-CSS V2 source files; zero `$` currency amounts.

### Status
- **Complete**: All 10 phases implemented, verified, and committed on branch `v2-redesign`.

### Decisions
- **Tailwind v4 scoping:** `app/globals.css` already imports `tailwindcss`, `tw-animate-css`, and `shadcn/tailwind.css`. In `app/v2/v2-tokens.css` we define `@custom-variant dark` and `@theme inline` tokens without re-importing `@import "tailwindcss"` preflight so V1's CSS is unaffected while V2 gets all Tailwind utility classes (`bg-surface`, `text-ink-2`, `shadow-card`, `rounded-card`, `font-display`, etc.).
- **V1 Body Max-Width Neutralisation:** `app/layout.tsx` sets `sm:max-w-md ... xl:max-w-5xl` on `<body>`. From `app/v2/v2-tokens.css` only (using `body:has(.rs-v2)` and `html:has(.rs-v2)`), we reset those V1 layout constraints while a `/v2` route is active, leaving V1 routes 100% unchanged.

### Needs Backend
- **S0 Sign-in / Multi-user Auth:** UI and auth adapter stub (`lib/v2/auth.ts`) built; Supabase Auth & per-user RLS policies are backend work per `IMPLEMENTATION_MAP.md` §6.4.
