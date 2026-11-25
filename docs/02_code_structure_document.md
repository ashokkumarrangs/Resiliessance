# Code Structure Document: Resiliessance Complete Repository Map

**Document Version:** 2.0 (Exhaustive Codebase Inventory)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Complete Repository Directory Tree

```
Resiliessance/
├── app/                                # Next.js 16 App Router pages, layouts, and API routes
│   ├── activity-timeline/              # Cross-domain chronological event stream
│   │   ├── add-activity/               # Manual event logging form
│   │   ├── day/                        # Single-day executive summary view
│   │   ├── timeline/                   # Infinite scroll multi-domain event feed
│   │   └── page.tsx                    # Activity timeline index
│   ├── api/                            # Edge Serverless API route handlers
│   │   ├── generate-vapid/             # Generates VAPID public/private keypairs
│   │   ├── global-search/              # Omni full-text search across all modules
│   │   └── push/                       # Web Push notification endpoints
│   │       ├── config/                 # Returns public VAPID configuration
│   │       ├── send/                   # Encrypts and dispatches push payloads
│   │       └── subscribe/              # Registers/unregisters client push subscriptions
│   ├── finance/                        # Personal finance, treasury & wealth management
│   │   ├── accounts/                   # Account management overview
│   │   ├── add-asset/                  # Asset creation form
│   │   ├── add-liability/              # Debt & liability registration
│   │   ├── add-receivable/             # Debtors & loans given entry form
│   │   ├── budget-plan/                # Monthly spending target setup
│   │   ├── capital/                    # Capital breakdown overview
│   │   │   ├── assets/                 # Fixed & liquid assets balance sheet
│   │   │   ├── liabilities/            # Amortization and liability tracking
│   │   │   └── receivables/            # Outstanding receivables
│   │   ├── current-budget/             # Real-time spend vs budget variance
│   │   ├── daily-entry/                # End-of-day rapid transaction reconciliation
│   │   ├── liquidity/                  # Cash, checking, savings, and wallets
│   │   ├── net-worth/                  # Aggregated historical wealth trajectory
│   │   ├── savings/                    # Virtual envelope savings allocations & goals
│   │   ├── subscriptions/              # Recurring bills, utilities, and subscriptions
│   │   ├── transactions/               # Unified transaction processing
│   │   │   ├── expense/                # Outflow transaction logger
│   │   │   ├── income/                 # Inflow credit logger
│   │   │   └── transfer/               # Inter-account fund transfers
│   │   ├── update-asset/               # Asset revaluation & updates
│   │   ├── view-assets/                # Asset portfolio view
│   │   ├── view-liability/             # Liability detail view
│   │   └── view-receivable/            # Receivable detail view
│   ├── habits/                         # Behavioral habit adherence system
│   │   ├── add/                        # Habit registration wizard
│   │   ├── daily-log/                  # Daily completion matrix
│   │   ├── event-log/                  # Chronological habit execution log
│   │   ├── manage/                     # Habit lifecycle manager
│   │   │   ├── [id]/                   # Habit configuration editor
│   │   │   ├── groups/                 # Category and group organizer
│   │   │   └── inactive/               # Paused and seasonal habits
│   │   └── view/                       # Multi-month heatmaps and streak analytics
│   ├── inventory/                      # Physical inventory, warranties, and maintenance
│   │   └── page.tsx                    # Asset registry, warranties, and wishlist
│   ├── nutrition/                      # Nutrition, meal sequencing, and biometrics
│   │   ├── biometrics/                 # Body weight, body fat, and measurements
│   │   ├── library/                    # Food and recipe database
│   │   │   ├── combos/                 # Grouped meal recipes
│   │   │   └── foods/                  # Calibrated food items database
│   │   └── logs/                       # Daily meal logger & macronutrient summary
│   ├── people/                         # Contact directory, family tree, and Tamil kinship
│   │   ├── birthdays/                  # Upcoming birthdays calendar
│   │   ├── directory/                  # Rolodex with tags, categories, and contact info
│   │   ├── heritage/                   # Graphical ancestral blood tree canvas
│   │   └── relationships/              # Tamil relationship calculator & dictionary
│   ├── pets/                           # Pet profiles, daily logs, and veterinary health
│   │   ├── add/                        # Pet registration form
│   │   ├── pets/                       # Pet profiles list
│   │   │   └── [id]/                   # Individual pet medical & feeding log
│   │   └── page.tsx                    # Pet module overview
│   ├── quick-add/                      # High-speed omni-entry modal interface
│   │   ├── daily/                      # Rapid daily shortcut launcher
│   │   ├── monthly/                    # Monthly targets entry sheet
│   │   └── weekly/                     # Weekly planning sheet
│   ├── reports/                        # Multi-timeframe analytics & correlation intelligence
│   │   ├── all/                        # Master KPI executive dashboard
│   │   ├── correlations/               # Cross-domain statistical correlation engine
│   │   ├── finance/                    # Spending trends, income, and category breakdown
│   │   ├── habits/                     # Habit consistency & adherence reports
│   │   ├── nutrition/                  # Caloric and macronutrient distribution reports
│   │   ├── pets/                       # Pet expense and health logs report
│   │   ├── skills/                     # Skill practice hours & milestone trajectory
│   │   ├── summary/                    # Executive roll-up summaries
│   │   │   ├── monthly/                # Monthly comparative reviews
│   │   │   ├── weekly/                 # Weekly progress summaries
│   │   │   └── yearly/                 # Annual year-in-review analytics
│   │   ├── tasks/                      # Task completion velocity and backlog stats
│   │   ├── vehicles/                   # Fuel consumption, mileage, and cost reports
│   │   └── workout/                    # Strength progression and volume reports
│   ├── second-brain/                   # Zettelkasten knowledge base & spaced repetition
│   │   ├── cards/                      # Atomic knowledge card repository
│   │   ├── inbox/                      # Quick capture inbox
│   │   └── review/                     # Spaced repetition review queue (SM-2)
│   ├── settings/                       # System settings, notifications, theme engine
│   ├── skills/                         # Skill acquisition & mastery ledger
│   │   ├── archive/                    # Mastered and inactive skills
│   │   ├── focus/                      # Active skills under deliberate practice
│   │   └── plan/                       # Structured learning curriculum
│   ├── squareshift/                    # SquareShift workspace & deep-work projects
│   │   ├── [id]/                       # Project workspace, action tasks, and milestones
│   │   ├── notes/                      # Markdown project documentation
│   │   └── today/                      # Today's action tasks focus list
│   ├── tasks/                          # General GTD task management suite
│   │   ├── inbox/                      # Unsorted task triage
│   │   ├── today/                      # Priority today to-dos
│   │   ├── week/                       # 7-day schedule calendar
│   │   └── workspace/                  # Categorized task grid
│   ├── vehicles/                       # Fleet manager, fuel logs, and component wear
│   │   ├── components/                 # Dual-threshold wear degradation engine
│   │   ├── fuel/                       # Fuel receipts and efficiency calculation
│   │   ├── master/                     # Fleet registry and vehicle profiles
│   │   ├── mileage/                    # Odometer log history
│   │   └── service/                    # Maintenance records and repair receipts
│   ├── workout/                        # Resistance training suite
│   │   ├── history/                    # Historical workout logs
│   │   │   ├── day/                    # Single workout detailed breakdown
│   │   │   └── week/                   # Weekly training volume view
│   │   ├── logger/                     # Real-time workout execution sheet
│   │   ├── stopwatch/                  # High-contrast precision workout stopwatch
│   │   ├── templates/                  # Routine builder (exercises, sets, target reps)
│   │   └── timer/                      # Recovery interval rest countdown timer
│   ├── globals.css                     # Tailwind CSS v4 design tokens and base styles
│   ├── layout.tsx                      # Root HTML shell, providers, theme script
│   ├── manifest.ts                     # Web App Manifest for mobile PWA installation
│   └── page.tsx                        # Dashboard home: Today's agenda, Life Score, metrics
├── components/                         # Reusable React UI components and layouts
│   ├── ui/                             # Primitives (Dialog, Button, Card, Dropdown, Table, Input, etc.)
│   ├── dock/                           # Floating bottom navigation dock for mobile/desktop
│   ├── finance/                        # Financial visual widgets, charts, and budget bars
│   ├── habits/                         # Habit matrices, adherence heatmaps, streak badges
│   ├── people/                         # Blood tree canvas, relationship cards
│   └── reports/                        # Recharts correlation graphs and executive summary cards
├── hooks/                              # Custom React hooks (useDialog, usePush, useMobile, etc.)
├── lib/                                # Shared libraries, utilities, algorithms, and services
│   ├── services/                       # Typed business domain services (PostgREST queries)
│   │   ├── activity.ts                 # Activity timeline aggregation
│   │   ├── base.ts                     # Shared query base class
│   │   ├── bloodTree.ts                # Kinship graph generation & ancestor linking
│   │   ├── diet.ts                     # Nutrition, calories, and macros
│   │   ├── finance.ts                  # Accounts, expenses, assets, liabilities, envelopes
│   │   ├── habits.ts                   # Habit data logging and management
│   │   ├── inventory.ts                # Inventory items, maintenance, warranties, wishlist
│   │   ├── people.ts                   # Contacts, family members, birthdays
│   │   ├── pets.ts                     # Pet profiles, daily logs, medications
│   │   ├── relationshipEngine.ts       # Kinship LCA traversal and Tamil terminology resolution
│   │   ├── relationships.ts            # Relationship graph utilities
│   │   ├── skills.ts                   # Practice logs and skill mastery
│   │   ├── tasks.ts                    # Task manager and action tasks
│   │   ├── vehicles.ts                 # Fleet config, fuel, mileage, and components
│   │   └── workout.ts                  # Templates, exercises, sets, and scheduled sessions
│   ├── types/                          # TypeScript interface definitions across all domains
│   ├── blockParser.ts                  # One-line natural language quick-entry parser
│   ├── habit-scoring.ts                # Deterministic habit scoring & streak evaluation
│   ├── habit-ui-utils.tsx              # Habit visual color and icon utilities
│   ├── navigation.tsx                  # Tab navigation registry and routing metadata
│   ├── supabase.ts                     # Supabase client singleton initialization
│   ├── task-recurrence.ts              # Recurrence rules engine calculating next due dates
│   ├── utils.ts                        # Styling (cn / clsx / twMerge) utilities
│   └── vehicle-calculations.ts         # Dual-threshold vehicle component wear calculations
├── public/                             # Static assets, favicon, service worker (sw.js)
├── open-next.config.ts                 # OpenNext configuration for Cloudflare Workers
├── wrangler.jsonc                      # Cloudflare Wrangler deployment configuration
├── next.config.mjs                     # Next.js configuration
├── package.json                        # Dependencies, build scripts, and engine specs
└── schema.sql                          # Complete PostgreSQL database DDL schema and RLS policies
```

