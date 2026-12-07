# Product Brief: Resiliessance

---

## 1. Product Overview

**Resiliessance** is an all-in-one personal operating system designed for multiple users to track, connect, and analyze every major area of daily life from a unified system. It solves the fragmentation of juggling separate apps for personal finance, habit tracking, task management, work projects, fitness, nutrition, learning, vehicles, pets, household assets, personal notes, and family relationships. By storing all life data in one connected workspace, actions in one domain automatically update related records in others—such as fuel or pet care spending automatically adjusting financial account balances, or skill practice sessions crediting daily habits. It also provides natural-language capture, a conversational data assistant, cross-domain statistical correlations, and periodic performance reviews so each user can turn raw daily logs into actionable life insights.

---

## 2. Users & Roles

The product is a **multi-user** system where each person accesses their own authenticated account and personal life workspace. Within a user's session, additional security gates protect AI write actions and sensitive financial credentials:

| Role / Access State | Goals | Allowed Actions |
|---|---|---|
| **Unauthenticated Visitor** | Sign up or sign in to access a personal workspace. | Access authentication (sign in / sign up / password or session recovery); no access to personal domain data. |
| **Account Owner (Standard Session)** | Log daily activities, manage finances, tasks, habits, workouts, nutrition, skills, notes, vehicles, pets, inventory, contacts, and review analytics within their own workspace. | Full read/write/delete access across all modules in their workspace, including querying the read-only AI Data Assistant, running correlation analyses, exporting full backups, and configuring push notifications. |
| **Account Owner (AI-Authorized)** | Capture unstructured voice or text logs into structured multi-module entries and revert AI-created batches. | All standard actions plus submitting natural-language text/voice to the AI processing engine, committing AI-generated multi-module batches, and undoing committed AI batches (requires entering the application passcode when configured). |
| **Account Owner (Vault-Unlocked)** | View, copy, or modify sensitive banking and payment credentials stored on financial accounts. | All standard actions plus decrypting, revealing, securely copying, and encrypting masked financial secrets (card numbers, PINs, CVVs, net-banking/mobile-banking credentials) using a client-side Master PIN (minimum 4 characters, held for the active browser session). |
| **Shared / Household / Team Roles** | UNKNOWN (multi-user support is required, but whether users can share workspaces/modules with collaborator or admin roles vs. strictly private isolated accounts is not yet specified). | UNKNOWN |

---

## 3. Platform

- **Platform Type**: Web application installable as a Progressive Web App (PWA), with offline static/navigation caching and Web Push notification support.
- **Target Devices**: **Both iPhone and desktop web** — designed equally for iPhone (mobile Safari / home-screen PWA with one-handed touch workflows and iOS push notifications) and desktop web browsers (wider analytical views, keyboard shortcuts, and mouse/trackpad workflows).

---

## 4. Feature & Capability Inventory

### 4.1 Daily Life Overview & Executive Briefing
- **User Goal**: Get an immediate snapshot of today's priorities, pace against monthly goals, pending obligations, and critical alerts across all domains.
- **Information Involved**:
  - Time-of-day greeting, current date, product version.
  - **Budget Pacing**: Current monthly expenses vs. planned budget (`budget_actual`, `budget_planned`), percentage spent vs. percentage of calendar month elapsed (`burn over pace`, `moderately pacing`, `frugal & under pace`), and Net Worth (`liquidity + assets + receivables - liabilities`).
  - **Habit Summary**: Active habits scheduled for today grouped by category, completed count vs. total scheduled count.
  - **Nutrition Snapshot**: Today's consumed calories, protein, carbs, fat, and fiber vs. daily targets.
  - **Today's Agenda / Focus Tasks**: Combined list of personal tasks and work action items (filtered by `All`, `Personal`, `Work`), high-priority flags, due dates, capped preview list.
  - **Work Projects Summary**: Active projects ordered by open task count, showing pending tasks per project.
  - **7-Day Workout Volume**: Daily training sets and total volume (`weight × reps`) for the trailing 7 days.
  - **Active Focus Skill**: Current focus skill name, monthly session count vs. monthly target, and consecutive practice day streak.
  - **Vehicle Fleet Summary**: Per-vehicle current odometer, lifetime fuel efficiency, cost per kilometer, days until insurance expiry, and days until next service.
  - **Pet Wellness Summary**: Per-pet name, species/breed, calculated age, last activity log, last grooming log, and upcoming wellness due dates.
  - **Spaced-Repetition Knowledge Due**: Count and preview of knowledge entries due for review today.
  - **System Alerts**: Aggregated warnings/errors for expired or expiring vehicle insurance (`< 30 days` warning, `< 0 days` error), overdue/upcoming vehicle service (`< 14 days` warning, `< 0 days` error), overdue work tasks, high-priority pending personal tasks, exceeded monthly budget categories, overdue lent-out inventory items, and overdue/upcoming (`<= 30 days`) pet medical schedules.
- **Actions & Results**:
  - Toggle briefing expanded/collapsed state (persisted locally).
  - Mark any task/work item complete with completion timestamp selection (now, 15m ago, 1h ago, custom date/time).
  - Review and rate a due Second Brain note inline (`Hard` +1 day, `Good` +3 days, `Easy` +7 days).
  - Launch the **Executive Weekly Life Review** summary (computes 0–100 Momentum Score across habits [30], tasks [25], workouts [20], budget discipline [15], and skills [10], plus Markdown export).
  - Navigate to any module's detailed workspace.
- **States**: Loading placeholders; empty states when a domain has no records (e.g., pets hidden if none exist, alerts hidden if none exist, clear review queue state).
- **Business Rules**:
  - Alerts are strictly computed from live thresholds; zero-alert state hides the alert section.
  - Only habits scheduled for today (daily, matching specific weekdays, matching interval, or event-based—excluding flexible weekly/monthly quotas) count toward today's habit completion progress.

---

### 4.2 Quick Capture, Global Search & AI Assistant
- **User Goal**: Rapidly find any record, log an entry via speech or plain text, or ask analytical questions across all personal data.
- **Sub-Capability A: Global Search**
  - **Information Involved**: Search query (text), matching destinations across the product (45 areas), and matching records across 10 domains (up to 5 matches per domain: expenses, personal tasks, work tasks, habits, knowledge entries, workouts, vehicles, pets, inventory items, skills).
  - **Actions & Validation**: Triggers live server search once query length is at least 2 characters (instant client-side matching for navigation destinations). Selecting a result opens the corresponding domain.
  - **States**: Empty prompt, searching, no results, grouped results.
