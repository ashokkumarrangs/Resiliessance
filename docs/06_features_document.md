# Features Document: Resiliessance Comprehensive Product Catalogue

**Document Version:** 2.0 (Exhaustive System Audit)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Product Overview & Architecture Philosophy

Resiliessance is an enterprise-grade personal operating system that eliminates fragmented life-tracking tools by unifying 18 interconnected functional domains into a cohesive, high-performance web and PWA platform. 

Every module is built with optimistic client updates, domain-driven services, relational data integrity, and a unified design system powered by Tailwind CSS v4 and Radix UI.

---

## 2. Exhaustive Feature Matrix by Domain

### 2.1 Personal Finance (`/finance`)
A complete double-entry-capable personal treasury management and wealth tracking suite.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Transactions Engine** | `/finance/transactions/expense` | Delivered | Logs and categorizes daily expenses, income credits, and inter-account transfers. Supports payment method, vendor, notes, and tags. |
| **Income Tracker** | `/finance/transactions/income` | Delivered | Records regular salaries, freelance disbursements, dividends, and windfalls with liquidity allocation. |
| **Account Transfers** | `/finance/transactions/transfer` | Delivered | Atomically moves funds between accounts (e.g., Checking to High-Yield Savings) with zero double-counting. |
| **Subscriptions & Recurring Outflows** | `/finance/subscriptions` | Delivered | Monitors software, memberships, utilities, and loan repayments with frequency (`monthly`, `quarterly`, `yearly`), next due date, status (`active`, `paused`), and linked liquidity account. |
| **Liquidity & Treasury** | `/finance/liquidity` | Delivered | Real-time balance sheet of cash, checking accounts, digital wallets, and high-yield savings accounts with currency and tagging. |
| **Liabilities & Debt Management** | `/finance/view-liability`, `/finance/add-liability` | Delivered | Tracks credit card balances, mortgages, personal loans, and credit lines including interest rates and minimum monthly obligations. |
| **Receivables & Debtors** | `/finance/view-receivable`, `/finance/add-receivable` | Delivered | Manages money lent to individuals or entities, expected repayment dates, and settlement logs. |
| **Fixed & Investment Assets** | `/finance/view-assets`, `/finance/add-asset`, `/finance/update-asset` | Delivered | Records tangible assets (real estate, vehicles, electronics) and financial investments (equities, mutual funds, gold) with valuation history. |
| **Savings Goals & Envelope Allocations** | `/finance/savings` | Delivered | Virtual envelope budgeting allowing users to partition existing bank account balances toward target funds (Emergency Fund, Travel, Capital Purchases) without opening separate bank accounts. |
| **Budget Planning & Variance** | `/finance/budget-plan`, `/finance/current-budget` | Delivered | Sets monthly category and subcategory spending ceilings and visualizes real-time spend vs budget variance. |
| **Net Worth Historical Ledger** | `/finance/net-worth` | Delivered | Real-time aggregated balance sheet calculation: $\text{Liquidity} + \text{Assets} + \text{Receivables} - \text{Liabilities}$, with trendline charting. |
| **Daily Financial Entry** | `/finance/daily-entry` | Delivered | Streamlined rapid finance capture sheet for end-of-day reconciliation. |

---

### 2.2 Habits & Habit Formation (`/habits`)
Advanced behavioral adherence system with non-punitive rest algorithms and streak protection.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Daily Habit Check-in** | `/habits/daily-log` | Delivered | Interactive daily matrix for rapid completion toggling with instant visual state feedback and celebratory haptics. |
| **Habit Event Log** | `/habits/event-log` | Delivered | Chronological audit log of every habit execution timestamp and quantitative measurement. |
| **Habit Analytics & Heatmaps** | `/habits/view` | Delivered | Multi-month GitHub-style adherence heatmaps, success rate percentages, and streak tracking. |
| **Habit Configuration & Creation** | `/habits/add`, `/habits/manage/[id]` | Delivered | Defines target thresholds (e.g. 2000 ml, 10 pages), units, categories, and evaluation modes. |
| **Flexible & Custom Frequencies** | `/habits/manage` | Delivered | Supports fixed daily, specific days of week (e.g., Mon/Wed/Fri), recurring intervals (every N days), and flexible targets (e.g., 3 times per week). |
| **Habit Grouping & Categorization** | `/habits/manage/groups` | Delivered | Organizes habits into life areas: Health & Fitness, Deep Work, Mindset, Household. |
| **Inactive & Archived Habits** | `/habits/manage/inactive` | Delivered | Temporarily pauses seasonal or completed habits without losing historical data or corrupting historical streaks. |
| **Algorithmic Scoring Engine** | `lib/habit-scoring.ts` | Delivered | Evaluates logs against 6 discrete states: `Success`, `Tolerance` (buffer zone), `Critical`, `Failure`, `Joker`, and `Not Entered` (scheduled rest day). |
| **Joker Card Streak Protection** | `lib/habit-scoring.ts` | Delivered | Configurable `joker_days_limit` allowing users to claim rest/illness passes that preserve streak numbers while maintaining authentic logs. |

