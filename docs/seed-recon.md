# Resiliessance Seed Reconnaissance & Schema Source of Truth

**Generated:** 2026-11-30  
**Environment:** Next.js 16.2.4 App Router, React 19.2.4, Supabase (PostgREST), PostgreSQL  
**Live Target Host:** `mfkzyryotmsmevnweuws.supabase.co`  
**Purpose:** Phase 0 reconnaissance documenting live database schema, PK/FK/UNIQUE/CHECK constraints, RLS status, resolution of codebase ambiguities, code-vs-DB discrepancies, and data writer mapping.

---

## 1. Live Database Schema vs. Code vs. `schema.sql` Summary

A full introspection of the live Supabase project reveals **48 active tables** in the `public` schema.

### 1.1 Existing Live Tables (48 tables)
1. `liquidity` (6 existing rows)
2. `history_expenses` (378 existing rows)
3. `budget_plans` (9 existing rows)
4. `subscriptions` (1 existing row)
5. `assets` (5 existing rows)
6. `history_assets` (0 existing rows)
7. `liabilities` (2 existing rows)
8. `history_liabilities` (14 existing rows)
9. `receivables` (0 existing rows)
10. `history_receivables` (0 existing rows)
11. `savings_goals` (1 existing row)
12. `savings_allocations` (1 existing row)
13. `habit_config` (38 existing rows)
14. `habit_data` (486 existing rows)
15. `event_log` (300 existing rows)
16. `workout_log` (155 existing rows)
17. `workout_template` (1 existing row)
18. `workout_template_exercise` (2 existing rows)
19. `workout_template_set` (4 existing rows)
20. `scheduled_workout` (3 existing rows)
21. `brain_cards` (5 existing rows)
22. `brain_links` (1 existing row)
23. `people` (2 existing rows)
24. `family_members` (12 existing rows)
25. `tasks` (49 existing rows)
26. `action_projects` (4 existing rows)
27. `action_tasks` (30 existing rows)
28. `skill_items` (8 existing rows)
29. `skill_logs` (83 existing rows)
30. `vehicle_config` (3 existing rows)
31. `vehicle_fuel_logs` (49 existing rows)
32. `vehicle_service_logs` (1 existing row)
33. `vehicle_mileage_logs` (18 existing rows)
34. `vehicle_components` (1 existing row)
35. `vehicle_component_history` (0 existing rows)
36. `inventory_locations` (3 existing rows)
37. `inventory_items` (12 existing rows)
38. `asset_maintenance_schedules` (0 existing rows)
39. `asset_maintenance_logs` (0 existing rows)
40. `inventory_wishlist` (0 existing rows)
41. `pet_profile` (2 existing rows)
42. `pet_logs` (94 existing rows)
43. `pet_medical_logs` (0 existing rows)
44. `pet_weight_logs` (1 existing row)
45. `activity_logs` (1 existing row)
46. `ai_batch_logs` (4 existing rows)
47. `ai_daily_usage` (2 existing rows)
48. `push_subscriptions` (1 existing row)

### 1.2 Missing Tables (Referenced in Code / `schema.sql` but NOT in Live DB)
- **Diet & Nutrition:** `diet_targets`, `diet_food_library`, `diet_logs`, `diet_water_logs`, `diet_combos`
- **Biometrics:** `biometrics_definitions`, `biometrics_logs`, `biometrics_targets`
- **Heritage:** `tamil_relationship_master`
- **Reports:** `detailed_monthly_expenses`
- **AI Token Tracking:** `ai_token_logs`, `ai_model_pricing` (present in `schema.sql` but not yet migrated to live DB)

---

## 2. Constraints & Structure Table-by-Table

