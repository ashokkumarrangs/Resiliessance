# User Guide & Admin Guide: Operating Resiliessance

**Document Version:** 2.0 (Complete User Manual & Operational Guide)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## Part 1: User Manual

### 1. The Daily Operating Loop
Resiliessance is built around a natural three-part daily rhythm:

```
[08:00 AM - Morning Briefing]
  ├─ Review Today's Agenda on Home Dashboard (app/page.tsx)
  ├─ Check due tasks in /tasks/today and SquareShift focus items
  └─ Review scheduled workouts and any subscriptions due today

[12:00 PM - Midday Rapid Capture]
  ├─ Tap floating Quick Add (+) button on mobile dock
  ├─ Rapid-log lunch macros via /nutrition/logs or saved Meal Combos
  └─ Dump fleeting ideas into /second-brain/inbox without changing contexts

[07:00 PM - Evening Workout & Review]
  ├─ Open /workout/logger to run your scheduled workout template
  ├─ Complete daily habit check-ins in /habits/daily-log (claim a Joker card if ill)
  ├─ Log daily fuel/odometer updates in /vehicles/fuel
  └─ Review unified Activity Timeline (/activity-timeline) to see full day's accomplishments
```

---

### 2. Module-by-Module Operation

#### 2.1 Personal Finance (`/finance`)
- **Logging Transactions (`/finance/transactions/expense`):** Record daily expenses with vendor, category, and payment account.
- **Managing Liquidity (`/finance/liquidity`):** Keep bank balances updated to reflect exact cash on hand.
- **Savings Envelopes (`/finance/savings`):** Partition checking/savings balances into target virtual envelopes (e.g. Vacation, Taxes) without opening new bank accounts.
- **Subscriptions (`/finance/subscriptions`):** Track recurring bills and cancel unused services before renewal dates.
- **Net Worth Tracking (`/finance/net-worth`):** Monitor historical balance sheet trajectory over months and years.

#### 2.2 Habits & Streaks (`/habits`)
- **Daily Matrix (`/habits/daily-log`):** Check off completed habits with one tap.
- **Custom Frequencies (`/habits/manage`):** Configure habits for specific days of the week (e.g., Gym on Mon/Wed/Fri). The scoring engine will never penalize off-schedule rest days.
- **Joker Cards:** If an emergency or illness occurs, claim a Joker card to safeguard your streak while maintaining authentic data.

#### 2.3 Workout & Resistance Training (`/workout`)
- **Routine Templates (`/workout/templates`):** Build structured routines (e.g. Push, Pull, Legs) with exercise sequences, target weights, and rep ranges.
- **Live Logger (`/workout/logger`):** Log actual weights lifted and repetitions during each set.
- **Rest Interval Timer (`/workout/timer`):** Use precision countdown timers (60s, 90s, 120s) between heavy sets.

#### 2.4 Nutrition & Biometrics (`/nutrition`)
- **Daily Food Log (`/nutrition/logs`):** Track meals and monitor real-time macronutrient progress bars (Protein, Carbohydrates, Fats, Total Kcal).
- **Meal Combos (`/nutrition/library/combos`):** Group frequent foods into reusable one-click combos (e.g. "Standard Breakfast Bowl").
- **Biometrics (`/nutrition/biometrics`):** Record body weight and measurements to visualize body composition changes.

#### 2.5 Second Brain & Knowledge Graph (`/second-brain`)
- **Knowledge Cards (`/second-brain/cards`):** Save markdown notes categorized into 7 card types (Idea, Book Note, Quote, Insight, etc.).
- **Bi-Directional Linking:** Link cards together to explore interconnected topic graphs.
- **Spaced Repetition (`/second-brain/review`):** Practice active recall on resurfaced cards scheduled via the SM-2 algorithm.

#### 2.6 People, Family Tree & Tamil Kinship (`/people`)
- **Directory (`/people/directory`):** Manage personal and professional contacts with tags and categories.
- **Blood Tree (`/people/heritage`):** Explore your multi-generational pedigree family tree on an interactive canvas.
- **Tamil Relationship Calculator (`/people/relationships`):** Select any two relatives in your tree to resolve precise traditional Tamil kinship nomenclature (*Periyappa, Chithi, Athai, Machan, Mama*).

#### 2.7 Vehicles & Fleet Maintenance (`/vehicles`)
- **Fuel Receipts (`/vehicles/fuel`):** Record fuel volume, cost, and odometer reading to automatically calculate fuel economy.
- **Component Wear Tracker (`/vehicles/components`):** Monitor wear items (Engine Oil, Brake Pads, Tires). When component wear reaches 85%, an amber warning appears; at 100%, a critical service alert triggers.

#### 2.8 Inventory, Warranties & Wishlist (`/inventory`)
- **Warranty Alarms:** Automatically notifies you 30 days and 7 days prior to warranty expirations on registered electronics and appliances.
- **Maintenance Schedules:** Recurring service reminders for home equipment (AC cleaning, water filter replacement).

#### 2.9 Reports & Cross-Domain Correlations (`/reports`)
- **Executive Summaries (`/reports/summary`):** Review weekly, monthly, and yearly performance summaries.
- **Correlation Engine (`/reports/correlations`):** Discover data-driven correlations between distinct life areas (e.g. how workout consistency correlates with habit success or sleep duration).

---

## Part 2: System Administrator Guide

### 1. Database Operations via Supabase
- Access the Supabase dashboard: `https://supabase.com/dashboard/project/mfkzyryotmsmevnweuws`.
- **SQL Editor:** Execute schema migrations and review database indexes.
- **Table Editor:** Perform bulk data imports/exports via CSV files for expenses, family members, or inventory items.

### 2. Push Notification & VAPID Configuration
1. Open Resiliessance in your browser and navigate to `/settings`.
2. Under **Push Notifications**:
   - Click **Generate New Keypair** if configuring a new environment.
   - Copy the generated public key into `wrangler.jsonc` (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`).
   - Run `npx wrangler secret put VAPID_PRIVATE_KEY` to store the private key securely in Cloudflare.
   - Click **Subscribe to Push Notifications** and grant browser permission.
   - Click **Send Test Notification** to verify real-time delivery.

### 3. Theme Customization & Accessibility
- Toggle between Light Mode and true Dark Mode in `/settings` or using the header toggle. The design system uses CSS tokens that adapt automatically across all components.