---

### 2.3 Workout & Resistance Training (`/workout`)
Gym-tested strength training and physical fitness execution cockpit.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Live Workout Logger** | `/workout/logger` | Delivered | Real-time set-by-set workout recording. Tracks exercise, set number, weight lifted, completed reps, RPE, and notes. |
| **Routine Templates** | `/workout/templates` | Delivered | Creates reusable multi-exercise workout routines (e.g., "Push Day A", "Heavy Pull", "Leg Hypertrophy") with ordered sequences and prescribed target sets. |
| **Interactive Stopwatch** | `/workout/stopwatch` | Delivered | Precision high-contrast digital stopwatch for timing exercises, isometric holds, and circuits. |
| **Rest Interval Timer** | `/workout/timer` | Delivered | Countdown timer with audible and visual alerts for between-set recovery periods (30s, 60s, 90s, 120s, 180s presets). |
| **Workout History (Day & Week)** | `/workout/history`, `/workout/history/day`, `/workout/history/week` | Delivered | Historical calendar and detail view of completed sessions, total tonnage lifted, volume per muscle group, and progression notes. |

---

### 2.4 Nutrition & Biometrics (`/nutrition`)
Nutritional accounting and physical biometric monitoring engine.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Daily Food & Meal Log** | `/nutrition/logs` | Delivered | Logs daily food intake grouped by meal timings (Breakfast, Lunch, Dinner, Snacks) with serving sizes and timestamps. |
| **Macronutrient & Calorie Engine** | `lib/services/diet.ts` | Delivered | Calculates real-time totals for Protein, Carbohydrates, Dietary Fats, and Total Kcal with progress bars against daily targets. |
| **Biometrics & Body Measurement** | `/nutrition/biometrics` | Delivered | Logs body weight, body fat percentage, waist/chest measurements, and displays visual progress trendlines over time. |
| **Food Library** | `/nutrition/library/foods` | Delivered | Personal database of frequently consumed foods with calibrated per-serving calories and macronutrient ratios. |
| **Meal Combos & Recipes** | `/nutrition/library/combos` | Delivered | Saves grouped items as single reusable combos (e.g., "Post-Workout Shake", "Standard Oatmeal Bowl") for 1-click batch logging. |

---

### 2.5 Second Brain & Knowledge Management (`/second-brain`)
Personal Zettelkasten knowledge repository with spaced repetition review.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Knowledge Cards** | `/second-brain/cards` | Delivered | Markdown-supported atomic knowledge cards categorized into 7 card types: `fleeting`, `idea`, `book_note`, `quote`, `article`, `insight`, and `concept`. |
| **Quick Inbox** | `/second-brain/inbox` | Delivered | Unprocessed brain dump capture zone for rapid thought entry before formal categorization and tagging. |
| **Bi-directional Knowledge Graph** | `brain_links` | Delivered | Links cards together via two-way relational edges (`from_card_id` -> `to_card_id`) creating an interconnected knowledge web. |
| **Spaced Repetition Review Queue** | `/second-brain/review` | Delivered | Algorithmic flashcard review engine based on the SuperMemo SM-2 algorithm, scheduling card resurfacing via `next_review_date` and `review_interval_days`. |
| **Tagging & Source Attribution** | `/second-brain/cards` | Delivered | Multi-tag classification and reference attribution (author, book title, web URL). |

---