| Table | Primary Key | Foreign Keys | Unique / Check Constraints | RLS Policy |
| :--- | :--- | :--- | :--- | :--- |
| **liquidity** | `account_name` (text) | None | PK `account_name` | Open read/write |
| **history_expenses** | `id` (bigserial) | None | PK `id` | Open read/write |
| **budget_plans** | `id` (bigserial) | None | UNIQUE(`category`, `subcategory`, `month`) | Open read/write |
| **subscriptions** | `id` (uuid) | None | PK `id` | Open read/write |
| **assets** | `id` (uuid) | None | PK `id` | Open read/write |
| **history_assets** | `id` (uuid) | None | PK `id` | Open read/write |
| **liabilities** | `party` (text) | None | PK `party` | Open read/write |
| **history_liabilities** | `id` (bigserial) | None | PK `id` | Open read/write |
| **receivables** | `id` (uuid) | None | PK `id`, `party` unique in practice | Open read/write |
| **history_receivables** | `id` (uuid) | None | PK `id` | Open read/write |
| **savings_goals** | `id` (uuid) | None | PK `id` | Open read/write |
| **savings_allocations** | `id` (uuid) | `goal_id` → `savings_goals(id)`, `account_name` → `liquidity(account_name)` | UNIQUE(`goal_id`, `account_name`) | Open read/write |
| **habit_config** | `id` (uuid) | None | UNIQUE(`habit_name`) | Open read/write |
| **habit_data** | `id` (bigserial) | None | PK `id` | Open read/write |
| **event_log** | `id` (bigserial) | None | PK `id` | Open read/write |
| **workout_log** | `id` (bigserial) | None | PK `id` | Open read/write |
| **workout_template** | `id` (uuid) | None | PK `id` | Open read/write |
| **workout_template_exercise**| `id` (uuid) | `template_id` → `workout_template(id)` | PK `id` | Open read/write |
| **workout_template_set** | `id` (uuid) | `template_exercise_id` → `workout_template_exercise(id)` | PK `id` | Open read/write |
| **scheduled_workout** | `id` (uuid) | `template_id` → `workout_template(id)` | PK `id` | Open read/write |
| **brain_cards** | `id` (uuid) | None | PK `id` | Open read/write |
| **brain_links** | `id` (uuid) | `from_card_id` → `brain_cards(id)`, `to_card_id` → `brain_cards(id)` | UNIQUE(`from_card_id`, `to_card_id`) | Open read/write |
| **people** | `id` (uuid) | None | PK `id` | Open read/write |
| **family_members** | `id` (uuid) | `person_id` → `people(id)`, `father_id` → `family_members(id)`, `mother_id` → `family_members(id)`, `spouse_id` → `family_members(id)` | PK `id` | Open read/write |
| **tasks** | `id` (text) | `parent_id` → `tasks(id)` | CHECK `status IN ('Pending', 'Completed')` | Open read/write |
| **action_projects** | `id` (text) | None | PK `id` | Open read/write |
| **action_tasks** | `id` (text) | `project_id` → `action_projects(id)` | PK `id` | Open read/write |
| **skill_items** | `id` (uuid) | None | CHECK `status IN ('focus', 'archived', 'queued')` | Open read/write |
| **skill_logs** | `id` (uuid) | `skill_id` → `skill_items(id)` | CHECK `mood IN ('great', 'good', 'okay', 'hard')` | Open read/write |
| **vehicle_config** | `id` (uuid) | None | PK `id` | Open read/write |
| **vehicle_fuel_logs** | `id` (bigserial) | `vehicle_id` → `vehicle_config(id)`, `expense_id` → `history_expenses(id)` | PK `id` | Open read/write |
| **vehicle_service_logs** | `id` (bigserial) | `vehicle_id` → `vehicle_config(id)` | PK `id` (NO `expense_id` column) | Open read/write |
| **vehicle_mileage_logs** | `id` (bigserial) | `vehicle_id` → `vehicle_config(id)` | PK `id` | Open read/write |
| **vehicle_components** | `id` (uuid) | `vehicle_id` → `vehicle_config(id)` | PK `id` | Open read/write |
| **vehicle_component_history**| `id` (uuid) | `component_id` → `vehicle_components(id)`, `vehicle_id` → `vehicle_config(id)` | PK `id` | Open read/write |
| **inventory_locations** | `id` (uuid) | `parent_id` → `inventory_locations(id)` | PK `id` | Open read/write |
| **inventory_items** | `id` (uuid) | `location_id` → `inventory_locations(id)` | Origin/Condition/Status enums in UI | Open read/write |
| **asset_maintenance_schedules**| `id` (uuid)| `item_id` → `inventory_items(id)` | PK `id` | Open read/write |
| **asset_maintenance_logs** | `id` (uuid) | `schedule_id` → `asset_maintenance_schedules(id)`, `item_id` → `inventory_items(id)` | PK `id` | Open read/write |
| **inventory_wishlist** | `id` (uuid) | `location_id` → `inventory_locations(id)`, `savings_goal_id` → `savings_goals(id)` | PK `id` | Open read/write |
| **pet_profile** | `id` (uuid) | None | PK `id` | Open read/write |
| **pet_logs** | `id` (bigserial) | `pet_id` → `pet_profile(id)`, `expense_id` → `history_expenses(id)` | PK `id` | Open read/write |
| **pet_medical_logs** | `id` (bigserial) | `pet_id` → `pet_profile(id)` | PK `id` | Open read/write |
| **pet_weight_logs** | `id` (bigserial) | `pet_id` → `pet_profile(id)` | PK `id` | Open read/write |
| **activity_logs** | `id` (uuid) | None | PK `id` | Open read/write |
| **ai_batch_logs** | `id` (uuid) | None | PK `id` | Open read/write |
| **ai_daily_usage** | `date` (date) | None | PK `date` | Open read/write |
| **push_subscriptions** | `id` (uuid) | None | UNIQUE(`endpoint`) | Open read/write |