- **Sub-Capability B: Guided Natural-Language Quick Add & Voice Capture**
  - **Information Involved**: Raw text or browser speech-to-text transcript (continuous speech recognition using device locale), parsed intent module (`finance.expense`, `finance.income`, `finance.transfer`, `habit.log`, `task.add`, `workout.log`, `nutrition.log`, `brain.add`, `vehicle.fuel`, `pet.log`, or `unknown`), confidence score, extracted fields, clarifying questions, and dynamic option lists (accounts, expense categories/subcategories, habits, pets, vehicles).
  - **Actions & Results**:
    - *Guided Deterministic Mode*: Parses text locally; auto-fills recognized text/number fields; prompts the user step-by-step only for missing or choice fields; executes creation directly in the target domain.
    - *AI Multi-Event Mode*: Sends text/voice transcript plus name-only reference lists (never balances, amounts, or private notes) to the AI parser. Produces a reviewable batch of 1 or more structured events across 12 modules (the 10 above plus `people.interaction` and `skill.log`), plus proposed new entities (`person`, `habit`, `pet`, `vehicle`), and optionally 1 clarifying question. User can edit any proposed event or approve/reject new entities before committing.
    - *Batch Undo*: Every committed AI batch is logged (`batchId`, raw input, summary, created item IDs) and can be one-click reverted in reverse order—deleting created records and restoring any affected financial account balances.
  - **Validation & Security**:
    - Voice capture requires browser speech recognition support (shows unsupported state otherwise).
    - AI processing, batch recording, and batch undo require the **Application Passcode** if configured on the server (`401` prompts user to enter passcode, optionally remembered on device).
    - Subject to daily AI request quota (429 rate/quota error when exhausted).
- **Sub-Capability C: Conversational Data Agent**
  - **Information Involved**: Multi-turn message history (persisted locally on device), read-only tool execution traces (inspecting expenses, budgets/savings, subscriptions, tasks, habits, inventory, pets, vehicles, workouts, people/notes—explicitly excluding financial vault credentials), token count, and response latency.
  - **Actions & Results**: Ask analytical questions (with suggested prompt starters), inspect which data queries the agent ran, and clear conversation history (with confirmation).
- **Sub-Capability D: Periodic Quick-Launch Hub**
  - Organizes direct entry shortcuts by cadence: Daily (12 actions), Weekly (6 actions), Monthly (7 actions).

---

### 4.3 Finance & Banking Vault
- **User Goal**: Manage all cash/bank accounts, secure credentials, daily cashflow (expenses, income, transfers), recurring bills, budgets, savings envelopes, assets, liabilities, receivables, and net worth. All monetary amounts and displays use **Indian Rupees (`₹` / INR) only**.

#### 4.3.1 Liquidity Accounts & Credential Vault
- **Data Fields**:
  - `account_name` (text, required, unique identifier)
  - `type` (text, e.g., Savings, Credit Card, Cash, Wallet; default `Savings`)
  - `balance` (number, decimal, default `0`)
  - `account_no` (text, optional)
  - `tags` (list of text tags, e.g., `Savings`—case-insensitive `"savings"` tag enrolls the account in the Savings Tracker pool)
  - `notes` (text, optional)
  - **Sensitive Vault Fields** (all optional text/numeric secrets): `card_no`, `card_pin`, `card_cvv`, `nb_user` (net banking user), `nb_pass`, `nb_txn` (net banking txn password), `mb_pass` (mobile banking password), `mb_mpin`, `mb_txn`.
- **Actions & Business Rules**:
  - Create, edit, or delete an account (delete requires confirmation).
  - View total account count, total liquid balance, and average account balance.
  - Saving an account with any non-empty sensitive credential (`card_pin`, `card_cvv`, `nb_pass`, `nb_txn`, `mb_pass`, `mb_mpin`, `mb_txn`) requires the **Master PIN** (minimum 4 characters) and encrypts each secret client-side before storage.
  - Viewing/revealing or copying an encrypted secret prompts for the **Master PIN** if not cached in the current browser session.
  - Copying any secret uses a secure clipboard action that automatically wipes the clipboard after 30 seconds if unchanged.
  - **States**: Loading, empty, locked/Master PIN required, invalid PIN error, decrypted/revealed, saved.

#### 4.3.2 Transactions (Expense, Income, Transfer)
- **Data Fields**:
  - `type` (enum: `Expense` | `Income` | `Transfer`, required)
  - `date` (date, required, max today, default today)
  - `time` (time, required, default now)
  - `account` (text, source account, required)
  - `to_account` (text, destination account—required for `Transfer`, must differ from `account`)
  - `amount` (number > 0, required)
  - `category` (text, required for Expense/Income; auto-set to `"Transfer"` for Transfer)
  - `subcategory` (text, optional; auto-set to `"To: {to_account}"` for Transfer)
  - `particular` (text, optional)
  - `vendor` (text, optional)
  - `place` (text, optional)
  - `tags` (list of text, optional)
  - `notes` (text, optional)
- **Business Rules & Cross-Module Automation**:
  - Pre-fills fields from the most recent transaction of the same type and cascades historical suggestions (`category → subcategory → particular → vendor`).
  - **Account Balance Synchronization**: `Expense` and `Transfer` deduct `amount` from `account`; `Income` adds `amount` to `account`; `Transfer` adds `amount` to `to_account`.
  - **Contextual Vehicle Fuel Trigger**: When logging an `Expense` where `category` is `"Vehicle"`/`"Vehicles"` or `subcategory` is `"Fuel"`/`"Service"`, allows/requires capturing vehicle fuel details (`vehicle_id` required, `odometer` > 0 required, `liters` > 0 required, `station` optional, `full_tank` boolean default true). Validates `odometer >= previous odometer`, calculates trip mileage and full-tank mileage, and links the fuel log to the expense.
  - **Contextual Pet Care Trigger**: When logging an `Expense` where `category` is `"Pet"`/`"Pets"`, allows/requires capturing pet care details (`pet_id` required, `pet_category` [Grooming/Activities/Wellness/Training/Supplies] required, `pet_log_type` required, `pet_next_due_date` required, `pet_notes` optional) and links the pet log to the expense.
  - **Atomic Rollback**: If updating balances or creating the linked vehicle/pet log fails, the newly created transaction is automatically deleted.

#### 4.3.3 Subscriptions & Recurring Payments
- **Data Fields**: `name` (text, required), `type` (enum/text: `Subscription`, `Loan`, `Payment`), `amount` (number > 0, required), `frequency` (`weekly`, `bi-weekly`, `monthly`, `bi-monthly`, `quarterly`, `yearly`, required), `next_due_date` (date, required), `account` (source account, required), `category` (text, optional, defaults `"Subscriptions"`), `subcategory` (text, optional), `vendor` (text, optional), `notes` (text, optional), `status` (`active` | `paused`).
- **Actions & Business Rules**:
  - View monthly forecast (normalizes `monthly`, `quarterly / 3`, `yearly / 12` across active items), active count, next upcoming due item, and overdue highlights (`next_due_date < today`).
  - Create, edit, pause/reactivate, or delete (paused items, with confirmation).
  - **Single or Bulk Log Payment**: Atomically creates an `Expense` transaction, logs a `"Recurring Bill Payment"` activity timeline entry, deducts `amount` from the source account's balance, and advances `next_due_date` by the configured frequency (`+7d`, `+14d`, `+1m`, `+2m`, `+3m`, `+1y`). Rolls back created records on failure.

