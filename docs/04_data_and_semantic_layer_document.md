# Data & Semantic Layer Document: Resiliessance Schemas & Business Formulas

**Document Version:** 2.0 (Complete Relational Schema & Metric Definitions)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Database Architecture & Standards

Resiliessance utilizes PostgreSQL 15+ hosted on Supabase.
- **Primary Keys:** Cryptographic UUIDs generated via `gen_random_uuid()`.
- **Temporal Tracking:** Automated timestamps `created_at TIMESTAMPTZ DEFAULT now()`.
- **Row Level Security:** Enabled on every table (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`).
- **Integrity Constraints:** Foreign keys with explicit `ON DELETE CASCADE` or `ON DELETE SET NULL` policies.

---

## 2. Complete Relational Schema Inventory (30+ Entities)

### 2.1 Personal Finance & Wealth Ledger
1. **`liquidity`**: Cash, checking accounts, digital wallets, and high-yield savings accounts.
   - *Columns:* `id UUID`, `account_name TEXT UNIQUE`, `balance NUMERIC(14,2)`, `currency TEXT`, `tags TEXT[]`.
2. **`history_expenses`**: Historical transaction ledger for all outflow expenses and inflows.
   - *Columns:* `id UUID`, `created_at TIMESTAMPTZ`, `amount NUMERIC(12,2)`, `category TEXT`, `subcategory TEXT`, `vendor TEXT`, `account TEXT REFERENCES liquidity(account_name)`, `payment_method TEXT`, `notes TEXT`, `tags TEXT[]`.
3. **`assets`**: Fixed assets, real estate, physical items, and investment portfolios.
   - *Columns:* `id UUID`, `asset_name TEXT`, `valuation NUMERIC(14,2)`, `category TEXT`, `updated_at TIMESTAMPTZ`.
4. **`liabilities`**: Debts, mortgages, personal loans, and credit card balances.
   - *Columns:* `id UUID`, `name TEXT`, `outstanding_amount NUMERIC(14,2)`, `interest_rate NUMERIC(5,2)`, `minimum_payment NUMERIC(10,2)`, `due_date DATE`.
5. **`subscriptions`**: Recurring contracts, software licenses, memberships, and bills.
   - *Columns:* `id UUID`, `name TEXT`, `amount NUMERIC(12,2)`, `frequency TEXT` ('monthly'|'quarterly'|'yearly'), `next_due_date DATE`, `category TEXT`, `subcategory TEXT`, `vendor TEXT`, `account TEXT`, `status TEXT` ('active'|'paused'), `type TEXT` ('Subscription'|'Loan'|'Payment').
6. **`savings_goals`**: High-level financial target buckets.
   - *Columns:* `id UUID`, `name TEXT`, `target_amount NUMERIC(12,2)`, `target_date DATE`, `category TEXT`, `status TEXT` ('active'|'completed'|'paused'), `notes TEXT`.
7. **`savings_allocations`**: Virtual envelope allocations partitioning liquid account balances.
   - *Columns:* `id UUID`, `goal_id UUID REFERENCES savings_goals(id) ON DELETE CASCADE`, `account_name TEXT REFERENCES liquidity(account_name) ON UPDATE CASCADE ON DELETE CASCADE`, `allocated_amount NUMERIC(12,2)`, `UNIQUE(goal_id, account_name)`.
8. **`budget_plans`**: Monthly category expenditure ceilings.
   - *Columns:* `id UUID`, `month TEXT` ('YYYY-MM'), `category TEXT`, `subcategory TEXT`, `budgeted_amount NUMERIC(12,2)`, `UNIQUE(category, subcategory, month)`.

### 2.2 Habits & Adherence Tracking
9. **`habit_config`**: Master definitions for tracked habits.
   - *Columns:* `id UUID`, `name TEXT NOT NULL`, `category TEXT`, `target_value NUMERIC`, `unit TEXT`, `frequency_type TEXT` ('fixed'|'flexible'), `days_of_week INTEGER[]`, `interval_count INT`, `interval_unit TEXT`, `interval_anchor DATE`, `flexible_target_count INT`, `joker_days_limit INT DEFAULT 0`, `is_active BOOLEAN DEFAULT true`.
10. **`habit_data`**: Historical execution logs.
    - *Columns:* `id UUID`, `date DATE NOT NULL`, `habit TEXT NOT NULL`, `value NUMERIC`, `status TEXT` ('Success'|'Tolerance'|'Critical'|'Failure'|'Joker'), `notes TEXT`, `UNIQUE(date, habit)`.

### 2.3 Resistance Training & Fitness
11. **`workout_template`**: Routine blueprints.
    - *Columns:* `id UUID`, `name TEXT NOT NULL`, `description TEXT`, `created_at TIMESTAMPTZ`.
12. **`workout_template_exercise`**: Ordered exercise sequences within a routine.
    - *Columns:* `id UUID`, `template_id UUID REFERENCES workout_template(id) ON DELETE CASCADE`, `exercise_name TEXT NOT NULL`, `sort_order INT DEFAULT 0`, `notes TEXT`.
13. **`workout_template_set`**: Prescribed target sets, weight, and repetition brackets.
    - *Columns:* `id UUID`, `template_exercise_id UUID REFERENCES workout_template_exercise(id) ON DELETE CASCADE`, `set_no INT NOT NULL`, `target_weight NUMERIC`, `target_reps INT`.
14. **`scheduled_workout`**: Planned workout sessions mapped to the calendar.
    - *Columns:* `id UUID`, `template_id UUID REFERENCES workout_template(id) ON DELETE CASCADE`, `scheduled_date DATE NOT NULL`, `status TEXT DEFAULT 'planned'`, `created_at TIMESTAMPTZ`.

### 2.4 Nutrition, Diet & Biometrics
15. **`diet_food_log`**: Daily food and meal consumption logs.
    - *Columns:* `id UUID`, `date DATE NOT NULL`, `meal_type TEXT` ('Breakfast'|'Lunch'|'Dinner'|'Snack'), `food_name TEXT NOT NULL`, `serving_qty NUMERIC`, `serving_unit TEXT`, `calories NUMERIC`, `protein NUMERIC`, `carbs NUMERIC`, `fat NUMERIC`, `created_at TIMESTAMPTZ`.
16. **`food_library`**: Calibrated database of known food items.
    - *Columns:* `id UUID`, `name TEXT NOT NULL UNIQUE`, `calories NUMERIC`, `protein NUMERIC`, `carbs NUMERIC`, `fat NUMERIC`, `default_serving_unit TEXT`.
17. **`nutrition_combos`**: Multi-item grouped recipes for batch logging.
    - *Columns:* `id UUID`, `combo_name TEXT NOT NULL`, `items JSONB`, `total_calories NUMERIC`, `total_protein NUMERIC`.
18. **`nutrition_biometrics`**: Physical body weight and body measurement logs.
    - *Columns:* `id UUID`, `date DATE NOT NULL`, `weight_kg NUMERIC(5,2)`, `body_fat_pct NUMERIC(4,1)`, `waist_cm NUMERIC(5,1)`, `notes TEXT`.

### 2.5 Second Brain (Knowledge Graph)
19. **`brain_cards`**: Atomic Zettelkasten knowledge notes.
    - *Columns:* `id UUID`, `title TEXT NOT NULL`, `type TEXT DEFAULT 'idea'`, `body TEXT`, `source TEXT`, `tags TEXT[]`, `icon TEXT`, `next_review_date DATE`, `review_interval_days INT DEFAULT 7`, `review_count INT DEFAULT 0`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`.
20. **`brain_links`**: Two-way directional edges in the knowledge graph.
    - *Columns:* `id UUID`, `from_card_id UUID REFERENCES brain_cards(id) ON DELETE CASCADE`, `to_card_id UUID REFERENCES brain_cards(id) ON DELETE CASCADE`, `UNIQUE(from_card_id, to_card_id)`.

### 2.6 People, Kinship & Tamil Heritage
21. **`people`**: Unified contacts and relationship directory.
    - *Columns:* `id UUID`, `name TEXT NOT NULL`, `phone TEXT`, `email TEXT`, `dob DATE`, `category TEXT DEFAULT 'Personal'`, `job_title TEXT`, `notes TEXT`, `tags TEXT[]`, `avatar_color TEXT`.
22. **`family_members`**: Pedigree graph for blood tree generation.
    - *Columns:* `id UUID`, `name TEXT NOT NULL`, `dob DATE`, `is_deceased BOOLEAN DEFAULT false`, `dod DATE`, `gender TEXT`, `generation INT DEFAULT 0`, `relation_type TEXT`, `father_id UUID REFERENCES family_members(id) ON DELETE SET NULL`, `mother_id UUID REFERENCES family_members(id) ON DELETE SET NULL`, `spouse_id UUID REFERENCES family_members(id) ON DELETE SET NULL`, `sibling_ids UUID[] DEFAULT '{}'`, `person_id UUID REFERENCES people(id) ON DELETE SET NULL`.
23. **`tamil_relationship_master`**: Comprehensive cultural relationship terminology dictionary.
    - *Columns:* `id UUID`, `code TEXT UNIQUE NOT NULL`, `relationship_term TEXT NOT NULL`, `tamil_script TEXT`, `english_meaning TEXT NOT NULL`, `category TEXT NOT NULL`, `side TEXT NOT NULL` ('paternal'|'maternal'|'direct'|'in-law'), `relative_gender TEXT NOT NULL`, `speaker_gender TEXT DEFAULT 'any'`, `generation_offset INT NOT NULL`, `relative_age_order TEXT DEFAULT 'any'`, `is_active BOOLEAN DEFAULT true`, `notes TEXT`.

### 2.7 Vehicles & Fleet Maintenance
24. **`vehicle_config`**: Fleet master registry.
    - *Columns:* `id UUID`, `make TEXT NOT NULL`, `model TEXT NOT NULL`, `year INT`, `license_plate TEXT`, `vin TEXT`, `current_odometer INT NOT NULL DEFAULT 0`, `created_at TIMESTAMPTZ`.
25. **`vehicle_components`**: Installed wear items under degradation monitoring.
    - *Columns:* `id UUID`, `vehicle_id UUID REFERENCES vehicle_config(id) ON DELETE CASCADE`, `component_name TEXT NOT NULL`, `category TEXT NOT NULL`, `brand_model TEXT`, `cost NUMERIC(12,2)`, `installed_date DATE NOT NULL`, `installed_odometer INT NOT NULL`, `limit_odometer INT`, `limit_months INT`, `is_active BOOLEAN DEFAULT true`.
26. **`vehicle_component_history`**: Audit trail of retired wear items.
    - *Columns:* `id UUID`, `component_id UUID REFERENCES vehicle_components(id) ON DELETE SET NULL`, `vehicle_id UUID REFERENCES vehicle_config(id) ON DELETE CASCADE`, `component_name TEXT NOT NULL`, `category TEXT NOT NULL`, `installed_date DATE NOT NULL`, `installed_odometer INT NOT NULL`, `replaced_date DATE NOT NULL`, `replaced_odometer INT NOT NULL`, `distance_traveled INT NOT NULL`, `months_in_service INT NOT NULL`, `cost NUMERIC(12,2)`, `replacement_reason TEXT`.
27. **`vehicle_fuel_logs`**: Fuel receipts and mileage calculations.
    - *Columns:* `id UUID`, `vehicle_id UUID REFERENCES vehicle_config(id) ON DELETE CASCADE`, `date DATE NOT NULL`, `odometer INT NOT NULL`, `liters NUMERIC(8,2) NOT NULL`, `total_cost NUMERIC(10,2) NOT NULL`, `station TEXT`, `full_tank BOOLEAN DEFAULT true`.
28. **`vehicle_service_logs`**: Maintenance and repair receipts.
    - *Columns:* `id UUID`, `vehicle_id UUID REFERENCES vehicle_config(id) ON DELETE CASCADE`, `service_date DATE NOT NULL`, `odometer INT NOT NULL`, `service_center TEXT`, `work_performed TEXT NOT NULL`, `cost NUMERIC(12,2)`, `notes TEXT`.

### 2.8 Inventory, Warranties & Maintenance
29. **`inventory_items`**: Physical item catalog.
    - *Columns:* `id UUID`, `name TEXT NOT NULL`, `category TEXT`, `location TEXT`, `purchase_date DATE`, `purchase_price NUMERIC(12,2)`, `warranty_provider TEXT`, `serial_number TEXT`, `model_number TEXT`, `warranty_duration_months INT`, `warranty_expiry_date DATE`, `enable_warranty_alerts BOOLEAN DEFAULT true`, `warranty_alert_days_before INT[] DEFAULT '{30,7}'`.
30. **`asset_maintenance_schedules`**: Recurring servicing cycles for appliances and tools.
    - *Columns:* `id UUID`, `item_id UUID REFERENCES inventory_items(id) ON DELETE CASCADE`, `task_name TEXT NOT NULL`, `frequency_value INT NOT NULL`, `frequency_unit TEXT NOT NULL`, `last_performed_at TIMESTAMPTZ`, `next_due_at TIMESTAMPTZ NOT NULL`, `notes TEXT`.
31. **`asset_maintenance_logs`**: Executed maintenance records.
    - *Columns:* `id UUID`, `schedule_id UUID REFERENCES asset_maintenance_schedules(id) ON DELETE CASCADE`, `item_id UUID REFERENCES inventory_items(id) ON DELETE CASCADE`, `performed_at TIMESTAMPTZ DEFAULT now()`, `notes TEXT`, `cost NUMERIC(12,2)`.
32. **`inventory_wishlist`**: Planned purchases with priority flags.
    - *Columns:* `id UUID`, `name TEXT NOT NULL`, `estimated_price NUMERIC(12,2)`, `priority TEXT DEFAULT 'medium'`, `buy_url TEXT`, `savings_goal_id UUID REFERENCES savings_goals(id) ON DELETE SET NULL`, `notes TEXT`.

### 2.9 Skills, Pets, Tasks & System Infrastructure
33. **`skills` & `skill_logs`**: Deliberate practice hours and competency progression logs.
34. **`pets`, `pet_logs`, `pet_medications`**: Pet health, dietary logs, vet visits, and medication dosages.
35. **`tasks` & `action_tasks`**: GTD tasks and SquareShift project action items with recurrence and priority metadata.
36. **`push_subscriptions`**: VAPID Web Push client device subscriptions (`endpoint`, `p256dh`, `auth`, `device_name`).
37. **`activity_timeline`**: Multi-domain event stream unifying historical logs across all tables.

---

## 3. Mathematical Formulas & Semantic Metric Definitions

### 3.1 Net Worth Equation
$$\text{Net Worth} = \sum_{a \in \text{Liquidity}} \text{balance}(a) + \sum_{ast \in \text{Assets}} \text{valuation}(ast) + \sum_{r \in \text{Receivables}} \text{amount}(r) - \sum_{l \in \text{Liabilities}} \text{outstanding}(l)$$

### 3.2 Savings Envelope Allocations
For any liquidity account $A$, the unallocated available liquidity $L_{\text{free}}(A)$ is defined as:
$$L_{\text{free}}(A) = \text{balance}(A) - \sum_{g \in \text{Goals}} \text{allocated}(g, A)$$
*Invariant:* $L_{\text{free}}(A) \ge 0$ must hold at all times to prevent virtual overdrafts.

### 3.3 Vehicle Component Dual-Threshold Wear Calculation
$$\text{Wear}_{\text{odometer}} = \left( \frac{\text{Current Odometer} - \text{Installed Odometer}}{\text{Limit Odometer}} \right) \times 100\%$$
$$\text{Wear}_{\text{temporal}} = \left( \frac{\text{Current Date} - \text{Installed Date (in Months)}}{\text{Limit Months}} \right) \times 100\%$$
$$\text{Effective Component Wear} = \max\left(\text{Wear}_{\text{odometer}}, \text{Wear}_{\text{temporal}}\right)$$
- If $\text{Effective Wear} \ge 85\% \implies \text{Status: Amber Warning}$.
- If $\text{Effective Wear} \ge 100\% \implies \text{Status: Red Critical Service Due}$.

### 3.4 Spaced Repetition Review Interval (SM-2 Adapted)
Given card repetition count $n$ and user recall grade $q \in [0, 5]$:
$$I(1) = 1 \text{ day}, \quad I(2) = 6 \text{ days}, \quad I(n) = I(n-1) \times EF$$
$$EF' = EF + (0.1 - (5 - q) \times (0.08 + (5 - q) \times 0.02))$$
where $EF$ (Ease Factor) has a lower bound of $1.3$.

### 3.5 Cross-Domain Pearson Correlation Coefficient ($r$)
In `/reports/correlations`, correlation between two life metrics $X$ (e.g. daily workout volume) and $Y$ (e.g. habit adherence score) across $N$ matched calendar days is calculated via:
$$r = \frac{\sum_{i=1}^N (X_i - \bar{X})(Y_i - \bar{Y})}{\sqrt{\sum_{i=1}^N (X_i - \bar{X})^2 \sum_{i=1}^N (Y_i - \bar{Y})^2}}$$
Statistical significance is reported alongside scatter plot distributions.