---

## 3. Resolution of Open Questions

### Q1. Tags Serialization: `history_expenses.tags` vs Others
- **Live DB Column Type:** `history_expenses.tags` is `text` (scalar string), NOT `text[]`.
- **Application Code Behavior:** In `TransactionsForm.tsx` (line 350-354):
  ```ts
  tags: isTransfer ? ["transfer"] : formData.tags ? formData.tags.split(",").map(t => t.trim()).filter(Boolean) : []
  ```
  When the JavaScript array is sent over PostgREST to PostgreSQL for a `text` column, PostgreSQL stores it as formatted text (e.g., `"tag1, tag2"` or stringified JSON representation).
- **Other Tables:** `people.tags`, `inventory_items.tags`, `liquidity.tags`, and `brain_cards.tags` are true PostgreSQL arrays `text[]` (e.g. `['personal', 'vip']`).
- **Seed Strategy:** For `history_expenses`, serialize tags as a comma-separated text string (e.g., `'fuel, vehicle'` or `'transfer'`), ensuring clean parsing and no nested JSON array escapes. For `liquidity`, `people`, `inventory_items`, and `brain_cards`, insert native string arrays `string[]`.

### Q2. Subscription Type Encoding
- **Live DB Column:** Table `subscriptions` in the live DB does **NOT** have a `type` column (`schema.sql` had an `ALTER TABLE` that was never applied to production). PostgREST rejects any insert/update containing `type` with PostgreSQL error `42703 (column subscriptions.type does not exist)`.
- **Application Behavior:** `app/finance/subscriptions/page.tsx` line 307: `const entryType = sub.type || "Subscription"`.
- **Seed Strategy:** Do NOT write a `type` column to `subscriptions`. Encode the Loan/Payment/Subscription distinction via `category` (e.g., `'Subscription'`, `'Debt Payments'`, `'Bills & Utilities'`), `subcategory`, and descriptive `name` / `notes`.