#### 4.3.4 Budgets & Budget Planning
- **Data Fields**: `month` (`YYYY-MM`, required), `category` (text, required), `subcategory` (text, optional), `planned_amount` (number, required).
- **Capabilities & Rules**:
  - **Current Month Budget Monitor**: Compares `planned_amount` vs. actual `Expense` transactions for the current month at total, category, and subcategory levels, excluding income categories (`Income`, `Salary`, `Business`, `Investments`, `Other Income`, `Bonus`, `Dividend`, `Interest`). Shows remaining allowance and percentage consumed (flags unbudgeted spending when planned is 0 and actual > 0).
  - **Budget Planner**: Separates income categories and expense categories; displays reference previous plan, reference actuals, and editable target month plan per subcategory, plus category share percentages. Supports selecting reference plan month, reference actuals month, and target month (up to 11 months ahead).

#### 4.3.5 Savings Goals & Envelope Allocations
- **Data Fields**:
  - Goal: `name` (text, required), `target_amount` (number > 0, required), `target_date` (date, optional), `category` (text: General, Emergency Fund, Travel, Tech Upgrade, Vehicle, Investment, Lifestyle, Property), `status` (`active` | `completed` | `paused`), `notes` (text, optional).
  - Allocation: `goal_id`, `account_name` (from accounts tagged `"Savings"`), `allocated_amount` (number >= 0).
- **Business Rules**:
  - Only liquidity accounts tagged `"Savings"` contribute to the Savings Pool.
  - Tracks total pool, total allocated, and unallocated balance; displays warning if total allocations exceed current pool balances.
  - Per-goal allocation limits each account's input to `account_balance - allocated_to_other_goals` (`>= 0`); setting an account's allocation to `0` removes that envelope link.
  - Pace calculator computes monthly savings needed (`ceil(remaining / months_to_target)`) or `"Goal Achieved!"` / `"Target month reached!"`.
  - Active goals whose allocated amount reaches `target_amount` can be marked `completed`; goals can be paused, resumed, edited, or deleted (with confirmation).

#### 4.3.6 Capital: Assets, Liabilities, Receivables & Net Worth
- **Assets**:
  - Fields: `asset_name` (text, required on Add), `category`, `subcategory`, `asset_type`, `place`, `purchase_price` / `current_value` (number > 0), `purchase_date` (date, max today), `account` (required on Add/Sell), `notes`, `owner` (`"Me"`).
  - Actions: **Add** (inserts asset, records history, deducts `amount` from `account`, logs activity), **Update Valuation** (updates `current_value` and notes without touching account balance), **Sell** (sets `current_value` to `0`, records sale note & history, adds `amount` to `account`, logs activity), and **View Portfolio** (total investment, current value, overall gain/loss %, per-asset gain/loss).
- **Liabilities (Money Borrowed / Debt)**:
  - Fields: `party` (text, required), `type` (`Receive` [borrow] | `Pay` [repay]), `category` (`Principal` | `Interest`), `amount` (number > 0, required), `account` (required), `date` (date, max today), `time`, `notes`.
  - Rules: `Receive + Principal` increases `total_amount` & `remaining` and adds to `account` balance; `Pay + Principal` reduces `remaining` (clamped `>= 0`) and deducts from `account`; `Pay + Interest` increments `interest_paid` and deducts from `account`. View portfolio shows total borrowed, total remaining, per-party breakdown, and interest paid.
- **Receivables (Money Lent)**:
  - Fields: `party` (text, required), `type` (`Pay` [lend] | `Receive` [collect]), `category` (`Principal` | `Interest`), `amount` (number > 0, required), `account` (required), `date` (date, max today), `time`, `notes`.
  - Rules: `Pay + Principal` increases `total_amount` & `remaining` and deducts from `account`; `Receive + Principal` reduces `remaining` (clamped `>= 0`) and adds to `account`; `Receive + Interest` increments `interest_received` and adds to `account`.
- **Net Worth**:
  - Calculated live as: `Sum(Liquidity Balances) + Sum(Asset Current Values) + Sum(Receivable Remaining) - Sum(Liability Remaining)`, with expandable line-item breakdowns for each of the four categories.

---

### 4.4 Habits & Behavioral Discipline
- **User Goal**: Define daily, weekly, interval, flexible-quota, or event-based habits with custom scoring thresholds, log progress, protect streaks with Joker streak-freeze tokens, and organize habit groups.
- **Habit Configuration Data Fields**:
  - `habit_name` (text, required, unique—renaming cascades to all historical daily logs and event logs)
  - `emoji` (text, default `🥳`), `habit_color` (color value)
  - `group_name` (text, required, default `Core`), `group_order` (number), `daily_habit_order` (number), `group_display_order` (number)
  - `frequency` (`daily` | `weekly` | `custom` | `event`, locked after creation)
  - `frequency_type`:
    - `fixed` (for `daily` / `event`)
    - `specific_days` (`days_of_week`: array of `0..6` Sun–Sat, for `weekly`)
    - `flexible_weekly` (`flexible_target_count`: 1–7 completions/week, default 3)
    - `interval` (`interval_count` >= 1, `interval_unit`: `days` | `weeks` | `months`, `interval_anchor`: date, for `custom`)
    - `flexible_monthly` (`flexible_target_count`: 1–31 completions/month, default 4)
  - `input_type` (`number` | `duration` [HH:MM] | `time` | `boolean` | `text`; locked after creation; `boolean` unavailable for `event` habits)
  - `unit` (text, optional)
  - `condition_type` (`between` | `above_below` | `exactly_n` | `at_least_n` | `at_most_n`, plus `_count` variants for event counting)
  - Thresholds: `target_value`, `suc_min`, `suc_max`, `tol_min`, `tol_max`, `crit_min`, `crit_max`, `direction` (`more` | `less`)
  - `unlogged_is_success` (boolean; forced `false` for `event` habits)
  - Streak & Grace Rules: `grace_days`, `soft_grace_days`, `escalation_days`, `tol_cap_days`, `joker_days_limit` (monthly Joker skip allowance)
  - Lifecycle flags: `is_paused`, `is_archived`, `is_deleted`