---

## 2. Domain Services Breakdown (`lib/services/`)

| Service File | Domain | Key Methods & Exported Responsibilities |
|---|---|---|
| **`finance.ts`** | Personal Finance | `getLiquidityAccounts()`, `saveLiquidityAccount()`, `getExpenses()`, `insertExpense()`, `getAssets()`, `saveAsset()`, `getLiabilities()`, `saveLiability()`, `getBudgetPlans()`, `saveBudgetPlan()`, `getSubscriptions()`, `saveSubscription()` |
| **`habits.ts`** | Habits | `getHabits()`, `getHabitData(date)`, `upsertHabitData()`, `deleteHabitData()`, `saveHabitConfig()` |
| **`diet.ts`** | Nutrition | `getDailyLogs(date)`, `logMeal()`, `deleteMeal()`, `getFoodLibrary()`, `saveFood()`, `getCombos()`, `saveCombo()`, `getBiometrics()`, `logBiometrics()` |
| **`workout.ts`** | Workouts | `getTemplates()`, `saveTemplate()`, `deleteTemplate()`, `getScheduledWorkouts()`, `scheduleWorkout()`, `logWorkoutSession()` |
| **`tasks.ts`** | Tasks | `getTasks()`, `saveTask()`, `updateTaskStatus()`, `deleteTask()`, `getActionTasks()`, `toggleActionTaskToday()`, `toggleActionTaskPriority()` |
| **`relationshipEngine.ts`** | Heritage & Kinship | `findShortestKinshipPath()`, `resolveTamilKinshipTerm()`, `calculateGenerationOffset()`, `getLowestCommonAncestor()` |
| **`bloodTree.ts`** | Family Tree | `buildFamilyGraph()`, `getGenerationalLevels()`, `resolveSpousalBranches()` |
| **`vehicles.ts`** | Vehicles | `getVehicles()`, `saveVehicle()`, `getFuelLogs()`, `insertFuelLog()`, `getComponents()`, `saveComponent()`, `retireComponent()` |
| **`inventory.ts`** | Inventory | `getItems()`, `saveItem()`, `getMaintenanceSchedules()`, `logMaintenance()`, `getWishlist()`, `saveWishlistItem()` |
| **`skills.ts`** | Skills | `getSkills()`, `saveSkill()`, `logPracticeSession()`, `archiveSkill()` |
| **`pets.ts`** | Pets | `getPets()`, `savePet()`, `getPetLogs()`, `logPetCare()`, `getMedications()` |
| **`activity.ts`** | Timeline | `getTimelineActivities()`, `logManualActivity()`, `aggregateCrossDomainEvents()` |