### Q3. Vehicle Service Expense Linkage
- **Live DB Column:** `vehicle_service_logs` has **NO `expense_id` column** (unlike `vehicle_fuel_logs` and `pet_logs` which do).
- **Application Behavior:** When saving a service log with expense auto-post (`app/vehicles/service/page.tsx` lines 215-227), the code calls `financeService.createLinkedExpense({ category: "Vehicles", subcategory: "Service", particular: "Service: <VehicleName>", vendor: service_center, tags: ["vehicle", "service"] })`.
- **Seed Strategy:** Create the corresponding `history_expenses` entry with category `'Transport'` or `'Vehicles'`, subcategory `'Vehicle Service'` or `'Service'`, vendor = `service_center`, and omit `expense_id` from the `vehicle_service_logs` insert payload.

### Q4. Tasks vs. Action Tasks (`due` vs `due_date`, ID generation)
- **ID Generation:** Both `tasks` and `action_tasks` use string IDs formatted as standard UUID v4 strings generated via `crypto.randomUUID()`.
- **Deadlines:**
  - `tasks`: uses column `due_date` (nullable DATE/TEXT).
  - `action_tasks`: uses **both** `due` (TEXT) and `due_date` (DATE). SquareShift's UI reads and writes both fields identically (`due: dateStr, due_date: dateStr`).
- **Seed Strategy:** For `action_tasks`, always populate both `due` and `due_date` with the exact same date string (`YYYY-MM-DD`). For `tasks`, populate `due_date`.

### Q5. Allowed Values for `brain_cards.type`
- **Allowed enum values:** Exactly 7 string types:
  1. `'fleeting'`
  2. `'idea'`
  3. `'book_note'`
  4. `'quote'`
  5. `'article'`
  6. `'insight'`
  7. `'concept'`
- Matches `CARD_TYPE_CONFIG` in `hooks/useBrain.ts` and `schema.sql` comments.

### Q6. Allowed Values for `inventory_locations.type`
- **Allowed values:** Defined by `app/inventory/page.tsx` line 1956:
  `'other' | 'city' | 'building' | 'room' | 'furniture' | 'compartment'`.

### Q7. `pet_logs.category` and `pet_logs.log_type`
- **Structure:**
  - `category`: `'Grooming' | 'Activities' | 'Wellness' | 'Training'`
  - `log_type`: specific event within the category:
    - *Grooming:* `'Bath', 'Nail Trim', 'Teeth Brushing', 'Ear Cleaning', 'Haircut', 'Coat Brushing'`
    - *Activities:* `'Beach Trip', 'Park Visit', 'Hike', 'Playdate', 'Swimming', 'Long Car Ride', 'Time Apart'`
    - *Wellness:* `'Flea/Tick Meds', 'Heartworm Meds', 'Vomit / Upset Stomach', 'Vaccination', 'Deworming', 'Checkup'`
    - *Training:* `'Training Session', 'Behavioral Incident', 'Separation Training'`
- `pet_medical_logs` is specifically used for vaccination and medical due date alerts (`record_type`, `title`, `next_due_date`).

### Q8. History Capital Logs: `type` and `account` Values
- **`history_liabilities`:**
  - `type`: `'Receive'` (new loan/borrowing) or `'Pay'` (repayment/interest).
  - `account`: stores `'Principal'` or `'Interest'` (derived from UI category).
- **`history_receivables`:**
  - `type`: `'Pay'` (disbursing loan/lending out) or `'Receive'` (receiving repayment/interest).
  - `account`: stores `'Principal'` or `'Interest'`.
- **`history_assets`:**
  - `action`: `'Add'` or `'Sell'`.
  - `account`: the source liquidity account name (e.g. `'HDFC Salary'`).

### Q9. `asset_maintenance_schedules.frequency_unit`
- **Allowed values:** `'days' | 'weeks' | 'months' | 'years'`.

---

## 4. Codebase Architecture & Domain Reconnaissance