- **Capabilities & Business Rules**:
  - **Daily Log**: Date selector (default today). Separates active scheduled habits from off-day / flexible habits. Supports batch saving and deleting cleared inputs.
    - *Event Habits* appear read-only on Daily Log showing aggregated log count and summed/aggregated value from `event_log`.
    - *Flexible Habits* display period quota progress (Monday–Sunday for weekly, calendar month for monthly): `Success` if count >= target, `Tolerance` if count > 0, else `Not Entered`.
    - *Joker Streak Protection*: Only usable for **Today** or **Yesterday**, and only when `joker_days_limit > 0` and monthly Jokers used < limit. Can be applied individually or in batch to `Failure` or `Not Entered` habits (or reclaimed back to unlogged).
  - **Event Log**: Dedicated multi-entry logger for `frequency === 'event'` habits (`time` defaulting to now, `value`, `note`). Adding or deleting an event entry automatically recomputes and syncs the day's aggregate roll-up (`count`, `sum`, or `HH:MM` duration sum) and score status into `habit_data`.
  - **Scoring Engine**: Evaluates every logged value into one of 6 statuses: `Success` (+3 pts), `Tolerance` (+1 pt), `Joker` (streak freeze), `Not Entered` (or `Success` if `unlogged_is_success`), `Failure` (-1 pt), `Critical` (-3 pts). Consistency % = `max(0, round(earnedPoints / (activeHabits * 3) * 100))`.
  - **Management & Lifecycle**:
    - Create/Edit habit via 4-step configuration (`Basics`, `Schedule/Display`, `Scoring Conditions`, `Preview`). Validates `suc_min <= suc_max` for `between` conditions.
    - Pause, Archive, Move to Trash, Resume, Restore, or Permanently Delete (with confirmation).
    - **Group Management**: Reorder groups, rename groups (cascades across all habits in group), and reorder habits within each group.

---

### 4.5 Personal Tasks
- **User Goal**: Capture personal to-dos, break them into nested subtasks, organize by Inbox / Today / This Week / Workspace, schedule due dates and recurrences, and track completions.
- **Data Fields**: `id`, `parent_id` (nullable, supports multi-level subtasks), `task` (title text, required), `status` (`Pending` | `Completed`), `is_inbox` (boolean), `is_today` (boolean), `is_week` (boolean), `is_high_priority` (boolean), `notes` (text, optional), `sort_order` (number), `due_date` (date, optional), `completed_at` (timestamp, optional), `recurrence_type` (`none` | `daily` | `weekly` | `monthly` | `custom`), `recurrence_interval` (integer >= 1), `recurrence_days` (array of weekdays `0..6`), `recurrence_anchor` (date).
- **Actions & Business Rules**:
  - **Automatic Deadline Promotion**: On load, any pending task with a `due_date` that is today or overdue is automatically flagged `is_today = true` and `is_week = true`; any pending task due within the current Monday–Sunday week is flagged `is_week = true`.
  - **Task Manipulation**: Add task, add nested sub-task, toggle Today/Week membership, toggle High Priority, edit inline notes (auto-saved), reorder up/down among siblings, edit title/due date/recurrence, and recursively delete task + all subtasks (with confirmation).
  - **Completion & Recurrence Cloning**: Completing a pending task prompts for completion timestamp (`Now`, `15m ago`, `1h ago`, or `Custom date/time`). If the task has a recurrence rule (`!== 'none'`), marks the current task completed (clearing its recurrence), creates the next pending occurrence with the calculated `due_date` (and updated `is_today`/`is_week` flags), and clones all child subtasks under the new occurrence. Unchecking a completed task immediately reopens it as `Pending`.

---

### 4.6 Work Projects & Action Items (SquareShift)
- **User Goal**: Manage work-oriented projects and fast-moving action checklists separately from personal tasks.
- **Data Fields**:
  - Project: `id`, `name` (text, required), `sort_order` (number).
  - Action Task: `id`, `text` (text, required), `project_id` (nullable—null items live in Uncategorized Notes), `completed` (boolean), `completed_at` (timestamp, optional), `sort_order` (number), `is_today` (boolean), `is_high_priority` (boolean), `due_date` (date, optional), `recurrence_type`, `recurrence_interval`, `recurrence_days`, `recurrence_anchor`.
- **Actions & Business Rules**:
  - Create, rename, and delete projects (deleting a project deletes all its action tasks, with confirmation).
  - View uncompleted item counts per section (`Notes`, `Today`, and each project).
  - On load, automatically syncs `is_today` based on `due_date` (`true` if today or overdue, `false` if future).
  - Create tasks in Notes, Today, or a specific project; reorder up/down; toggle Today; toggle High Priority; edit title/due date/recurrence; show/hide completed items; delete (with confirmation).
  - Completion prompts for completion timestamp and automatically spawns the next pending occurrence for recurring items.

---

### 4.7 Workouts, Templates & Timers
- **User Goal**: Log strength and conditioning sets, reuse structured templates, schedule workouts, track live rest/sequence timers and lap splits, and review training history and PRs.
- **Data Fields**:
  - Workout Log Entry: `date` (date, required), `time` (time), `workout_day` (routine name, required), `duration_minutes` (number, default 30), `workout_name` (exercise name, required), `notes` (text), `set_no` (integer), `weight` (number >= 0; `"bw"`/empty treated as `0`), `reps` (integer >= 1).
  - Template: `name` (text, required), `description` (text, optional), `exercises` (at least 1, each with `name`, `notes`, `sets` with `target_weight` and `target_reps`).
  - Scheduled Workout: `template_id`, `scheduled_date` (date, required), `status` (`planned` | `completed`).
  - Interval Sequence Template (device-stored): `name` (text, required), `phases` (at least 1 phase with `label` required and `duration` in seconds > 0).
  - Stopwatch Lap: `lapNo`, `splitTime`, `cumulativeTime`.
- **Actions & Business Rules**:
  - **Logger**: Loads existing logs when date changes; supports loading exercises from a saved template; shows previous session performance and all-time max weight PR per exercise; highlights new PR weights dynamically; calculates live exercise volume (`weight × reps`).
  - **Set Completion & Rest Timer**: Marking a set complete locks its weight/reps and starts a configurable rest countdown (`defaultRestTime`, default 60s) with audio cues and device vibration; supports `+30s`, pause/resume, and skip.
  - **Save & Schedule Completion**: Saving replaces logs matching `(date, workout_day)` and marks any linked scheduled workout as `completed`.
  - **Templates**: Create, edit, delete (with confirmation), start workout from template, or schedule template onto a future date.
  - **History**: Day viewer (grouped by exercise, showing weight, reps, estimated 1-Rep Max `weight * (1 + reps / 30)`, and PR indicators) and Weekly viewer (Monday–Sunday daily volume summary and expandable set details).
  - **Stopwatch & Sequence Timer**: High-precision lap stopwatch (identifying fastest and slowest splits) and multi-phase interval sequence player with audio/vibration toggles, `-10s` / `+30s` adjustments, pause, skip, and saved reusable sequences.

---

### 4.8 Nutrition, Hydration & Body Biometrics
- **User Goal**: Track daily calorie and macro intake, water consumption, supplements, reusable meal combos, custom foods, and body biometrics against personal targets.
- **Data Fields**:
  - Daily Targets: `calories` (default 2000), `protein` (default 130g), `carbs` (default 220g), `fat` (default 65g), `fiber` (default 25g), `water_goal` (default 3000ml).
  - Food Library Item: `id`, `name` (required), `serving_size` (default 100), `serving_unit` (default `"g"`), `calories`, `protein`, `carbs`, `fat`, `fiber`, `is_preset`.
  - Meal Combo: `id`, `name` (required), `items` (list of `{ food_id, quantity > 0 }`, min 1 item).
  - Food Log Entry: `date`, `meal_type` (`breakfast` | `lunch` | `dinner` | `snack` | `supplement`), `food_name`, `serving_size`, `serving_unit`, `quantity` (min 0.1), `calories`, `protein`, `carbs`, `fat`, `fiber`, `is_supplement`.
  - Water Log: `date`, `amount_ml` (>= 0).
  - Biometric Definition: `id` (slugified), `name` (required), `unit` (required).
  - Biometric Log: `date` (required), `metric_type`, `value` (number, required), `notes` (optional).
  - Biometric Target: `metric_type`, `target_value` (number, required).
