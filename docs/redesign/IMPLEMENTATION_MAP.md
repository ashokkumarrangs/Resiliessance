# Implementation Map: Resiliessance

> **V2 build.** This package builds V2 at `/v2`, alongside the current app (V1), which stays untouched. `V2_RULES.md` is the master instruction set and overrides anything in this folder that conflicts with it. V2 shares V1's data and logic but none of its UI; the only element taken from V1's design is the logo, `public/logo.svg`.
>
> This map describes V1. For the V2 build none of the files listed here are edited (apart from the V1 guard in V2_RULES rule 2): §7.2 files are imported as-is, and logic from §7.3 files is copied into new V2 files rather than extracted.

This document maps every functional requirement in [PRODUCT_BRIEF.md](./PRODUCT_BRIEF.md) to the existing codebase, routes, components, hooks, services, API endpoints, database tables, client storage keys, and preservation boundaries for the visual redesign.

---

## 1. Tech Stack

| Layer | Technology / Details |
|---|---|
| **Framework & Runtime** | Next.js `16.2.4` (App Router, `next dev --webpack`), React `19.2.4`, TypeScript `5.9.3` |
| **Hosting / Build Adapter** | `@opennextjs/cloudflare` (`1.19.3`), `wrangler` (`4.59.2`), `open-next.config.ts` |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/postcss`), `tw-animate-css`, `shadcn/tailwind.css`, CSS variables in `app/globals.css` (`ocean` light and OLED `dark` themes) |
| **Component Library & Icons** | `shadcn` (`style: radix-luma`, `components.json`), `radix-ui` (`1.4.3`), `class-variance-authority`, `lucide-react`, `@phosphor-icons/react`, `sonner` (toasts), `recharts` (`3.8.1`) |
| **State Management** | React `useState`/`useEffect`/`useMemo` (page-local), React Context (`DialogProvider` in `components/dialog-provider.tsx`), `next-themes`, custom hooks (`hooks/*`), 2-minute TTL in-memory cache (`lib/services/base.ts`), `localStorage` & `sessionStorage` |
| **Routing** | Next.js App Router (`app/**/page.tsx`), plus permanent redirects in `next.config.mjs` (`/expenses` -> `/finance/transactions/expense`, `/expenses/:path*` -> `/finance/:path*`) |
| **Database & Backend** | Supabase (`@supabase/supabase-js` via `lib/supabase.ts`, client-side direct queries + server API route handlers) |
| **AI / Voice** | Google Gemini REST API (`lib/ai/gemini.ts`, `lib/ai/agent/engine.ts`), Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) |
| **PWA & Push Notifications** | Web App Manifest (`app/manifest.ts`), Service Worker (`public/sw.js`), Web Push (`@block65/webcrypto-web-push`, `web-push`) |
| **Brand & Static Assets** | `public/logo.svg` (120×120 vector mark used in `components/header.tsx`), `public/icon-192.png`, `public/icon-512.png`, `app/favicon.ico` |
| **Target Platforms** | Both iPhone (iOS Safari / home-screen PWA) and Desktop Web |
| **Utilities** | `date-fns` (`4.1.0`), `clsx`, `tailwind-merge`, Web Crypto API (`lib/vault.ts` + VAPID keygen in `app/settings/page.tsx`) |

---

## 2. Global App Frame & Persistent Overlays

Mounted across all routes via `app/layout.tsx` -> `components/shell.tsx`:

- `app/layout.tsx`: Loads `DM_Sans`, injects pre-hydration `data-theme` script reading `localStorage["resiliessance_ui_theme"]`, mounts `<Shell>` and `<Toaster position="bottom-right" richColors />`.
- `components/shell.tsx`: Wraps `{children}` with `<DialogProvider>`, `<Sidebar>`, `<Header>`, `<PullToRefresh>`, and persistent `<FloatingActionButton>`.
- `components/header.tsx`: Triggers `"open-search-panel"` (`⌘K`), `"open-agent-panel"` (`⌘J`), dark/light toggle (`next-themes` + `D` hotkey in `components/theme-provider.tsx`), and `/settings` link.
- `components/sidebar.tsx`: Primary navigation links to all 18 top-level entry routes.
- `components/PullToRefresh.tsx`: Touch/mouse/wheel pull-down refresh calling `router.refresh()` and dispatching `CustomEvent("app-refresh")`.
- `components/fab/FloatingActionButton.tsx`: Mounts 4 global slide-over panels:
  - `components/fab/SearchPanel.tsx`: Fuzzy route matching (45 routes) + `GET /api/global-search?q=...` (300ms debounce, min 2 chars).
  - `components/fab/QuickAddPanel.tsx`: Deterministic NLP parser (`components/fab/nlp/intents.ts`, `parseIntent.ts`, `clarifyEngine.ts`, `executors.ts`) OR AI Agent (`POST /api/ai/process` -> `PasscodeModal` + `AiReviewModal`).
  - `components/fab/VoicePanel.tsx`: Browser `SpeechRecognition` -> `POST /api/ai/process` -> `AiReviewModal`, or handoff to `QuickAddPanel`.
  - `components/ai/DataAgentChat.tsx`: Multi-turn conversational analytics (`POST /api/ai/agent`), persists `localStorage["resiliessance_agent_chat_history"]`.

---

## 3. Complete Route → File → Components → Data/API → State/Hooks Map

### 3.1 Core, Quick Add & System

| Route | Page File | Components Used | Data / API Calls & Storage | State / Logic Hooks |
|---|---|---|---|---|
| `/` | `app/page.tsx` | `PageWrapper`, `MorningBriefingCard`, `FinancialSummaryPanel`, `HabitTrackerPanel`, `VehicleFleetPanel`, `WorkoutVolumePanel`, `SkillsFocusPanel`, `PetWellnessPanel`, `FocusTasksPanel`, `BrainReviewWidget`, `SquareShiftProjectsPanel`, `ActionCenterPanel`, `TaskCompletionModal`, `WeeklyLifeReviewModal`, `Currency` | Supabase: `liquidity`, `assets`, `receivables`, `liabilities`, `workout_log`, `tasks`, `budget_plans`, `history_expenses`, `action_tasks`, `inventory_items`, `action_projects`, `skill_items`, `skill_logs` (+ service queries for habits, vehicles, pets, diet, brain). `localStorage`: `resiliessance_morning_briefing_expanded` | `useHabits`, `useVehicles`, `usePets`, `useBrain` (in `BrainReviewWidget`), `dietService`, `taskService`, `isHabitActiveOnDate` |
| `/quick-add` | `app/quick-add/page.tsx` | None | None | Server `redirect("/quick-add/daily")` |
| `/quick-add/daily` | `app/quick-add/daily/page.tsx` | `PageWrapper` | None | Local router navigation (`useRouter`) |
| `/quick-add/weekly` | `app/quick-add/weekly/page.tsx` | `PageWrapper` | None | Local router navigation (`useRouter`) |
| `/quick-add/monthly` | `app/quick-add/monthly/page.tsx` | `PageWrapper` | None | Local router navigation (`useRouter`) |
| `/settings` | `app/settings/page.tsx` | `PageWrapper`, `PasscodeModal` | API: `GET /api/ai/stats`, `GET /api/push/config`, `POST/DELETE /api/push/subscribe`, `POST /api/push/send`, `GET /api/export-backup`. `localStorage`: `resiliessance_last_backup`, `resiliessance_ai_passcode`, `resiliessance_active_model`. Browser SW `/sw.js` + Web Crypto VAPID keygen | `useTheme`, `useState`/`useEffect`, `getStoredPasscode`, `getClientActiveModel` |
| `/tokens-usage` | `app/tokens-usage/page.tsx` | `PageWrapper`, Recharts (`BarChart`) | API: `GET /api/ai/tokens?range=...`, `GET /api/ai/pricing`, `POST /api/ai/pricing`. `localStorage`: `resiliessance_active_model` | `useState`/`useEffect`, `calculateSimulatedCost`, `getClientActiveModel` |

### 3.2 Finance (`/finance/**`)

*(Note: `next.config.mjs` permanently redirects `/expenses` -> `/finance/transactions/expense` and `/expenses/:path*` -> `/finance/:path*`.)*

| Route | Page File | Components Used | Data / API Calls & Storage | State / Logic Hooks |
|---|---|---|---|---|
| `/finance` | `app/finance/page.tsx` | None | None | Server `redirect("/finance/transactions/expense")` |
| `/finance/daily-entry` | `app/finance/daily-entry/page.tsx` | None | None | Server `redirect("/finance/transactions/expense")` |
| `/finance/transactions` | `app/finance/transactions/page.tsx` | None | None | Client `router.replace("/finance/transactions/expense")` |
| `/finance/transactions/expense` | `app/finance/transactions/expense/page.tsx` | `TransactionsForm` (`type="Expense"`) | See `TransactionsForm.tsx` below | Wrapper -> `TransactionsForm` |
| `/finance/transactions/income` | `app/finance/transactions/income/page.tsx` | `TransactionsForm` (`type="Income"`) | See `TransactionsForm.tsx` below | Wrapper -> `TransactionsForm` |
| `/finance/transactions/transfer` | `app/finance/transactions/transfer/page.tsx` | `TransactionsForm` (`type="Transfer"`) | See `TransactionsForm.tsx` below | Wrapper -> `TransactionsForm` |
| *(Shared)* | `app/finance/transactions/TransactionsForm.tsx` | `PageWrapper`, `SubNav`, `SearchableSelect`, `SaveButton` | Supabase: `liquidity`, `history_expenses`, `vehicle_config`, `vehicle_fuel_logs`, `pet_profile`, `pet_logs` | Page-local hierarchy/prediction & rollback state |
| `/finance/liquidity` | `app/finance/liquidity/page.tsx` | `PageWrapper`, `SubNav`, `Currency`, `MasterPinModal` | Supabase: `liquidity`. `sessionStorage`: `resiliessance_vault_session` | `useState`, `decryptValue`, `copyToClipboardSecure` (`lib/vault.ts`) |
| `/finance/accounts` | `app/finance/accounts/page.tsx` | `PageWrapper`, `SubNav`, `SearchableSelect`, `SaveButton`, `MasterPinModal` | Supabase: `liquidity` (via `financeService`). `sessionStorage`: `resiliessance_vault_session` | `financeService`, `useDialog`, `encryptValue`/`decryptValue` (`lib/vault.ts`), `Suspense` |
| `/finance/savings` | `app/finance/savings/page.tsx` | `PageWrapper`, `SubNav`, `Currency` | Supabase: `savings_goals`, `savings_allocations`, `liquidity` | Page-local envelope math & goal state |
| `/finance/subscriptions` | `app/finance/subscriptions/page.tsx` | `PageWrapper`, `SubNav`, `Currency`, `SearchableSelect`, `SaveButton` | Supabase: `subscriptions`, `liquidity`, `history_expenses`, `activity_logs` | Page-local payment/rollback & bulk selection state |
| `/finance/net-worth` | `app/finance/net-worth/page.tsx` | `PageWrapper`, `Currency` | Supabase: `liquidity`, `assets`, `receivables`, `liabilities` | Page-local `useState`/`useEffect` |
| `/finance/current-budget` | `app/finance/current-budget/page.tsx` | `PageWrapper`, `LoadingScreen`, `SubNav` | Supabase: `budget_plans`, `history_expenses` | Page-local aggregation & `expanded` state |
| `/finance/budget-plan` | `app/finance/budget-plan/page.tsx` | `PageWrapper`, `SubNav`, `Select`, `SaveButton` | Supabase: `history_expenses`, `budget_plans` | Page-local simulation state, `Suspense` |
| `/finance/capital/assets` | `app/finance/capital/assets/page.tsx` | `PageWrapper`, `SubNav`, `SearchableSelect`, `SaveButton` | Supabase: `liquidity`, `assets`, `history_assets`, `activity_logs` | Page-local state (`Add` / `Update` / `Sell`), `Suspense` |
| `/finance/add-asset` | `app/finance/add-asset/page.tsx` | None | None | Client redirect -> `/finance/capital/assets?action=add` |
| `/finance/update-asset` | `app/finance/update-asset/page.tsx` | None | None | Client redirect -> `/finance/capital/assets?action=update[&id=...]` |
| `/finance/capital/liabilities` | `app/finance/capital/liabilities/page.tsx` | `PageWrapper`, `SubNav`, `SearchableSelect`, `SaveButton` | Supabase: `liquidity`, `liabilities`, `history_liabilities`, `activity_logs` | Page-local state, `Suspense` |
| `/finance/add-liability` | `app/finance/add-liability/page.tsx` | None | None | Client redirect -> `/finance/capital/liabilities[?party=...]` |
| `/finance/capital/receivables` | `app/finance/capital/receivables/page.tsx` | `PageWrapper`, `SubNav`, `SearchableSelect`, `SaveButton` | Supabase: `liquidity`, `receivables`, `history_receivables`, `activity_logs` | Page-local state, `Suspense` |
| `/finance/add-receivable` | `app/finance/add-receivable/page.tsx` | None | None | Client redirect -> `/finance/capital/receivables[?party=...]` |
| `/finance/view-assets` | `app/finance/view-assets/page.tsx` | `PageWrapper`, `SubNav`, `Currency` | Supabase: `assets` | Page-local state |
| `/finance/view-liability` | `app/finance/view-liability/page.tsx` | `PageWrapper`, `SubNav`, `Currency` | Supabase: `liabilities` | Page-local state |
| `/finance/view-receivable` | `app/finance/view-receivable/page.tsx` | `PageWrapper`, `SubNav`, `Currency` | Supabase: `receivables` | Page-local state |

### 3.3 Habits, Tasks, SquareShift & Activity Timeline

| Route | Page File | Components Used | Data / API Calls & Storage | State / Logic Hooks |
|---|---|---|---|---|
| `/habits` | `app/habits/page.tsx` | None | None | Server `redirect("/habits/daily-log")` |
| `/habits/daily-log` | `app/habits/daily-log/page.tsx` | `PageWrapper`, `SubNav`, `Select`, `Input`, `SaveButton` | Supabase: `habit_config`, `habit_data`, `event_log` | `lib/habit-scoring.ts`, `lib/habit-ui-utils.tsx`, page-local Joker/batch state |
| `/habits/event-log` | `app/habits/event-log/page.tsx` | `PageWrapper`, `SubNav`, `Card`, `Button`, `Input`, `Select` | Supabase: `habit_config`, `event_log`, `habit_data` | `lib/habit-scoring.ts`, `lib/habit-ui-utils.tsx` |
| `/habits/view` | `app/habits/view/page.tsx` | `PageWrapper`, `Card`, `Button` | Supabase: `habit_config`, `habit_data`, `event_log` | `lib/habit-scoring.ts`, page-local state |
| `/habits/add` | `app/habits/add/page.tsx` | `PageWrapper`, `SubNav`, `Card`, `Button`, `Input`, `Select`, `Switch`, `Label`, `SaveButton` | Supabase: `habit_config` | 4-step wizard state |
| `/habits/manage` | `app/habits/manage/page.tsx` | `PageWrapper`, `SubNav`, `Card`, `Badge`, `Button` | Supabase: `habit_config` (via `habitService`) | `habitService`, `useDialog` |
| `/habits/manage/[id]` | `app/habits/manage/[id]/page.tsx` | `PageWrapper`, `SubNav`, `Card`, `Button`, `Input`, `Select`, `Switch`, `Label`, `SaveButton` | Supabase: `habit_config`, `habit_data` (rename cascade), `event_log` (rename cascade) | 4-step wizard state |
| `/habits/manage/groups` | `app/habits/manage/groups/page.tsx` | `PageWrapper`, `SubNav`, `GroupManager` (`app/habits/manage/GroupManager.tsx`) | Supabase: `habit_config` | Group reorder & rename state |
| `/habits/manage/inactive` | `app/habits/manage/inactive/page.tsx` | `PageWrapper`, `SubNav`, `Card`, `Badge`, `Button` | Supabase: `habit_config` | `useDialog`, page-local state |
| `/tasks` | `app/tasks/page.tsx` | None | None | Server `redirect("/tasks/inbox")` |
| `/tasks/inbox` | `app/tasks/inbox/page.tsx` | `PageWrapper`, `LoadingScreen`, `TaskCompletionModal`, `TaskEditModal` | Supabase: `tasks` | `lib/task-recurrence.ts`, `useDialog` |
| `/tasks/today` | `app/tasks/today/page.tsx` | `PageWrapper`, `LoadingScreen`, `TaskCompletionModal`, `TaskEditModal` | Supabase: `tasks` (via `taskService`) | `taskService`, `lib/task-recurrence.ts`, `useDialog` |
| `/tasks/week` | `app/tasks/week/page.tsx` | `PageWrapper`, `LoadingScreen`, `TaskCompletionModal`, `TaskEditModal` | Supabase: `tasks` | `lib/task-recurrence.ts`, `useDialog` |
| `/tasks/workspace` | `app/tasks/workspace/page.tsx` | `PageWrapper`, `LoadingScreen`, `TaskCompletionModal`, `TaskEditModal` | Supabase: `tasks` | `lib/task-recurrence.ts`, `useDialog`, recursive tree state |
| `/squareshift` | `app/squareshift/page.tsx` | None | None | Server `redirect("/squareshift/notes")` |
| `/squareshift/notes` | `app/squareshift/notes/page.tsx` | `PageWrapper`, `LoadingScreen`, `SectionNav`, `TaskCompletionModal`, `TaskEditModal` | Supabase: `action_projects`, `action_tasks` | `lib/task-recurrence.ts`, `useDialog` |
| `/squareshift/today` | `app/squareshift/today/page.tsx` | `PageWrapper`, `LoadingScreen`, `SectionNav`, `TaskCompletionModal`, `TaskEditModal` | Supabase: `action_projects`, `action_tasks` | `lib/task-recurrence.ts`, `useDialog` |
| `/squareshift/[id]` | `app/squareshift/[id]/page.tsx` | `PageWrapper`, `LoadingScreen`, `SectionNav`, `TaskCompletionModal`, `TaskEditModal` | Supabase: `action_projects`, `action_tasks` | `lib/task-recurrence.ts`, `useDialog` |
| `/activity-timeline` | `app/activity-timeline/page.tsx` | None | None | Server `redirect("/activity-timeline/timeline")` |
| `/activity-timeline/timeline` | `app/activity-timeline/timeline/page.tsx` | `PageWrapper`, `SectionNav` | Supabase (11 tables via `activityService.getFullDaySummary`) | `activityService`, `Suspense` |
| `/activity-timeline/day` | `app/activity-timeline/day/page.tsx` | `PageWrapper`, `SectionNav` | Supabase: `habit_config`, `habit_data`, `tasks`, `workout_log`, `history_expenses`, `skill_logs`, `skill_items` | Page-local `useState`/`useEffect` |
| `/activity-timeline/add-activity` | `app/activity-timeline/add-activity/page.tsx` | `PageWrapper`, `SectionNav`, `SaveButton` | Supabase: `activity_logs` (via `activityService`) | `activityService`, form & preview state |

### 3.4 Workout, Nutrition, Skills & Second Brain

| Route | Page File | Components Used | Data / API Calls & Storage | State / Logic Hooks |
|---|---|---|---|---|
| `/workout` | `app/workout/page.tsx` | None | None | Server `redirect("/workout/logger")` |
| `/workout/logger` | `app/workout/logger/page.tsx` | `PageWrapper`, `SearchableSelect`, `SaveButton`, `LoadingScreen` | Supabase: `workout_template`, `workout_template_exercise`, `workout_template_set`, `workout_log`, `scheduled_workout` | Web Audio rest timer, PR calculation, `Suspense` |
| `/workout/templates` | `app/workout/templates/page.tsx` | `PageWrapper`, `LoadingScreen`, `SearchableSelect`, `SaveButton` | Supabase: `workout_template`, `workout_template_exercise`, `workout_template_set`, `workout_log`, `scheduled_workout` | Template CRUD & scheduling state |
| `/workout/stopwatch` | `app/workout/stopwatch/page.tsx` | `PageWrapper` | None | Client interval timer & lap split state |
| `/workout/timer` | `app/workout/timer/page.tsx` | `PageWrapper` | `localStorage`: `resiliessance_sequence_templates` | Web Audio/vibration sequence player state |
| `/workout/history` | `app/workout/history/page.tsx` | None | None | Server `redirect("/workout/history/day")` |
| `/workout/history/day` | `app/workout/history/day/page.tsx` | `PageWrapper`, `SubNav` | Supabase: `workout_log` | Day query & global PR calculation |
| `/workout/history/week` | `app/workout/history/week/page.tsx` | `PageWrapper`, `SubNav`, Recharts (`BarChart`) | Supabase: `workout_log` | Weekly volume aggregation state |
| `/nutrition` | `app/nutrition/page.tsx` | None | None | Server `redirect("/nutrition/logs")` |
| `/nutrition/logs` | `app/nutrition/logs/page.tsx` | `PageWrapper` | Supabase + `localStorage` fallback via `dietService` (`diet_targets`, `diet_food_library`, `diet_logs`, `diet_water_logs`, `diet_combos`) | `dietService`, `Suspense` |
| `/nutrition/biometrics` | `app/nutrition/biometrics/page.tsx` | `PageWrapper`, `SubNav` | Supabase + `localStorage` fallback via `dietService` (`biometrics_definitions`, `biometrics_logs`, `biometrics_targets`) | `dietService`, `useDialog`, `Suspense` |
| `/nutrition/library` | `app/nutrition/library/page.tsx` | None | None | Server `redirect("/nutrition/library/foods")` |
| `/nutrition/library/foods` | `app/nutrition/library/foods/page.tsx` | `PageWrapper`, `SubNav` | Supabase + `localStorage` fallback via `dietService` (`diet_food_library`) | `dietService` |
| `/nutrition/library/combos` | `app/nutrition/library/combos/page.tsx` | `PageWrapper`, `SubNav` | Supabase + `localStorage` fallback via `dietService` (`diet_food_library`, `diet_combos`) | `dietService` |
| `/skills` | `app/skills/page.tsx` | None | None | Server `redirect("/skills/focus")` |
| `/skills/focus` | `app/skills/focus/page.tsx` | `PageWrapper` | Supabase: `skill_items`, `skill_logs`, `habit_config`, `habit_data`. `localStorage`: `resiliessance_skill_habit_links` | `invalidateCache` (`lib/services/base.ts`), page-local state |
| `/skills/plan` | `app/skills/plan/page.tsx` | `PageWrapper` | Supabase: `skill_items`, `skill_logs` | Queue ordering & promotion state |
| `/skills/archive` | `app/skills/archive/page.tsx` | `PageWrapper` | Supabase: `skill_items`, `skill_logs` | Stats/streak aggregation & log modal state |
| `/second-brain` | `app/second-brain/page.tsx` | None | None | Server `redirect("/second-brain/cards")` |
| `/second-brain/cards` | `app/second-brain/cards/page.tsx` | `PageWrapper`, `MarkdownRenderer` | Supabase: `brain_cards`, `brain_links` | `useBrain`, `lib/blockParser.ts` |
| `/second-brain/inbox` | `app/second-brain/inbox/page.tsx` | `PageWrapper` | Supabase: `brain_cards` (via `useBrain`) | `useBrain` |
| `/second-brain/review` | `app/second-brain/review/page.tsx` | `PageWrapper`, `MarkdownRenderer` | Supabase: `brain_cards`, `brain_links` | `useBrain` (SM-like interval rating) |

### 3.5 Vehicles, Pets, People & Inventory

| Route | Page File | Components Used | Data / API Calls & Storage | State / Logic Hooks |
|---|---|---|---|---|
| `/vehicles` | `app/vehicles/page.tsx` | None | None | Server `redirect("/vehicles/fuel")` |
| `/vehicles/fuel` | `app/vehicles/fuel/page.tsx` | `PageWrapper`, `SubNav`, `Card`, `SaveButton` | Supabase: `vehicle_config`, `liquidity`, `vehicle_fuel_logs`, `history_expenses` (via `financeService.createLinkedExpense`) | `financeService`, `Suspense` |
| `/vehicles/service` | `app/vehicles/service/page.tsx` | `PageWrapper`, `SubNav`, `Card`, `SearchableSelect`, `SaveButton` | Supabase: `vehicle_config`, `liquidity`, `vehicle_service_logs`, `history_expenses` (via `financeService.createLinkedExpense`) | `financeService`, `Suspense` |
| `/vehicles/mileage` | `app/vehicles/mileage/page.tsx` | `PageWrapper`, `SubNav`, `Card`, `SaveButton` | Supabase: `vehicle_config`, `vehicle_mileage_logs` | Page-local state, `Suspense` |
| `/vehicles/components` | `app/vehicles/components/page.tsx` | `PageWrapper`, `SubNav`, `Card`, `SaveButton` | Supabase: `vehicle_config`, `vehicle_components`, `vehicle_component_history`, `vehicle_fuel_logs`, `vehicle_service_logs`, `vehicle_mileage_logs` | `useVehicleComponents`, `lib/vehicle-calculations.ts`, `useDialog`, `Suspense` |
| `/vehicles/master` | `app/vehicles/master/page.tsx` | `PageWrapper`, `Card`, `Select`, `Button`, `SaveButton` | Supabase: `vehicle_config`, `vehicle_fuel_logs` | `useDialog`, page-local CRUD state |
| `/pets` | `app/pets/page.tsx` | None | Supabase: `pet_profile` | Client redirect to `/pets/pets/${id}` or `/pets/add` |
| `/pets/pets` | `app/pets/pets/page.tsx` | None | Supabase: `pet_profile` | Client redirect to `/pets/pets/${id}` or `/pets/add` |
| `/pets/add` | `app/pets/add/page.tsx` | `PageWrapper`, `SubNav` | Supabase: `pet_profile` | Page-local form state |
| `/pets/pets/[id]` | `app/pets/pets/[id]/page.tsx` | `PageWrapper`, `SubNav`, `SearchableSelect`, `SaveButton` | Supabase: `pet_profile`, `pet_logs`, `liquidity`, `history_expenses` (via `financeService.createLinkedExpense`) | `financeService`, `useDialog` |
| `/people` | `app/people/page.tsx` | None | None | Server `redirect("/people/directory")` |
| `/people/directory` | `app/people/directory/page.tsx` | `PageWrapper` | Supabase `people` + `localStorage`: `resiliessance_people` | `peopleService` (`lib/services/people.ts`) |
| `/people/heritage` | `app/people/heritage/page.tsx` | `PageWrapper`, inline SVG tree & pan/zoom canvas | Supabase `family_members`, `people` + `localStorage`: `resiliessance_heritage_members` | `heritageService`, `peopleService`, `bloodTree.ts`, `relationshipEngine.ts` |
| `/people/relationships` | `app/people/relationships/page.tsx` | `PageWrapper` | Supabase `tamil_relationship_master` + `localStorage`: `resiliessance_tamil_relationship_master` | `relationshipService` (`lib/services/relationships.ts`) |
| `/people/birthdays` | `app/people/birthdays/page.tsx` | `PageWrapper` | Supabase + `localStorage` via `peopleService` & `heritageService` | `peopleService`, `heritageService` |
| `/inventory` | `app/inventory/page.tsx` | `PageWrapper`, `LoadingScreen`, `Select` | Supabase: `inventory_locations`, `inventory_items`, `asset_maintenance_schedules`, `asset_maintenance_logs`, `inventory_wishlist`, `savings_goals`, `savings_allocations` | `useDialog`, multi-view client state (`ViewMode`) |

### 3.6 Reports (`/reports/**`)

| Route | Page File | Components Used | Data / API Calls & Storage | State / Logic Hooks |
|---|---|---|---|---|
| `/reports` | `app/reports/page.tsx` | None | None | Server `redirect("/reports/all")` |
| `/reports/all` | `app/reports/all/page.tsx` | `UnifiedReportEngine` (`initialTab="ALL"`) | See `UnifiedReportEngine.tsx` | Delegates to `UnifiedReportEngine` |
| `/reports/finance` | `app/reports/finance/page.tsx` | `UnifiedReportEngine` (`initialTab="FINANCE"`) | See `UnifiedReportEngine.tsx` | Delegates to `UnifiedReportEngine` |
| `/reports/habits` | `app/reports/habits/page.tsx` | `UnifiedReportEngine` (`initialTab="HABITS"`) | See `UnifiedReportEngine.tsx` | Delegates to `UnifiedReportEngine` |
| `/reports/workout` | `app/reports/workout/page.tsx` | `UnifiedReportEngine` (`initialTab="WORKOUT"`) | See `UnifiedReportEngine.tsx` | Delegates to `UnifiedReportEngine` |
| `/reports/vehicles` | `app/reports/vehicles/page.tsx` | `UnifiedReportEngine` (`initialTab="VEHICLES"`) | See `UnifiedReportEngine.tsx` + `VehicleDashboard` | Delegates to `UnifiedReportEngine` |
| `/reports/tasks` | `app/reports/tasks/page.tsx` | `UnifiedReportEngine` (`initialTab="TASKS"`) | See `UnifiedReportEngine.tsx` *(see quirk note in Sec. 6)* | Delegates to `UnifiedReportEngine` |
| `/reports/skills` | `app/reports/skills/page.tsx` | `UnifiedReportEngine` (`initialTab="SKILLS"`) | See `UnifiedReportEngine.tsx` | Delegates to `UnifiedReportEngine` |
| `/reports/pets` | `app/reports/pets/page.tsx` | `UnifiedReportEngine` (`initialTab="PETS"`) | See `UnifiedReportEngine.tsx` | Delegates to `UnifiedReportEngine` |
| `/reports/nutrition` | `app/reports/nutrition/page.tsx` | `PageWrapper`, `Select`, `LoadingScreen`, Recharts (`ComposedChart`, `BarChart`) | `dietService` (`diet_targets`, `diet_logs`, `biometrics_definitions`, `biometrics_logs`, `biometrics_targets`) | `dietService` |
| `/reports/summary` | `app/reports/summary/page.tsx` | None (`app/reports/summary/layout.tsx` passthrough) | None | Server `redirect("/reports/summary/weekly")` |
| `/reports/summary/weekly` | `app/reports/summary/weekly/page.tsx` | `PageWrapper`, `ReportsNav`, `SectionNav`, `WeeklyLifeReviewModal` | Supabase: `history_expenses`, `habit_data`, `habit_config`, `workout_log`, `tasks` (+ `action_tasks`, `skill_logs` in modal) | Page-local state + `WeeklyLifeReviewModal` |
| `/reports/summary/monthly` | `app/reports/summary/monthly/page.tsx` | `PageWrapper`, `ReportsNav`, `SectionNav`, Recharts (`BarChart`) | Supabase: `history_expenses`, `habit_data`, `habit_config`, `workout_log`, `tasks` | Page-local state |
| `/reports/summary/yearly` | `app/reports/summary/yearly/page.tsx` | `PageWrapper`, `ReportsNav`, `SectionNav`, Recharts (`BarChart`, `LineChart`) | Supabase: `history_expenses`, `workout_log`, `habit_data`, `habit_config`, `tasks` | Page-local state |
| `/reports/correlations` | `app/reports/correlations/page.tsx` | `PageWrapper`, Recharts (`ScatterChart`, `LineChart`) | Supabase: `habit_config`, `habit_data`, `workout_log`, `history_expenses`, `tasks`, `action_tasks`. API: `POST /api/ai/correlations` | Pearson `r` & rolling avg math, `useMemo`/`useState` |

---

## 4. API Routes (`app/api/**`)

| Endpoint | File | Method(s) | Auth | Tables / External Services |
|---|---|---|---|---|
| `/api/global-search` | `app/api/global-search/route.ts` | `GET` | None | 60s server `Map` cache; queries `history_expenses`, `tasks`, `action_tasks`, `habit_config`, `brain_cards`, `workout_log`, `vehicle_config`, `pet_profile`, `inventory_items`, `skill_items` (limit 5 each) |
| `/api/export-backup` | `app/api/export-backup/route.ts` | `GET` | None | Exports 28 Supabase tables into `resiliessance-backup-YYYY-MM-DD.json` |
| `/api/push/config` | `app/api/push/config/route.ts` | `GET` | None | Returns `NEXT_PUBLIC_VAPID_PUBLIC_KEY` |
| `/api/push/subscribe` | `app/api/push/subscribe/route.ts` | `POST`, `DELETE` | None | Upserts / deletes in `push_subscriptions` |
| `/api/push/send` | `app/api/push/send/route.ts` | `POST` | None | Reads `push_subscriptions`, sends encrypted push via `@block65/webcrypto-web-push`, prunes `404`/`410` expired endpoints |
| `/api/ai/process` | `app/api/ai/process/route.ts` | `POST` | `x-app-passcode` vs `APP_PASSCODE` | Enforces daily quota (`50` Pro / `1500` Flash), calls `fetchDatabaseNames()` + `callGeminiAgent()`, updates `ai_daily_usage` & `ai_token_logs` |
| `/api/ai/batch-record` | `app/api/ai/batch-record/route.ts` | `POST` | `x-app-passcode` vs `APP_PASSCODE` | Inserts into `ai_batch_logs` |
| `/api/ai/undo` | `app/api/ai/undo/route.ts` | `POST` | `x-app-passcode` vs `APP_PASSCODE` | Reads `ai_batch_logs`, reverses `liquidity` balances for `history_expenses`, deletes created rows in reverse order, sets `is_reverted = true` |
| `/api/ai/agent` | `app/api/ai/agent/route.ts` | `POST` | None | Calls `runAgentQuery()` (`lib/ai/agent/engine.ts`) with 10 read-only tools (`lib/ai/agent/tools.ts`), logs to `ai_token_logs` |
| `/api/ai/stats` | `app/api/ai/stats/route.ts` | `GET` | None | Reads `ai_daily_usage` for today + `hasPasscodeConfigured` |
| `/api/ai/tokens` | `app/api/ai/tokens/route.ts` | `GET` | None | Reads `ai_daily_usage`, `ai_token_logs` (fallback estimate from `ai_batch_logs`), `ai_model_pricing` |
| `/api/ai/pricing` | `app/api/ai/pricing/route.ts` | `GET`, `POST` | None | Reads/upserts `ai_model_pricing` via `lib/ai/pricing.ts` |
| `/api/ai/correlations` | `app/api/ai/correlations/route.ts` | `POST` | None | Calls Gemini API (`single` or `scan` mode), logs to `ai_token_logs` |

---

## 5. Feature-to-File Mapping (Aligned to `PRODUCT_BRIEF.md`)

| `PRODUCT_BRIEF.md` Section | Logic, Hooks, Services & Data-Fetching Files |
|---|---|
| **4.1 Daily Life Overview & Executive Briefing** | `app/page.tsx`, `components/dashboard/MorningBriefingCard.tsx`, `components/dashboard/FocusTasksPanel.tsx`, `components/dashboard/BrainReviewWidget.tsx`, `components/reports/WeeklyLifeReviewModal.tsx`, `hooks/use-habits.ts`, `hooks/useVehicles.ts`, `hooks/usePets.ts`, `hooks/useBrain.ts`, `lib/services/diet.ts`, `lib/services/tasks.ts`, `lib/habit-scoring.ts` |
| **4.2 Quick Capture, Global Search & AI Assistant** | `components/fab/FloatingActionButton.tsx`, `components/fab/SearchPanel.tsx`, `components/fab/QuickAddPanel.tsx`, `components/fab/VoicePanel.tsx`, `components/fab/nlp/{intents.ts,parseIntent.ts,clarifyEngine.ts,executors.ts}`, `components/ai/{PasscodeModal.tsx,AiReviewModal.tsx,DataAgentChat.tsx}`, `lib/ai/{config.ts,gemini.ts,matcher.ts,model-preference.ts,prompts.ts}`, `lib/ai/agent/{engine.ts,tools.ts}`, `app/api/global-search/route.ts`, `app/api/ai/{process,batch-record,undo,agent}/route.ts`, `app/quick-add/**` |
| **4.3 Finance & Banking Vault** | `app/finance/**` (all pages + `TransactionsForm.tsx`), `lib/services/finance.ts`, `hooks/use-finance.ts`, `lib/vault.ts`, `components/MasterPinModal.tsx` |
| **4.4 Habits & Behavioral Discipline** | `app/habits/**`, `app/habits/manage/GroupManager.tsx`, `lib/habit-scoring.ts`, `lib/services/habits.ts`, `hooks/use-habits.ts`, `hooks/useHabits.ts` |
| **4.5 Personal Tasks** | `app/tasks/{inbox,today,week,workspace}/page.tsx`, `lib/services/tasks.ts`, `hooks/use-tasks.ts`, `lib/task-recurrence.ts`, `components/TaskEditModal.tsx`, `components/TaskCompletionModal.tsx` |
| **4.6 Work Projects & Action Items (SquareShift)** | `app/squareshift/{notes,today,[id]}/page.tsx`, `lib/services/tasks.ts`, `lib/task-recurrence.ts`, `components/TaskEditModal.tsx`, `components/TaskCompletionModal.tsx` |
| **4.7 Workouts, Templates & Timers** | `app/workout/{logger,templates,stopwatch,timer,history/day,history/week}/page.tsx`, `lib/services/workout.ts` |
| **4.8 Nutrition, Hydration & Body Biometrics** | `app/nutrition/{logs,biometrics,library/foods,library/combos}/page.tsx`, `lib/services/diet.ts` |
| **4.9 Skills & Deliberate Practice** | `app/skills/{focus,plan,archive}/page.tsx`, `lib/services/skills.ts`, `lib/services/base.ts` |
| **4.10 Second Brain** | `app/second-brain/{cards,inbox,review}/page.tsx`, `hooks/useBrain.ts`, `lib/blockParser.ts` |
| **4.11 Vehicles & Component Lifecycle** | `app/vehicles/{fuel,service,mileage,components,master}/page.tsx`, `hooks/useVehicles.ts`, `hooks/useVehicleComponents.ts`, `lib/services/vehicles.ts`, `lib/vehicle-calculations.ts`, `lib/services/finance.ts`, `components/VehicleDashboard.tsx` |
| **4.12 Pets & Care Tracking** | `app/pets/{page.tsx,add/page.tsx,pets/page.tsx,pets/[id]/page.tsx}`, `hooks/usePets.ts`, `lib/services/pets.ts`, `lib/services/finance.ts` |
| **4.13 Household Inventory, Warranties & Maintenance** | `app/inventory/page.tsx`, `lib/services/inventory.ts`, `lib/services/base.ts` |
| **4.14 People Directory, Family Heritage & Tamil Kinship** | `app/people/{directory,heritage,relationships,birthdays}/page.tsx`, `lib/services/people.ts`, `lib/services/relationships.ts`, `lib/services/relationshipEngine.ts`, `lib/services/bloodTree.ts`, `lib/types/people.ts` |
| **4.15 Unified Activity Timeline** | `app/activity-timeline/{timeline,day,add-activity}/page.tsx`, `lib/services/activity.ts`, `hooks/use-activity.ts` |
| **4.16 Cross-Domain Analytics, Correlations & Life Reviews** | `components/reports/UnifiedReportEngine.tsx`, `components/reports/WeeklyLifeReviewModal.tsx`, `components/VehicleDashboard.tsx`, `app/reports/{nutrition,correlations,summary/weekly,summary/monthly,summary/yearly}/page.tsx`, `app/api/ai/correlations/route.ts` |
| **4.17 System Settings, Notifications, AI Usage & Backups** | `app/settings/page.tsx`, `app/tokens-usage/page.tsx`, `public/sw.js`, `app/manifest.ts`, `lib/ai/pricing.ts`, `app/api/export-backup/route.ts`, `app/api/push/**`, `app/api/ai/{stats,tokens,pricing}/route.ts` |

---

## 6. Logic That Must Be Preserved During Redesign

### 6.1 Auth, Passcodes & Vault Contracts
- **AI Passcode Gate**: `APP_PASSCODE` env var checked against `x-app-passcode` header in `/api/ai/process`, `/api/ai/batch-record`, and `/api/ai/undo` (returns `401` on mismatch; bypassed if unset). Client stores passcode in `localStorage["resiliessance_ai_passcode"]`.
- **Zero-Knowledge Financial Vault (`lib/vault.ts`)**: Client-side `PBKDF2` (SHA-256, 100k iterations) + `AES-GCM-256` (`enc:v1:<salt>:<iv>:<cipher>`). Master PIN (min 4 chars) is stored only in `sessionStorage["resiliessance_vault_session"]`. `copyToClipboardSecure` auto-wipes clipboard after 30s. Encrypted fields in `accounts/page.tsx`: `card_pin`, `card_cvv`, `nb_pass`, `nb_txn`, `mb_pass`, `mb_mpin`, `mb_txn` (plus `card_no` and `nb_user` supported in `liquidity/page.tsx` `SecretRow`).

### 6.2 `localStorage` & `sessionStorage` Keys
Preserve exact key names to prevent data/preference loss for existing users:
- `sessionStorage`: `resiliessance_vault_session`
- `localStorage`:
  - `resiliessance_ui_theme`, `resiliessance_last_backup`, `resiliessance_morning_briefing_expanded`
  - `resiliessance_ai_passcode`, `resiliessance_active_model`, `resiliessance_agent_chat_history`
  - `resiliessance_sequence_templates`, `resiliessance_skill_habit_links`
  - `resiliessance_diet_*` (8 keys: `target`, `food_library_custom`, `logs`, `water_logs`, `combos`, `biometrics_definitions_custom`, `biometrics_logs`, `biometrics_targets`)
  - `resiliessance_people`, `resiliessance_heritage_members`, `resiliessance_tamil_relationship_master`
  - `resiliessance_inventory_items`, `resiliessance_pets_config`, `resiliessance_vehicles_list`, `resiliessance_skills_config` (via `lib/services/base.ts`)

### 6.3 Validation & Business Logic Rules
- **Finance Atomicity & Rollback**: `TransactionsForm.tsx` and `app/finance/subscriptions/page.tsx` update `liquidity.balance` (and linked `vehicle_fuel_logs` / `pet_logs` / `activity_logs`) and delete the created `history_expenses` row on error. `capital/{assets,liabilities,receivables}` must preserve exact balance +/- rules and `remaining` debt/receivable math.
- **Savings Envelopes**: Only `liquidity` accounts with `"savings"` in `tags` (case-insensitive) form the pool; per-goal allocation is capped at `account_balance - sum(other_goal_allocations)`.
- **Habit Scoring & Schedules (`lib/habit-scoring.ts`)**: All 6 statuses, point weights (`+3/+1/-1/-3`), `unlogged_is_success`, event roll-up sync (`syncEventDayToHabitData`), flexible weekly/monthly period bounds, interval math, and Joker constraints (today/yesterday only, monthly `joker_days_limit`) must remain intact.
- **Task Recurrence & Deadlines (`lib/task-recurrence.ts`)**: `processTaskDeadlines` auto-promotes `is_today` and `is_week`; completing a recurring task strips recurrence from the completed row, creates the next pending occurrence, and clones subtasks for personal tasks.
- **Vehicle Calculations (`lib/vehicle-calculations.ts` & `useVehicleComponents.ts`)**: Fuel logs reject `odometer < prevOdo` (when `prevOdo !== 0`), compute trip and full-tank mileage; component replacement runs the 3-step history + service log + baseline reset workflow.
- **Tamil Kinship & Blood Tree (`lib/services/relationshipEngine.ts`, `bloodTree.ts`, `relationships.ts`)**: Preserve Rule 1 (`Machan` = Sister's Husband only), bidirectional parent/spouse/sibling sync, UUID legacy migration in `people.ts`, and `person_id` deduplication in birthdays.
- **AI Privacy & Undo**: `fetchDatabaseNames()` (`lib/ai/matcher.ts`) must never send balances, amounts, or notes; `tools.ts` must remain strictly read-only; `/api/ai/undo` must reverse `liquidity` balances and delete rows in reverse order.

### 6.4 Redesign Product Requirements Not Yet Implemented in Current Codebase
1. **Multi-User Auth & Tenant Isolation**: The current codebase uses a single shared anonymous Supabase client (`lib/supabase.ts`), `USING (true)` RLS policies (`schema.sql`), unauthenticated API routes (`/api/export-backup`, `/api/global-search`, `/api/push/*`, `/api/ai/{agent,stats,tokens,pricing,correlations}`), global singleton keys (`diet_targets.id = "default"`), and un-scoped `localStorage`/`sessionStorage` keys. Implementing multi-user support requires adding user authentication (e.g., Supabase Auth), `user_id` columns + per-user RLS policies across all tables, session validation in `app/api/**` routes, user-scoped `localStorage` keys/memory caches (`lib/services/base.ts`), and defining whether shared/collaborator roles exist alongside private user workspaces.
2. **Currency Standardization (Rupees Only)**: All monetary inputs, calculations, and displays must strictly use Indian Rupees (`₹` / INR via `components/currency.tsx` and `formatINR` in `lib/utils.ts`). Existing `$` labels in `app/vehicles/components/page.tsx` (`Purchase Cost ($)`, `Cost of Replacement ($)`, `$cost.toFixed(2)`) must be converted to `₹`. (Note: `app/tokens-usage/page.tsx` and `lib/ai/pricing.ts` currently format external AI API benchmark telemetry via `formatUsd`—confirm if that telemetry should also be converted/displayed in `₹`.)

### 6.5 Existing Code Quirks / Gaps to Be Aware Of During Re-Implementation
1. **`/reports/tasks` data-gating bug**: In `UnifiedReportEngine.tsx` (lines 541 & 554), `run(['ALL', 'FINANCE', 'HABITS', 'WORKOUT', 'VEHICLES', 'SKILLS'])` omits `'TASKS'`, so `/reports/tasks` loads empty arrays unless `'TASKS'` is added when refactoring.
2. **Budget Plan Save button**: In `app/finance/budget-plan/page.tsx`, `SaveButton` (`type="submit"`) sits outside any `<form>` and lacks `onClick={handleSave}`.
3. **Tasks `showDone` toggle**: In `app/tasks/{inbox,today,week,workspace}/page.tsx`, `showDone` state is toggled in UI, but completed tasks are not rendered in `renderTaskTree` / `renderFilteredList`; also `workspace/page.tsx` sets `is_inbox: !parentId` on add while filtering root tasks by `!t.is_inbox`.
4. **QuickAddPanel vs. AiReviewModal nutrition table**: `components/fab/nlp/executors.ts` writes `nutrition.log` to table `diet_log` (`protein_g/carbs_g/fat_g`), whereas `dietService` and `AiReviewModal` write to `diet_logs` (`protein/carbs/fat`).
5. **Activity Timeline Add Activity fields**: `app/activity-timeline/add-activity/page.tsx` tracks `location`, `people`, `occasion`, `mood`, `time`, `duration` in local state, but `handleSubmit` only sends `{ activity, notes, date, created_at }` to `activityService.addActivityLog`.
6. **Workout Templates "Start" link**: `app/workout/templates/page.tsx` navigates to `/workout?template=${t.id}`, while `app/workout/page.tsx` redirects to `/workout/logger` without forwarding query params.
7. **Unused / duplicate service hooks**: Several modules have services/hooks (`workoutService`, `skillService`, `inventoryService`, `useHabits`, `useTasks`, `useActivity`, `useVehicles`) that pages bypass by querying `supabase` directly.

---

## 7. Separation Note: Pure Presentation vs. Logic/Data Files

### 7.1 Pure Presentation (Safe to Fully Replace Without Logic Extraction)
- **UI Primitives**: `components/ui/{badge,button,card,input,label,select,switch,tabs,SaveButton}.tsx`
- **Presentation Widgets**:
  - `components/SubNav.tsx`, `components/currency.tsx`, `components/MarkdownRenderer.tsx`, `components/ReportsNav.tsx`
  - `components/dashboard/{ActionCenterPanel,FinancialSummaryPanel,HabitTrackerPanel,PetWellnessPanel,SkillsFocusPanel,SquareShiftProjectsPanel,VehicleFleetPanel,WorkoutVolumePanel}.tsx`
  - `app/quick-add/{daily,weekly,monthly}/page.tsx` (presentation + static `router.push`)
- **Thin Redirect / Wrapper Pages**:
  - `app/finance/page.tsx`, `app/finance/daily-entry/page.tsx`, `app/finance/transactions/page.tsx`, `app/finance/transactions/{expense,income,transfer}/page.tsx`, `app/finance/{add-asset,update-asset,add-liability,add-receivable}/page.tsx`
  - `app/habits/page.tsx`, `app/tasks/page.tsx`, `app/squareshift/page.tsx`, `app/activity-timeline/page.tsx`
  - `app/workout/page.tsx`, `app/workout/history/page.tsx`, `app/nutrition/page.tsx`, `app/nutrition/library/page.tsx`, `app/skills/page.tsx`, `app/second-brain/page.tsx`
  - `app/vehicles/page.tsx`, `app/people/page.tsx`, `app/reports/page.tsx`, `app/reports/summary/page.tsx`, `app/reports/summary/layout.tsx`
  - `app/reports/{all,finance,habits,workout,vehicles,tasks,skills,pets}/page.tsx`

### 7.2 Pure Logic, Services, Hooks & API Routes (Keep Intact, Reuse Behind New UI)
- **API Routes**: All 13 files under `app/api/**/route.ts`
- **Services & Types**: `lib/supabase.ts`, `lib/utils.ts`, `lib/vault.ts`, `lib/types/{index,people}.ts`, `lib/services/{base,finance,habits,tasks,activity,workout,diet,skills,vehicles,pets,inventory,people,relationships,relationshipEngine,bloodTree}.ts`
- **Domain Engines & AI**: `lib/habit-scoring.ts`, `lib/task-recurrence.ts`, `lib/vehicle-calculations.ts`, `lib/blockParser.ts`, `lib/ai/{config,gemini,matcher,model-preference,pricing,prompts}.ts`, `lib/ai/agent/{engine,tools}.ts`, `components/fab/nlp/{intents,parseIntent,clarifyEngine,executors}.ts`
- **Hooks**: `hooks/{use-habits,useHabits,use-tasks,use-activity,use-finance,useBrain,usePets,useVehicles,useVehicleComponents}.ts`
- **Icon/Status Helpers**: `lib/habit-ui-utils.tsx`, `lib/navigation.tsx` (replace visual icons/tabs as needed by new design)

### 7.3 Mixed UI + Logic Files (Must Extract/Preserve Logic, Replace Only UI)
All remaining pages and interactive components currently embed Supabase queries, validation, timers, or business rules inside UI components. During the redesign, extract their data/mutation logic into `hooks/*` or `lib/services/*` before replacing the JSX:
- **Shell & Modals**: `app/layout.tsx`, `components/{shell,header,sidebar,PageHeader,PageWrapper,PullToRefresh,SectionNav,LoadingScreen,dialog-provider,MasterPinModal,SearchableSelect,Select,theme-provider,theme-switcher,TaskCompletionModal,TaskEditModal,VehicleDashboard}.tsx`
- **Dashboard & Reports**: `app/page.tsx`, `components/dashboard/{MorningBriefingCard,FocusTasksPanel,BrainReviewWidget}.tsx`, `components/reports/{UnifiedReportEngine,WeeklyLifeReviewModal}.tsx`
- **FAB & AI Panels**: `components/fab/{FloatingActionButton,SearchPanel,QuickAddPanel,VoicePanel}.tsx`, `components/ai/{PasscodeModal,AiReviewModal,DataAgentChat}.tsx`
- **All Feature Pages**:
  - `app/settings/page.tsx`, `app/tokens-usage/page.tsx`
  - `app/finance/transactions/TransactionsForm.tsx`, `app/finance/{liquidity,accounts,savings,subscriptions,net-worth,current-budget,budget-plan,view-assets,view-liability,view-receivable}/page.tsx`, `app/finance/capital/{assets,liabilities,receivables}/page.tsx`
  - `app/habits/{daily-log,event-log,view,add,manage}/page.tsx`, `app/habits/manage/{[id],groups,inactive}/page.tsx`, `app/habits/manage/GroupManager.tsx`
  - `app/tasks/{inbox,today,week,workspace}/page.tsx`, `app/squareshift/{notes,today,[id]}/page.tsx`, `app/activity-timeline/{timeline,day,add-activity}/page.tsx`
  - `app/workout/{logger,templates,stopwatch,timer,history/day,history/week}/page.tsx`, `app/nutrition/{logs,biometrics,library/foods,library/combos}/page.tsx`
  - `app/skills/{focus,plan,archive}/page.tsx`, `app/second-brain/{cards,inbox,review}/page.tsx`
  - `app/vehicles/{fuel,service,mileage,components,master}/page.tsx`, `app/pets/{page.tsx,add/page.tsx,pets/page.tsx,pets/[id]/page.tsx}`
  - `app/people/{directory,heritage,relationships,birthdays}/page.tsx`, `app/inventory/page.tsx`
  - `app/reports/{nutrition,correlations,summary/weekly,summary/monthly,summary/yearly}/page.tsx`