### 2.6 People, Kinship & Tamil Heritage (`/people`)
Comprehensive contact directory, pedigree family tree, and cultural kinship terminology engine.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Contact Directory** | `/people/directory` | Delivered | Personal Rolodex tracking names, phone numbers, email addresses, birthdays, employment details, relationship categories, avatar colors, and notes. |
| **Heritage Blood Tree** | `/people/heritage` | Delivered | Interactive graphical ancestral tree canvas mapping parents (`father_id`, `mother_id`), spouses (`spouse_id`), and siblings (`sibling_ids[]`). |
| **Kinship Graph Traversal Engine** | `lib/relationshipEngine.ts` | Delivered | Algorithmic bidirectional graph search that calculates Lowest Common Ancestors (LCA), generation distance offsets, and cross-branch lineage vectors. |
| **Tamil Relationship Master** | `/people/relationships` | Delivered | Dictionary and calculator encoding 40+ traditional Tamil kinship terms (*Periyappa, Chithi, Athai, Machan, Mama, Kolunthanar*) taking into account relative age order, paternal/maternal branch, and speaker gender. |
| **Birthdays Calendar** | `/people/birthdays` | Delivered | Chronological list of upcoming birthdays with age calculations and milestone alerts. |

---

### 2.7 Tasks & SquareShift Workspace (`/tasks`, `/squareshift`)
Hybrid GTD (Getting Things Done) task management and deep-work project tracker.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Task Inbox** | `/tasks/inbox` | Delivered | Unscheduled task capture zone for incoming to-dos awaiting priority triage and due dates. |
| **Today's Focus View** | `/tasks/today` | Delivered | Curated list of tasks due today or explicitly starred for today's execution. |
| **Weekly Schedule View** | `/tasks/week` | Delivered | 7-day planning calendar displaying task deadlines, scheduled routines, and workload distribution. |
| **Task Workspace Grid** | `/tasks/workspace` | Delivered | Kanban-style or categorized workspace grouping tasks by project and context tags. |
| **Task Recurrence Engine** | `lib/task-recurrence.ts` | Delivered | Automatically advances due dates upon completion based on daily, weekly, monthly, or interval anchor recurrence rules. |
| **SquareShift Project Workspaces** | `/squareshift/[id]` | Delivered | Dedicated project execution spaces with action tasks, milestone markers, and markdown project notes (`/squareshift/notes`). |
| **High Priority & Today Flags** | `action_tasks` | Delivered | Dedicated fast-filtering flags for rapid daily triage on SquareShift projects. |

---

### 2.8 Vehicles & Fleet Management (`/vehicles`)
Asset lifecycle management and component degradation monitoring for motor vehicles.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Vehicle Fleet Master** | `/vehicles/master` | Delivered | Multi-vehicle registry tracking make, model, year, VIN, license plate, and current odometer reading. |
| **Fuel & Mileage Logs** | `/vehicles/fuel` | Delivered | Fuel receipt logs recording odometer reading, fuel quantity, total cost, fuel station, and automatic fuel economy calculation. |
| **Service & Repair Records** | `/vehicles/service` | Delivered | Full service history capturing date, service center, work performed, invoice amounts, and technician notes. |
| **Mileage & Usage Tracker** | `/vehicles/mileage` | Delivered | Daily/weekly odometer update log for monitoring travel distance and commuting patterns. |
| **Component Wear Lifespan Engine** | `/vehicles/components` | Delivered | Tracks degradation of wear items (Engine Oil, Brake Pads, Tires, Filters) using dual thresholds: distance traveled vs elapsed months since installation. |
| **Component Replacement History** | `vehicle_component_history` | Delivered | Permanent audit trail of retired components, lifetime distance achieved, service duration, and replacement costs. |

---

### 2.9 Inventory, Warranties & Asset Maintenance (`/inventory`)
Physical asset cataloging, warranty alerting, and recurring servicing tracker.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Item & Asset Catalog** | `/inventory` | Delivered | Inventory tracker capturing item name, category, storage location, purchase date, purchase price, serial number, and model number. |
| **Warranty Tracker** | `inventory_items` | Delivered | Monitors warranty providers, warranty durations, and expiry dates with automated alerts at 30 days and 7 days prior to expiration. |
| **Asset Maintenance Schedules** | `asset_maintenance_schedules` | Delivered | Defines recurring servicing cycles for home appliances, electronics, and tools (e.g. AC service every 6 months, RO water filter replacement every 12 months). |
| **Maintenance Execution Logs** | `asset_maintenance_logs` | Delivered | Historical records of completed maintenance tasks with dates, servicing costs, and notes. |
| **Purchase Wishlist** | `inventory_wishlist` | Delivered | Prioritized wishlist (`high`, `medium`, `low`) with estimated prices, product URLs, desired storage location, and linked savings goals. |