- **Actions & Business Rules**:
  - Log food to any meal via 4 methods: pick from Food Library (scaled by quantity), manual macro entry, log an entire Meal Combo in one action, or log a Supplement.
  - One-tap toggle for daily preset supplements (`Multivitamin`, `Omega-3`, `Creatine Monohydrate`, `Vitamin D3`, `Magnesium Glycinate`).
  - Adjust daily water intake (`-500`, `-250`, `+250`, `+500` ml, floored at `0`).
  - Configure daily calorie/macro/water targets.
  - Manage Food Library (add/delete custom foods) and Meal Combos (add/delete multi-food combos with auto-calculated totals).
  - Create/delete custom biometric metrics (deletion cascades logs & targets with confirmation), log readings by date, and set/track target values with delta to goal.

---

### 4.9 Skills & Deliberate Practice
- **User Goal**: Maintain focus on one primary monthly skill, queue upcoming skills, log deliberate practice sessions, and review archived skills.
- **Data Fields**:
  - Skill: `name` (required), `icon`, `color`, `description` (optional), `status` (`focus` | `queued` | `archived`), `focus_month` (month start date), `queue_order` (integer), `target_sessions_per_month` (default 20; presets 8, 12, 16, 20, 24, 30).
  - Practice Session Log: `skill_id`, `date` (default today), `time` (default now), `duration_minutes` (default 45; presets 15, 30, 45, 60, 90), `mood` (`great` | `good` | `okay` | `hard`), `notes` (optional).
- **Business Rules**:
  - Only **one** skill holds `focus` status at a time; promoting a queued or archived skill automatically moves the current focus skill to `archived` and sets the promoted skill's `focus_month` to the current month.
  - Queued skills can be reordered up/down.
  - **Habit Synergy**: Logging a practice session on the active focus skill can optionally auto-credit a linked active habit (saved per device) in `habit_data` with status `completed` and `value = duration_minutes`.
  - Archived skills track lifetime sessions, total hours, best consecutive-day streak, activity recency status (`Still Active <= 7d`, `Occasional <= 30d`, `Inactive`), and allow additional practice logs or re-promotion.

---

### 4.10 Second Brain (Knowledge Base & Spaced Repetition)
- **User Goal**: Rapidly capture fleeting thoughts into an inbox, promote them into structured knowledge entries, link related notes bidirectionally, and retain knowledge through spaced-repetition review.
- **Data Fields**:
  - Knowledge Entry: `title` (required on structured notes), `type` (`fleeting` | `idea` | `book_note` | `quote` | `article` | `insight` | `concept`), `icon` (max 2 chars), `body` (structured Markdown composed of typed content blocks: `paragraph`, `header`, `list`, `table`, `quote`, `link`—each with optional sub-heading), `source` (optional), `tags` (list of text), `next_review_date` (date, defaults +7 days), `review_interval_days` (default 7), `review_count` (default 0).
  - Bidirectional Link: `from_card_id`, `to_card_id`.
- **Actions & Business Rules**:
  - **Inbox**: Quick-capture plain-text fleeting notes (auto-titled from first 60 characters), discard (with confirmation), or promote into any structured entry type with tags, source, and edited content.
  - **Knowledge Vault**: Search by title/body/source, filter by tag, inspect 14-day creation activity, compute Memory Strength (`New` if 0 reviews, `Fading` <= 3d, `Stable` <= 14d, `Anchored` > 14d), create/edit structured multi-block entries (minimum 1 block required), link/unlink related entries bidirectionally, delete (with confirmation), and trigger a random "Serendipity" entry with inline spaced-repetition rating.
  - **Spaced Repetition Review Queue**: Lists non-fleeting entries where `next_review_date <= today`. Details remain hidden until user reveals them, then user rates recall:
    - `Hard`: halves interval (`max(1, floor(interval * 0.5))` days)
    - `Medium`: keeps current interval (`1x` days)
    - `Easy`: doubles interval (`min(60, interval * 2)` days)

---

### 4.11 Vehicles & Component Lifecycle
- **User Goal**: Maintain a vehicle fleet, log fuel fill-ups, service visits, and odometer snapshots, track component wear against distance/time limits, and project maintenance schedules.
- **Data Fields**:
  - Vehicle: `vehicle_name` (required), `registration_number` (required, uppercase), `vehicle_type` (`Car` | `Bike` | `Scooter`), `fuel_type` (`Petrol` | `Diesel` | `EV`), `initial_odometer` (number), `insurance_expiry` (date), `next_service_date` (date), `purchase_price` (number), `purchase_date` (date).
  - Fuel Log: `vehicle_id`, `date`, `time`, `odometer` (required, must be `>=` previous max odometer), `liters` (required > 0), `amount` (required > 0), `station` (optional), `full_tank` (boolean, default true), `mileage` (trip), `full_tank_mileage`, `expense_id` (optional).
  - Service Log: `vehicle_id`, `date`, `time`, `odometer` (required), `amount` (required), `service_center` (optional), `next_service_date` (optional—updates vehicle record), `details` (optional), `notes` (optional), `expense_id` (optional).
  - Mileage Snapshot: `vehicle_id`, `date`, `time`, `odometer` (required), `notes` (optional).
  - **Vehicle Component**: `component_name` (required), `category` (`Fluids` | `Brakes` | `Filters` | `Electrical` | `Tires` | `Belts` | `Other`), `brand_model`, `installed_date` (required), `installed_odometer` (required), `limit_odometer` (optional), `limit_months` (optional), `cost` (in Indian Rupees `₹`), `notes`, `is_active`.
  - **Component Replacement History**: `installed_date`, `installed_odometer`, `replaced_date` (required), `replaced_odometer` (required, `>= installed_odometer`), `distance_traveled`, `months_in_service`, `cost` (in Indian Rupees `₹`), `replacement_reason` (`Scheduled` | `Wear/Failure` | `Upgrade`).
