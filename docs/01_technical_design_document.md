# Technical Design Document: Resiliessance Personal Operating System

**Document Version:** 2.0 (Comprehensive Architecture Specification)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Executive Summary & Architectural Philosophy

Resiliessance is an enterprise-grade, all-in-one personal operating system and life-ERP platform designed to unify daily habits, personal finance, nutrition and biometrics, workout resistance tracking, knowledge management (Second Brain), family kinship trees, vehicle lifecycle tracking, asset maintenance, tasks, skills, and pet care into a unified, ultra-responsive digital cockpit.

The platform is engineered using modern Next.js 16 (App Router) and React 19, coupled with Supabase (PostgreSQL with Row Level Security) for persistent relational storage, and deployed onto the Cloudflare edge network via `@opennextjs/cloudflare` and Wrangler.

---

## 2. Global Architecture Diagram

```
+-----------------------------------------------------------------------------------+
|                                Client Devices                                     |
|  (Desktop Browser, Mobile PWA, Tablet - Responsive Tailwind CSS v4 + Radix UI)    |
|  - Standalone PWA Manifest (app/manifest.ts) & Service Worker (public/sw.js)      |
|  - Optimistic Local State Transitions & Sonner Toast Feedback                     |
+-----------------------------------------------------------------------------------+
                                          |
                         HTTPS / TLS 1.3  |  Service Worker Push (Web Crypto)
                                          v
+-----------------------------------------------------------------------------------+
|                        Cloudflare Edge Network & CDN                              |
|   +-----------------------------------------------------------------------------+ |
|   |                  Cloudflare Worker (OpenNext Runtime)                       | |
|   |  - Edge SSR & React Server Components (Next.js 16.2.4)                      | |
|   |  - Static Asset Delivery (.open-next/assets)                                | |
|   |  - Edge API Handlers (/api/push, /api/global-search, /api/generate-vapid)   | |
|   +-----------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------------+
                                          |
                                          | PostgREST / Supabase JS Client (HTTPS)
                                          v
+-----------------------------------------------------------------------------------+
|                        Supabase Managed Cloud Platform                            |
|   +-----------------------------------------------------------------------------+ |
|   |                       PostgreSQL 15+ Relational DB                          | |
|   |  - 28+ Normalized Domain Tables                                             | |
|   |  - Row Level Security (RLS) Policies on Every Entity                        | |
|   |  - Foreign Key Cascades, Compound Indexes & UUID Primary Keys               | |
|   |  - Realtime Change Data Capture (CDC via WebSockets)                        | |
|   +-----------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------------+
                                          |
                                          | VAPID Push Subscriptions (RFC 8291/8292)
                                          v
+-----------------------------------------------------------------------------------+
|                     Browser Push Notification Services (APNs / FCM)               |
+-----------------------------------------------------------------------------------+
```

---

## 3. Core Component Breakdown Across All 18 Domains

### 3.1 Presentation Layer (Frontend & UI)
- **Framework:** Next.js 16.2.4 with React 19.2.4.
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`) with CSS custom properties and theme tokens.
- **Component Primitives:** Radix UI primitives (`@radix-ui/react-*`), Lucide Icons (`lucide-react`), Phosphor Icons (`@phosphor-icons/react`), and Recharts for interactive data visualization.
- **Mobile Experience:** Progressive Web App (PWA) manifest (`app/manifest.ts`), touch-friendly layouts, mobile dock navigation (`components/dock/`), safe-area inset management, and pull-to-refresh capabilities.

### 3.2 Domain Services Architecture (`lib/services/`)
Business logic is strictly decoupled from presentation components and encapsulated in dedicated, typed services:

1. **`finance.ts`**: Manages liquidity accounts (`liquidity`), transaction logs (`history_expenses`), capital assets (`assets`), debts (`liabilities`), recurring bills (`subscriptions`), and budget plans (`budget_plans`).
2. **`habits.ts` & `habit-scoring.ts`**: Handles habit registration, daily logs (`habit_data`), frequency calculations (fixed, flexible, custom intervals, day-of-week), and Joker card streak protection.
3. **`relationshipEngine.ts` & `bloodTree.ts`**: Traverses multi-generational family trees, discovering Lowest Common Ancestors (LCAs), degree of separation, and culturally accurate Tamil nomenclature (`tamil_relationship_master`).
4. **`diet.ts`**: Aggregates daily macronutrients (Protein, Carbs, Fats, Total Kcal), sequences meal logs, and validates against nutrition targets.
5. **`workout.ts`**: Manages workout routine templates, ordered exercise sequences, prescribed target sets, and calendar scheduling (`scheduled_workout`).
6. **`tasks.ts` & `task-recurrence.ts`**: Recurrence rules engine calculating next due dates, interval anchors, priority inbox filtering, and SquareShift action tasks (`action_tasks`).
7. **`vehicles.ts` & `vehicle-calculations.ts`**: Fleet manager calculating fuel economy, mileage trends, and component wear based on dual thresholds (odometer distance vs calendar months).
8. **`inventory.ts`**: Tracks physical asset locations, warranty expiration alert triggers (30 and 7 days), maintenance schedules, and purchase wishlists.
9. **`skills.ts`**: Manages deliberate practice logs, competency progression, and milestone achievements.
10. **`pets.ts`**: Manages pet profiles, daily care logs, medication schedules, and veterinary records.
11. **`activity.ts`**: Aggregates multi-domain events into a unified chronological activity timeline (`activity_timeline`).
12. **`base.ts` & `supabase.ts`**: Supabase PostgREST database client singleton and shared database query abstractions.

---

## 4. End-to-End Transaction & Data Flows

### 4.1 Daily Habit Adherence Flow
```
User checks off habit in /habits/daily-log
       │
       ▼