---

### 2.10 Skills & Mastery Ledger (`/skills`)
Deliberate practice and competency tracker.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Focus Skills** | `/skills/focus` | Delivered | Active competencies currently being developed with target hours, practice frequency, and progress indicators. |
| **Learning Plans & Milestones** | `/skills/plan` | Delivered | Structured step-by-step curriculum with specific learning outcomes and resource links. |
| **Archived & Mastered Skills** | `/skills/archive` | Delivered | Historical catalogue of acquired skills and achieved milestones. |
| **Practice Time Logging** | `lib/services/skills.ts` | Delivered | Logs practice session durations, technique focus, and instructor/self feedback. |

---

### 2.11 Pets & Animal Care (`/pets`)
Veterinary records and daily pet husbandry manager.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Pet Profiles** | `/pets/pets`, `/pets/pets/[id]` | Delivered | Pet biodata: species, breed, date of birth, microchip number, weight history, and dietary restrictions. |
| **Add & Manage Pets** | `/pets/add` | Delivered | Registration wizard for new household animals. |
| **Care & Medication Logs** | `lib/services/pets.ts` | Delivered | Daily feeding notes, behavioral observations, medication dosages, and veterinary vaccination schedules. |

---

### 2.12 Activity Timeline (`/activity-timeline`)
Unified cross-domain chronological life event stream.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Omni Activity Timeline** | `/activity-timeline/timeline` | Delivered | Aggregated chronological feed merging events from all modules: habit completions, workouts, meal logs, expenses, task finishes, and vehicle logs. |
| **Day at a Glance** | `/activity-timeline/day` | Delivered | Single-day executive summary view visualizing all actions completed on any chosen calendar day. |
| **Manual Activity Logger** | `/activity-timeline/add-activity` | Delivered | Direct manual event logger for recording significant life moments, journal entries, or ad-hoc events. |

---

### 2.13 Quick-Add Omni-Entry Launchers (`/quick-add`)
High-speed entry interface eliminating navigation friction.

| Feature | Route | Status | Description |
|---|---|---|---|
| **Daily Quick-Add Grid** | `/quick-add/daily` | Delivered | High-speed launcher grid containing direct shortcut cards for the most frequent daily entries (Habits, Expenses, Meals, Tasks). |
| **Weekly Quick-Add Sheet** | `/quick-add/weekly` | Delivered | Weekly planning and batch-entry grid for scheduling recurring commitments. |
| **Monthly Quick-Add Sheet** | `/quick-add/monthly` | Delivered | Monthly financial budgeting and recurring target configuration sheet. |
| **Natural Language Block Parser** | `lib/blockParser.ts` | Delivered | One-line text input parser parsing strings like `"expense 45 Groceries Whole Foods"` or `"task Call doctor due tomorrow priority high"` into structured records. |

---

### 2.14 Reports & Cross-Domain Analytics (`/reports`)
Comprehensive multi-timeframe analytics and correlation intelligence.

| Feature | Route | Status | Description |
|---|---|---|---|
| **All-in-One Report Hub** | `/reports/all` | Delivered | Consolidated dashboard view summarizing key performance indicators across all active modules. |
| **Domain-Specific Reports** | `/reports/finance`, `/reports/habits`, `/reports/workout`, `/reports/nutrition`, `/reports/vehicles`, `/reports/tasks`, `/reports/skills`, `/reports/pets` | Delivered | Deep-dive statistical analyses with Recharts visualizations for each respective domain. |
| **Periodic Summary Reports** | `/reports/summary/weekly`, `/reports/summary/monthly`, `/reports/summary/yearly` | Delivered | Executive roll-up reports comparing performance, spending, and consistency across weeks, months, and calendar years. |
| **Cross-Domain Correlations** | `/reports/correlations` | Delivered | Statistical correlation engine discovering relationships between distinct life variables (e.g. sleep duration vs habit success, workout frequency vs monthly mood, expenditure vs stress). |