### 4.1 Habit Scoring Engine (`lib/habit-scoring.ts`)
- **Scoring Priority:** Success → Critical → Tolerance → Failure.
- **Evaluation Details:**
  - `input_type === 'boolean'`: `target_value === 0` means success on `"No"`.
  - `input_type === 'number'` / `'duration'` / `'time'`: `parseNumeric` converts `"HH:MM"` to decimal hours (`06:30` → `6.5`).
- **Midnight-Wrap Bug Discovered:**
  For Bedtime habits (e.g. target between `22:00` and `23:30`), logs entered after midnight (e.g. `00:30` or `01:15`) parse to `0.5` or `1.25`. Because `lib/habit-scoring.ts` performs linear comparisons without modulo 24 wrap-around, `0.5` is evaluated as `< 22.0` and classified as `Critical` or `Failure`.
  *Note:* As instructed, we do not modify app code; this bug will be documented in `seed-report.md`.

### 4.2 Vehicle Health Calculations (`lib/vehicle-calculations.ts`)
- **Wear Calculation:**
  - Odometer wear = `(currentOdometer - installedOdometer) / limitOdometer`
  - Time wear = `daysSinceInstall / (limitMonths * 30.44)`
  - Max wear = `Math.max(odometerWear, timeWear)`
  - Health % = `Math.max(0, Math.min(100, Math.round(100 * (1 - maxWear))))`
  - Status = `maxWear >= 1.0 ? 'critical' : maxWear >= 0.8 ? 'warning' : 'healthy'`
- **Odometer Invariant:** Monotonically non-decreasing per vehicle.

### 4.3 Task Recurrence (`lib/task-recurrence.ts`)
- Supports recurrence types: `'none'`, `'daily'`, `'weekly'` (with `recurrence_days` array `0=Sun`), `'monthly'`, `'custom'` (interval-based).
- When a recurring task is completed, a new instance is created with the next due date and the completed task's recurrence fields are reset.

### 4.4 Finance Ledger Invariant
- Every transaction mutates `liquidity.balance`:
  - `Expense` or `Transfer` (from source): `-amount`
  - `Income` or `Transfer` (to destination): `+amount`
- Transfers create one `history_expenses` entry with `category='Transfer'`, `subcategory='To: <dest>'`, `particular='Transfer to <dest>'`, `notes='Transferred to <dest>'`.
- **Net Worth Invariant:**
  $$\text{Net Worth} = \sum \text{liquidity.balance} + \sum \text{assets.current\_value} + \sum \text{receivables.remaining} - \sum \text{liabilities.remaining}$$
- Credit cards have naturally negative balances in `liquidity.balance` when utilized.

### 4.5 Correlations Analysis (`app/reports/correlations/page.tsx`)
- Reads:
  - `habit_data`: searches for exact habit names `'sleep_hours'`, `'water_liters'`, `'meditation_minutes'`, `'steps'`.
  - `workout_log`: daily volume = $\sum (\text{weight} \times \text{reps})$.
  - `history_expenses`: daily expense sum.
  - `tasks` & `action_tasks`: completed count by `completed_at` date prefix.
- *Discrepancy Note:* The correlations engine hardcodes specific ASCII habit keys rather than human-readable names.

### 4.6 Missing Tables & LocalStorage Fallbacks
1. **Diet & Biometrics (`lib/services/diet.ts`):**
   - Supabase queries wrapped in `try/catch`. On failure, falls back to `localStorage` with keys:
     - `resiliessance_diet_target`
     - `resiliessance_diet_food_library_custom`
     - `resiliessance_diet_logs`
     - `resiliessance_diet_water_logs`
     - `resiliessance_diet_combos`
     - `resiliessance_diet_biometrics_definitions_custom`
     - `resiliessance_diet_biometrics_logs`
     - `resiliessance_diet_biometrics_targets`