UI performs optimistic state update with haptic feedback
       │
       ▼
Calls lib/services/habits.ts -> upsertHabitLog(date, habit, value)
       │
       ▼
PostgreSQL executes UPSERT into habit_data on (date, habit)
       │
       ▼
lib/habit-scoring.ts computes score: Success / Tolerance / Critical / Failure / Joker / Not Entered
       │
       ▼
Dashboard Life Score & Activity Timeline (/activity-timeline) reflect update
```

### 4.2 Financial Envelope Allocation & Net Worth Aggregation Flow
```
User logs expense or modifies account balance in /finance
       │
       ▼
lib/services/finance.ts writes to history_expenses and updates liquidity
       │
       ▼
Virtual envelopes in savings_allocations dynamically reconcile remaining liquid capacity
       │
       ▼
Aggregate Net Worth is computed: Σ(Liquidity) + Σ(Assets) + Σ(Receivables) - Σ(Liabilities)
       │
       ▼
Recharts historical net worth curve updates seamlessly
```

### 4.3 Kinship Tree Traversal Flow
```
User selects Person A and Person B in /people/relationships
       │
       ▼
lib/services/relationshipEngine.ts builds bidirectional adjacency list from family_members
       │
       ▼
Breadth-First Search (BFS) computes Lowest Common Ancestor (LCA) path
       │
       ▼
Engine determines generational offset (ΔG), gender path, and relative chronological age
       │
       ▼
Queries tamil_relationship_master for exact cultural match (e.g. Periyappa, Chithi, Machan)
       │
       ▼
Renders animated relationship path card with English definition and Tamil script
```

### 4.4 Vehicle Component Lifespan Wear Degradation Flow
```
User logs current odometer in /vehicles/mileage or fuel receipt in /vehicles/fuel
       │
       ▼
lib/services/vehicles.ts updates current_odometer on vehicle_config
       │
       ▼
lib/vehicle-calculations.ts iterates over active vehicle_components:
   Wear_odo  = (Current_Odo - Installed_Odo) / Limit_Odo * 100%
   Wear_time = (Elapsed_Months) / Limit_Months * 100%
   Effective_Wear = max(Wear_odo, Wear_time)
       │
       ▼
If Effective_Wear >= 85%, component triggers Amber Warning
If Effective_Wear >= 100%, component triggers Critical Service Alert and Push Notification
```

### 4.5 Cross-Domain Correlation Analytics Flow
```
User opens /reports/correlations
       │
       ▼
Aggregates time-series vectors: Sleep vs Habit Adherence, Workout Volume vs Mood, Expenses vs Stress
       │
       ▼
Computes Pearson correlation coefficient (r) across aligned dates
       │
       ▼
Renders scatter plots and correlation insights in Recharts UI
```

---

## 5. Persistence & Database Design

- **PostgreSQL 15+ Hosted on Supabase:** Relational integrity guarantees consistency across complex financial accounts, family pedigree foreign keys, and asset logs.
- **Row Level Security (RLS):** Every single table is secured with `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`.
- **Foreign Key Cascades:** Deleting a workout template safely removes child exercises and sets (`ON DELETE CASCADE`); deleting a family member cleans up relationship links (`ON DELETE SET NULL`).
- **Realtime Change Data Capture (CDC):** WebSockets publish updates to subscribed clients for collaborative multi-tab consistency.

---

## 6. Web Push Protocol Architecture (RFC 8291 / 8292)

- **Subscription Registry:** Browser requests push permission, obtaining an endpoint, `p256dh`, and `auth` credentials, stored in `push_subscriptions`.
- **Edge Push Dispatch:** Edge route `/api/push/send` constructs encrypted Web Push payloads using `@block65/webcrypto-web-push` and signs JWT authentication using `VAPID_PRIVATE_KEY`.
- **Service Worker Handler (`public/sw.js`):** Intercepts push events in background and displays native OS notifications with deep-links to relevant application tabs.

---

## 7. Performance Budgets & Sizing Constraints

- **Time-to-First-Byte (TTFB):** $< 50\text{ ms}$ globally via Cloudflare Edge CDN.
- **Client Render Latency:** $< 100\text{ ms}$ for all interactive actions via optimistic UI updates.
- **Memory Optimization:** Webpack build configured with `NODE_OPTIONS='--max-old-space-size=2048'` to accommodate large TypeScript schemas and tree analysis.