---

### 2.15 Global Search, Navigation & Shell (`app/page.tsx`, `components/`)
Platform shell and navigation ergonomics.

| Feature | Route / Component | Status | Description |
|---|---|---|---|
| **Dashboard Cockpit** | `app/page.tsx` | Delivered | Primary home screen presenting Today's Agenda, Life Score, urgent reminders, financial summary, and quick action dock. |
| **Global Omni-Search** | `/api/global-search` | Delivered | Universal full-text search indexing Second Brain cards, Tasks, People, Inventory items, and Vehicles with keyboard navigation (`Cmd/Ctrl + K`). |
| **Mobile Navigation Dock** | `components/dock/` | Delivered | iOS/Android optimized floating navigation bar providing one-tap access to Home, Tasks, Quick Add, Finance, and Timeline. |
| **Theme Engine** | `app/settings` | Delivered | Light and true Dark mode support with accessible contrast tokens and theme persistence. |
| **Native Web Push Subscriptions** | `/api/push/` | Delivered | VAPID-based push notification engine delivering alerts for task deadlines, habit check-ins, and warranty expirations to mobile and desktop browsers. |

---

## 3. Product Roadmap & Phased Feature Registry

The future evolution of Resiliessance is mapped to the 17 strategic enhancement groups detailed in `project_report.html`:

```mermaid
flowchart TD
    G1["Phase 1: Foundation & Safety\n(Auth, Multi-User RLS, Key Rotation, Offline Sync)"] --> G2["Phase 2: Rapid Capture & Reminders\n(Voice Input, Apple Health Sync, Push Cron, Morning Brief)"]
    G2 --> G3["Phase 3: Intelligence & Insight\n(Natural Language Q&A, Anomaly Detection, Life Score Engine)"]
    G3 --> G4["Phase 4: Ecosystem & Households\n(Household Accounts, Public Webhooks, Bank Sync)"]
```

### Detailed Group Specifications

1. **Group 01 · Foundation & Safety:** Supabase Auth login screen, multi-tenant RLS policies (`auth.uid() = user_id`), VAPID secret key rotation, offline outbox with Background Sync API, full JSON/CSV data export and automated cloud backups.
2. **Group 02 · Faster Logging:** One-line universal command box on home screen, voice speech-to-text input, Apple Health & Google Fit API sync, sticky defaults ("Same as yesterday" button), expanded monthly quick-add launchers.
3. **Group 03 · Joining the Modules Up:** Unified universal event stream, single entity page for every owned asset or pet (showing financial expenses + maintenance + future schedule), universal cross-module tagging, 30-day recycle bin and undo stack.
4. **Group 04 · Planning Ahead:** Connected OKR goals linking daily habits and savings allocations, unified drag-and-drop calendar view combining workouts, bills, tasks, and appointments, guided weekly/monthly review walkthroughs.
5. **Group 05 · Insight & AI:** Confidence indicators for data estimates, heuristic anomaly detection (spending spikes, missed habit trends), unified single Life Score composite metric, plain English conversational Q&A assistant ("How much did I spend on dining out last month?").
6. **Group 06 · Reminders That Work:** Automated scheduled push cron engine, daily morning briefing notification, quiet hours enforcement, and smart streak rescue warnings.
7. **Group 07 · Deeper Money Tools:** Multi-currency support, automated depreciation calculation for fixed assets, investment portfolio dividend tracking, and envelope rollover logic.
8. **Group 08 · More Than One Person:** Household accounts with permissions, shared grocery wishlists, chore assignments, and external REST API / webhook integration.
9. **Group 09 · What to Drop / Streamline:** Postpone complex gamification engine, consolidate reports into 2 clean timeframes (Weekly and Monthly), standardize report tab styles.
10. **Groups 10–17 · UX Ergonomics & Polish:** 5 standardized typography sizes, elimination of all-caps micro-labels, bottom-sheet sliding drawers, iOS viewport zoom prevention, pull-to-refresh, tactile haptic feedback, accessible color contrasts, and custom user accent palettes.