2. **Tamil Relationships (`lib/services/relationships.ts`):**
   - Falls back to `localStorage` key `tamil_relationship_master`, initialized with 48 preset records (`INITIAL_RELATIONSHIP_MASTER`).
3. **`detailed_monthly_expenses`:**
   - Dead code reference in `UnifiedReportEngine.tsx`. The fetched state is never rendered.

---

## 5. Writer Map (Table → Target File)

| Module | Target Table | Primary Seed Generator File |
| :--- | :--- | :--- |
| **Finance** | `liquidity`, `history_expenses`, `budget_plans`, `subscriptions` | `scripts/seed/modules/finance.ts` |
| **Capital** | `assets`, `history_assets`, `liabilities`, `history_liabilities`, `receivables`, `history_receivables`, `savings_goals`, `savings_allocations` | `scripts/seed/modules/capital.ts` |
| **Habits** | `habit_config`, `habit_data`, `event_log` | `scripts/seed/modules/habits.ts` |
| **Workout** | `workout_template`, `workout_template_exercise`, `workout_template_set`, `scheduled_workout`, `workout_log` | `scripts/seed/modules/workout.ts` |
| **Second Brain** | `brain_cards`, `brain_links` | `scripts/seed/modules/brain.ts` |
| **People** | `people`, `family_members` | `scripts/seed/modules/people.ts` |
| **Tasks** | `tasks`, `action_projects`, `action_tasks` | `scripts/seed/modules/tasks.ts` |
| **Skills** | `skill_items`, `skill_logs` | `scripts/seed/modules/skills.ts` |
| **Vehicles** | `vehicle_config`, `vehicle_fuel_logs`, `vehicle_service_logs`, `vehicle_mileage_logs`, `vehicle_components`, `vehicle_component_history` | `scripts/seed/modules/vehicles.ts` |
| **Inventory** | `inventory_locations`, `inventory_items`, `asset_maintenance_schedules`, `asset_maintenance_logs`, `inventory_wishlist` | `scripts/seed/modules/inventory.ts` |
| **Pets** | `pet_profile`, `pet_logs`, `pet_medical_logs`, `pet_weight_logs` | `scripts/seed/modules/pets.ts` |
| **Activity/AI** | `activity_logs`, `ai_batch_logs`, `ai_daily_usage`, `push_subscriptions` | `scripts/seed/modules/activity_ai.ts` |
| **Diet/Biometrics**| `diet_*`, `biometrics_*` (DB or LocalStorage fallback JSON) | `scripts/seed/modules/diet_biometrics.ts` |

---

## 6. Discrepancies Between Code and Live Database

1. **`subscriptions.type` does not exist in DB:** UI attempts to write `type: 'Subscription'`, which will fail if executed through the standard UI form without DB migration.
2. **`vehicle_service_logs.expense_id` does not exist in DB:** Service entry form code includes `expense_id: linkedServiceExpId`, which fails on insert if unhandled.
3. **`family_members.sibling_ids` does not exist in DB:** `schema.sql` defines `sibling_ids UUID[]`, but the live DB table does not have this column.
4. **`history_expenses.tags` is `text`, not array:** Application code sends an array `["transfer"]`, which PostgreSQL coerces to text.
5. **Correlations page reads exact ASCII habit names:** Hardcoded to look for `sleep_hours`, `water_liters`, `meditation_minutes`, `steps`.
6. **Missing 10 tables:** `diet_targets`, `diet_food_library`, `diet_logs`, `diet_water_logs`, `diet_combos`, `biometrics_definitions`, `biometrics_logs`, `biometrics_targets`, `tamil_relationship_master`, `detailed_monthly_expenses`.
7. **Midnight Bedtime Wrap Bug:** `lib/habit-scoring.ts` treats times like `00:30` as `0.5`, evaluating bedtime as Failure instead of Success.
8. **`detailed_monthly_expenses` is unused in UI:** Query in `UnifiedReportEngine.tsx` loads into a state variable that has no UI consumer.