---

## 3. Algorithmic Engines in `lib/`

1. **`lib/blockParser.ts`:** Natural language tokenizer and entity extractor converting strings like `"expense 45 Groceries Whole Foods"` or `"petrol 1200 shell odo 42150"` into structured database records.
2. **`lib/habit-scoring.ts`:** Pure algorithmic engine evaluating habit targets against discrete performance categories: `Success`, `Tolerance`, `Critical`, `Failure`, `Joker`, and `Not Entered`.
3. **`lib/task-recurrence.ts`:** Calculates next due date for recurrent tasks across fixed intervals, specific days of week, or calendar months.
4. **`lib/vehicle-calculations.ts`:** Computes component degradation based on dual thresholds:
   $$\text{Wear} = \max\left(\frac{\Delta \text{Odometer}}{\text{Limit Odo}}, \frac{\Delta \text{Months}}{\text{Limit Months}}\right) \times 100\%$$

---

## 4. Configuration Files & Environment Variables

| Variable / File | Environment | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Client | PostgREST endpoint URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Client | Supabase public anonymous access key |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public / Client | Web Push subscription public key |
| `VAPID_PRIVATE_KEY` | Secret / Server | Web Push payload signing private key |
| `wrangler.jsonc` | Build / Cloudflare | Worker entry (`.open-next/worker.js`), compatibility date, edge assets binding |
| `open-next.config.ts` | Build / OpenNext | Directs OpenNext compiler to package Next.js 16 into Cloudflare Worker bundle |
| `next.config.mjs` | Next.js Engine | Next.js bundler settings, image domains, and optimizations |