- **Actions & Business Rules**:
  - **Cross-Module Expense Integration**: Fuel and Service logs offer an optional `"Paid by me"` toggle to automatically create a linked Finance expense (`Vehicles / Fuel` or `Vehicles / Service`) and deduct the selected account's balance.
  - **Component Health Engine**: Computes `odometerWear = (currentOdo - installedOdo) / limitOdometer`, `timeWear = daysElapsed / (limitMonths * 30.44)`, `unifiedHealth = clamp(0, 100, round(100 * (1 - max(odometerWear, timeWear))))`, and earlier predicted expiry date (`averageDailyMileage` fallback 30 km/day). Status: `critical` (`>= 100%` wear), `warning` (`>= 80%`), `healthy` (`< 80%`).
  - **Component Replacement Workflow**: Supports 10 quick presets (Engine Oil, Filters, Brake Pads, Spark Plugs, Tires, Battery, Brake Fluid, Coolant). Replacing a component atomically archives the old component's lifespan into replacement history, records a vehicle service log, and resets the active component's baseline to the new installation date/odometer.
  - Deleting a vehicle requires confirmation and cleans up fuel logs.

---

### 4.12 Pets & Care Tracking
- **User Goal**: Maintain pet profiles, log grooming, activities, wellness/medical treatments, and training events, track upcoming due dates, and link care costs to finances.
- **Data Fields**:
  - Pet Profile: `name` (required), `breed` / `species` (optional), `dob` (date, max today, optional).
  - Pet Log: `pet_id`, `category` (`Grooming` | `Activities` | `Wellness` | `Training`), `log_type` (required, supports preset defaults per category plus custom user-created types), `date` (required), `time`, `next_due_date` (shown for `Wellness`, optional), `cost` (number, optional), `notes` (optional), `expense_id` (optional).
- **Business Rules**:
  - Calculates pet age dynamically from DOB (`Months` if < 1 year, else `Years, Months`, or `Unknown Age`).
  - When `cost > 0`, offers optional `"Paid by me"` toggle to create a linked Finance expense (`Pets / {category}`) and deduct from the chosen liquidity account.
  - Supports viewing recent logs, upcoming wellness due dates, and deleting profiles or individual logs (with confirmation).

---

### 4.13 Household Inventory, Warranties & Maintenance
- **User Goal**: Catalog physical possessions across nested physical locations, track item provenance/lending/retirement, monitor warranty expirations, schedule recurring upkeep tasks, and manage a purchase wishlist linked to savings goals.
- **Data Fields**:
  - Location: `id`, `name` (required), `parent_id` (nullable hierarchy), `icon`, `type` (`city` | `building` | `room` | `furniture` | `compartment` | `other`).
  - Inventory Item: `name` (required), `location_id`, `quantity`, `category`, `tags`, `notes`, `origin_type` (`bought` | `gifted_in` | `borrowed`), `origin_person`, `acquired_date`, `acquired_time`, `purchase_price`, `condition` (`new` | `good` | `fair` | `poor`), `status` (`active` | `lent_out` | `retired`), `lent_to_person`, `lent_date`, `lent_time`, `return_due_date`, `retired_reason` (`worn_out` | `gifted_out` | `lost` | `stolen` | `sold` | `returned`), `retired_at`, `retired_to_person`.
  - Warranty Fields on Item: `warranty_provider`, `serial_number` (copyable), `model_number`, `warranty_duration_months`, `warranty_expiry_date`, `enable_warranty_alerts` (default true), `warranty_alert_days_before` (list of integers, default `[30, 7]`).
  - Maintenance Schedule: `item_id`, `task_name` (required), `frequency_value` (integer), `frequency_unit` (`days` | `weeks` | `months` | `years`), `last_performed_at`, `next_due_at`, `notes`.
  - Maintenance Log: `schedule_id`, `item_id`, `performed_at`, `cost`, `notes`.
  - Wishlist Item: `name` (required), `estimated_price`, `priority` (`high` | `medium` | `low`), `buy_url`, `location_id` (intended storage), `savings_goal_id` (optional link), `notes`.
- **Actions & Business Rules**:
  - Browse nested location tree, optionally view all nested descendant items (up to depth 10), search active items by name/category/tags, move items across locations, and delete empty locations (blocks deletion if sub-locations exist).
  - **Lending & Borrowing**: Track items borrowed from others (`Return` transitions to `retired` with reason `returned`) and items lent out (`Received` returns status to `active` and clears lending metadata).
  - **Warranties**: Classifies active items with expiry dates into `Critical` (`1–30 days`), `Active` (`> 30 days`), and `Expired` (`<= 0 days`).
  - **Maintenance**: Groups active item upkeep schedules into `Overdue`, `Due in Next 7 Days`, and `Stable`. Marking a task done logs cost/notes and automatically advances `last_performed_at` and `next_due_at`.
  - **Wishlist Acquisition**: Promoting a wishlist item moves it into active inventory (setting condition, location, price, acquired date), deletes it from wishlist, and can optionally mark the linked savings goal `completed`.

---

### 4.14 People Directory, Family Heritage & Tamil Kinship
- **User Goal**: Maintain a personal/professional contact directory, build an interactive multi-generational family tree with deterministic Tamil kinship resolution, manage the Tamil kinship glossary, and track upcoming birthdays.
- **Data Fields**:
  - Contact (`Person`): `name` (required), `phone`, `email`, `dob`, `category` (company/group, default `SquareShift`/`Personal`), `job_title`, `tags` (lowercased), `notes`, `avatar_color`.
  - Family Member: `name` (required), `dob`, `is_deceased`, `dod`, `gender` (`male` | `female` | `other`), `generation` (`-3` Great-Grandparents to `+2`/`+3` Descendants), `relation_type` (`self`, `father`, `mother`, `spouse`, `brother`, `sister`, etc.), `father_id`, `mother_id`, `spouse_id`, `sibling_ids`, `person_id` (optional link to Contact).
  - Tamil Kinship Master Record: `code` (required, uppercase, unique), `relationship_term` (required), `tamil_script`, `english_meaning` (required), `category`, `side` (`father_side` | `mother_side` | `siblings` | `in_laws` | `grandparents_descendants` | `general`), `relative_gender`, `speaker_gender`, `generation_offset`, `relative_age_order`, `is_active`, `notes`.