---

## 5. Third-Party Dependencies & Versions

- **Next.js:** `16.2.4` (App Router, Server Components)
- **React & React-DOM:** `19.2.4`
- **Supabase Client:** `@supabase/supabase-js` `^2.100.1`
- **Cloudflare & OpenNext:** `@opennextjs/cloudflare` `^1.19.3`, `wrangler` `^4.59.2`
- **Tailwind CSS:** `tailwindcss` `^4.2.1`, `@tailwindcss/postcss` `^4.2.1`
- **UI Primitives:** `radix-ui` `^1.4.3`, `class-variance-authority` `^0.7.1`, `clsx` `^2.1.1`, `tailwind-merge` `^3.5.0`
- **Iconography:** `lucide-react` `^1.7.0`, `@phosphor-icons/react` `^2.1.10`
- **Charts & Visualization:** `recharts` `^3.8.1`
- **Push Notification Encryption:** `@block65/webcrypto-web-push` `^1.0.2`, `web-push` `^3.6.7`
- **Toasts & Feedback:** `sonner` `^2.0.7`
- **Date Arithmetic:** `date-fns` `^4.1.0`

---

## 6. How to Run, Test, and Build Locally

```bash
# 1. Install dependencies
pnpm install

# 2. Start local development server (runs with 2GB Node heap allocated)
pnpm dev

# 3. Run TypeScript typecheck
pnpm typecheck

# 4. Run ESLint code quality checks
pnpm lint

# 5. Build Cloudflare Worker production bundle
pnpm pages:build
```