- **Actions & Business Rules**:
  - **Contacts Directory**: Search across name/phone/job/notes/tags/category; filter by category and tag frequency; quick Call (`tel:`) and WhatsApp actions; birthday countdown indicators (`<= 30 days`).
  - **Family Heritage Tree**:
    - Designates a `"self"` node (auto-assigned if missing). Focusing on any member dynamically recalculates all Tamil kinship terms relative to that selected member (e.g., `Appa`, `Amma`, `Annan`, `Thambi`, `Akka`, `Thangai`, `Kanavar`, `Manaivi`, `Thatha`, `Paati`, `Mama`, `Mami`, `Periyappa`, `Periyamma`, `Chithappa`, `Chithi`, `Athai`, `Machan`, `Maapillai`, `Marumagal`, etc.).
    - **Bloodline Filtering**: Focuses visualization on blood ancestors, all descendants, and direct spouses while hiding spouse's birth family (showing hidden lineage counts to jump focus). Also supports generation-tiered view.
    - **Bi-Directional Auto-Linking**: Adding a parent auto-links shared siblings and marries the other parent if present; adding a spouse updates both sides and clears conflicting prior spouse links; adding a sibling copies parents and syncs `sibling_ids`; can pre-fill from Directory contacts.
  - **Tamil Kinship Master**: Ships with 61 seeded standard records; supports filtering, auditing data quality (missing fields, duplicate codes, duplicate term+meaning), JSON export, reset to default, and **Rule 1 validation** (enforces that `"Machan"` may only map to Sister's Husband).
  - **Upcoming Birthdays**: Merges Contacts and Family Members (deduplicating linked `person_id` entries), computes `daysUntil` and turning age, spotlights next upcoming birthday, filters by `All Year` / `Next 30 Days` / `Next 60 Days`, and provides WhatsApp shortcut.

---

### 4.15 Unified Activity Timeline
- **User Goal**: Review a chronological log of everything that happened on any given day across all modules, view a daily summary breakdown, and record manual life events.
- **Capabilities & Business Rules**:
  - **Chronological Day Timeline**: Selects any date; aggregates and chronologically sorts expenses, habit event logs, skill sessions, grouped workouts, vehicle fuel & service logs, completed personal & work tasks, and manual activity logs (with category, location, people, occasion, mood).
  - **Day at a Glance**: Summarizes today's/selected day's counts across Tasks, Habits (done if value is non-empty and not `"0"`/`"false"`/`"No"`), Workout sets, Finance (`Expense`, `Income`, `Net`), and Skills (`sessions`, `total minutes`).
  - **Log Manual Activity**: Captures `date`, `time`, `duration`, `activity` (required, searchable from past activities or new), `location`, `people` (tag list), `occasion`, `mood` (`Excited`, `Great`, `Good`, `Okay`, `Low`, `Frustrated`, `Tired`, `Loved`), `notes`, with live entry preview. *(Note: current implementation only persists `activity`, `notes`, `date`, and `created_at` to the backend.)*

---

### 4.16 Cross-Domain Analytics, Correlations & Life Reviews
- **User Goal**: Inspect historical trends, performance metrics, forecasts, and statistical relationships within and across every life domain.
- **Domain Analytics Coverage**:
  - **Finance**: Net Worth history (back-calculated from current balances), Savings Rate Pulse (Income vs. Expense), Budget Variance, Category & Sub-category spend breakdowns, multi-filter Expense Trend (category/subcategory/place/vendor/particular), Assets vs. Cost, Liabilities breakdown, Committed vs. Discretionary ratio, Emergency Fund Runway (months), and interactive Debt Payoff Simulator (monthly payment & frequency per debt up to 60 months).
  - **Habits**: Group completion comparison, top habits breakdown, monthly consistency calendars (combined, multi-habit matrix, and individual habit honoring off-days), status trend lines, 60-day Habit Gravity (highest failure rates), 365-day yearly activity intensity view (highlighting Jokers), streak records (including flexible weekly/monthly & Joker protection), "Never Miss Twice" recovery rate, and conditional habit-to-habit lift correlations.
  - **Workouts**: Volume trend, body-part/routine distribution, muscle recovery monitor (`< 2d` Recovering, `< 4d` Optimal, `>= 4d` Restored), intensity (`volume / reps`), exercise frequency bias, 365-day workout intensity view, monthly consistency & routine calendars, Epley estimated 1-Rep Max progression, Push/Pull/Legs/Core balance, Lift Plateau detection (4+ sessions without max weight increase), and multi-exercise Strength & Volume Matrix (PR, PR delta, avg/most-used weight, most-used reps, est. 1RM, total volume/sets).
  - **Vehicles**: Fuel efficiency trends (`km/L`), Lifetime Total Cost of Ownership (Fuel vs. Service), monthly spend, daily KMs driven trend, Cost Per KM, 365-day distance intensity view, odometer & maintenance milestone forecaster (every 5,000 km + service date), categorized service spend, and Real Cost of Ownership per KM (including estimated 10% annual depreciation).
  - **Pets**: Upcoming wellness reminders, lifetime cost of ownership, monthly spend trend per pet, itemized expense breakdown, days since last grooming/medical treatment (with overdue thresholds `> 30d` groom / `> 90d` medical), top activities, and training sessions vs. incidents ratio.
  - **Skills**: Practice distribution by hours, summary stats, cumulative mastery progression, monthly target achievement rate, consistency intensity view, practice frequency & average duration, and per-skill performance metrics summary.
  - **Tasks**: Completion velocity, Done vs. Pending breakdown, Backlog Aging (`< 7d`, `7–30d`, `> 30d`), Inflow vs. Outflow throughput, and 365-day execution intensity view.
  - **Nutrition & Biometrics**: Dual-series Calorie Intake vs. selected Biometric trend (7/15/30 days) with goal reference, daily protein trend, KPIs (Avg Calories, Avg Protein, Avg Biometric, Net Shift), and biometric audit history.
- **Periodic Comparative Summaries**:
  - **Weekly** (this week vs. last week Mon–Sun: Spend, Habit %, Workout Days, Workout Volume, Tasks Completed + Executive Weekly Life Review & 0–100 Momentum Score).
  - **Monthly** (this month vs. last month: Spend, Income, Net Savings, Habit %, Workout Days, Tasks Completed + top 8 spend categories).
  - **Yearly** (this year vs. last year: Spend, Workout Volume, Workout Days, Habit %, Tasks Done, Net Savings + monthly Spend vs. Income, Workout Volume, and Habit % trends).
- **Correlations Engine**:
  - Computes Pearson correlation `r` (`n >= 4`, non-zero variance) and 7-day rolling averages across 30/60/90-day windows with optional Day-of-Week segmentation.
  - Supports curated pairs (every active habit vs. Workout Volume, Daily Spend, and Tasks Completed, plus Spend vs. Workout/Tasks) and custom X/Y variable matching.
  - **AI Insights**: Generates single-pair behavioral analysis (real-life meaning, sweet spots, time lags, 7-day prescription) or runs a multi-pair scan across up to 15 candidate pairs to surface top 3 discoveries.

---

### 4.17 System Settings, Notifications, AI Usage & Backups
- **User Goal**: Configure appearance mode, AI model/passcode, monitor AI token consumption and simulated costs, manage Web Push notifications, and export full personal data backups.
- **Capabilities & Business Rules**:
  - **Appearance Mode**: Choose Light, Dark, or System Auto (plus quick keyboard toggle `D`).
  - **AI Mode & Passcode**: Switch between standard fast mode (`1,500 requests/day` limit) and deep-reasoning Pro mode (`50 requests/day` limit); view today's quota usage; set/change/clear the device-saved AI Passcode.
  - **AI Token & Cost Analytics**: Inspect today's Flash & Pro quota buckets, range-filtered (`today`, `7d`, `30d`, `all`) total tokens (input/output), prompt context ratio, simulated paid-tier API cost, average latency, timeline comparison, live cost simulator across 6 benchmark models, sync latest benchmark pricing, and searchable request audit log.
  - **Data Backup Export**: One-click full JSON export covering 28 data tables (`resiliessance-backup-YYYY-MM-DD.json`), tracking last backup timestamp locally on device.
  - **Web Push Notifications**: Check browser support & permission state, subscribe/unsubscribe device (with device name), send test push notification (with custom title/body), and generate new VAPID ECDSA P-256 keypairs in-browser for deployment setup.

---

## 5. Key User Journeys

1. **Morning Check-In & Daily Planning**:
   - *Intent*: User starts their day wanting to see priorities, financial pacing, and overdue items, then act on them.
   - *Flow*: User opens the overview briefing to check monthly budget burn pace, remaining habits, and system alerts (e.g., expiring vehicle insurance or overdue work items). They review Today's Focus Tasks, complete a finished item with a completion time, review any due Second Brain flashcards, and optionally trigger the Weekly Life Review to inspect their Momentum Score.
2. **Natural-Language Voice/Text Multi-Module Logging**:
   - *Intent*: User wants to log multiple things that happened ("Spent 450 on lunch via HDFC, did 30 mins of guitar practice, and walked the dog") in seconds without opening 3 modules.
   - *Flow*: User triggers Quick Add or Voice Capture, speaks/types the sentence, and submits to the AI processor (providing the App Passcode if not saved). The system parses 3 structured events, matches existing entity names (account, skill, pet), and presents them for review. User confirms; all 3 records are saved, the HDFC account balance decreases by 450, and an Undo option remains available if anything needs reverting.
3. **Logging a Fuel Fill-Up with Automatic Finance Sync**:
   - *Intent*: User refuels a vehicle and wants accurate mileage calculation and expense deduction in one step.
   - *Flow*: User selects the vehicle, enters odometer reading, liters, amount, and whether it was a full tank, and enables `"Paid by me"` with their payment account. System validates that odometer >= previous reading, calculates trip and full-tank fuel efficiency, saves the fuel log, creates a linked `Vehicles / Fuel` expense, and deducts the account balance atomically.
4. **Habit Tracking with Flexible Quotas & Joker Streak Protection**:
   - *Intent*: User logs daily habits at the end of the day and saves a streak they couldn't complete due to an off-day circumstance.
   - *Flow*: User enters numeric, duration, time, or boolean values for scheduled daily habits and checks progress on weekly/monthly flexible quotas. For a missed habit from today or yesterday that has monthly Joker allowance remaining, user applies a Joker streak-freeze token instead of taking a Failure penalty and saves the day's log.
5. **Cross-Domain Correlation Discovery**:
   - *Intent*: User wants to understand whether a habit (e.g., sleep or meditation) impacts workout volume, spending, or task throughput.
   - *Flow*: User opens Correlations, picks a 60-day window, selects a curated or custom X/Y metric pair, inspects the paired daily data distribution and Pearson `r` score, and triggers AI analysis or a full habit scan to receive concrete sweet-spot thresholds and a 7-day behavioral recommendation.
6. **Exploring & Expanding the Family Heritage Tree**:
   - *Intent*: User wants to look up how a relative is addressed in Tamil kinship terminology and add a new family member.
   - *Flow*: User selects any family member on the heritage tree to re-center the bloodline view and recalculate all Tamil relationship terms relative to that person. User opens the member's details, chooses to add a parent, spouse, sibling, or child (optionally linking a Contact from the Directory), and saves—automatically establishing bidirectional parent/spouse/sibling links across affected relatives.

---

## 6. Non-Negotiables

1. **Multi-User Authentication & Data Isolation**:
   - Users must authenticate into their own account, and all workspace data (finances, habits, tasks, health, vehicles, pets, inventory, contacts, notes, AI logs) must be strictly isolated per user/workspace.
2. **Currency Standardization (Indian Rupees Only)**:
   - All financial, asset, subscription, vehicle, pet, and inventory monetary values and formatting MUST use **Indian Rupees (`₹` / INR)** exclusively.
3. **Financial Integrity & Atomicity**:
   - Expense, Income, Transfer, Subscription Payment, Asset Add/Sell, Liability Borrow/Repay, Receivable Lend/Collect, Linked Vehicle Fuel/Service Expense, and Linked Pet Care Expense MUST update the corresponding liquidity account balance(s), with rollback if secondary updates fail.
   - AI Batch Undo MUST revert created records in reverse order and restore affected liquidity account balances.
4. **Zero-Knowledge Client-Side Vault**:
   - Sensitive banking/card secrets MUST be encrypted/decrypted strictly on the user's device using zero-knowledge client-side encryption via the Master PIN. Master PIN must never be persisted to server or permanent storage (session-only), and secure clipboard copies must auto-clear after 30 seconds.
5. **AI Passcode Gate & Privacy Boundary**:
   - Server-side `APP_PASSCODE` protection MUST guard AI write/parsing/undo endpoints when configured.
   - AI entity-matching context must remain name-only (never expose account balances, transaction amounts, private notes, or vault credentials to external AI prompts).
6. **Habit Scoring & Schedule Fidelity**:
   - Must support all 5 input types (`number`, `duration`, `time`, `boolean`, `text`), all scoring condition types (`between`, `above_below`, `exactly_n`, `at_least_n`, `at_most_n`, and `_count`), 6 statuses (`Success`, `Tolerance`, `Critical`, `Failure`, `Joker`, `Not Entered`), `unlogged_is_success`, event-log roll-up synchronization, flexible weekly/monthly quotas, and Joker restrictions (today/yesterday only, monthly limit enforced).
7. **Task Recurrence & Deadline Automation**:
   - Completing a recurring personal or SquareShift task MUST preserve the completed history record (without recurrence), spawn the next pending occurrence with calculated due date and Today/Week flags, and clone subtasks for personal tasks.
   - Loading tasks MUST evaluate due dates to auto-promote Today/Week items.
8. **Vehicle & Asset Lifecycle Rules**:
   - Fuel odometer cannot be lower than the prior highest odometer; full-tank vs. partial fill mileage math must be preserved.
   - Replacing a vehicle component MUST archive lifespan history, create a service log, and reset the active baseline.
   - Deleting an inventory location with child locations must be blocked; inventory lending/borrowing and maintenance schedule advancement must remain intact.
9. **Tamil Kinship & Heritage Graph Rules**:
   - Bidirectional linking (spouse symmetry, shared parent sibling sync, bloodline focus) and Tamil Kinship Master rules (including Rule 1 `"Machan"` validation) must be preserved.
10. **Full Data Portability**:
   - One-click full JSON backup across all 28 domain tables must remain available (scoped to the authenticated user's data).

---

## 7. Brand

- **Product Name**: `Resiliessance`
- **Existing Logo**: An existing product logo mark is already present in the codebase and will be retained (details omitted here per brief guidelines).
- **Tagline / Positioning Statement**: `BRAND: [to be filled by user]`
- **Brand Tone & Voice**: `BRAND: [to be filled by user]`
- **Color, Typography & Theme Preferences**: `BRAND: [to be filled by user]`
