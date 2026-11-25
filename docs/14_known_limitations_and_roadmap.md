# Known Limitations & Strategic Product Roadmap: Resiliessance

**Document Version:** 2.0 (Complete System Boundaries & Future Registry)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Known Technical & Functional Limitations

| Limitation | Technical Context | Architectural Mitigation / Recommended Solution |
|---|---|---|
| **Single-User RLS Scope** | Database policies allow read/write using Supabase anonymous client key. | Execute multi-tenant migration adding `auth.uid() = user_id` policies (detailed in `docs/07_security_guidelines.md`). |
| **Offline Mutations** | Creating records without network connection requires connectivity for PostgREST inserts. | Implement IndexedDB outbox queue synced via the Background Sync API. |
| **Edge Webpack Build Memory** | Extensive TypeScript schemas require Node heap expansion during local build. | Keep `NODE_OPTIONS='--max-old-space-size=2048'` in `package.json` build scripts; implement dynamic code-splitting for Recharts. |
| **iOS Safari Push Background Delivery** | iOS Safari requires users to add the PWA to their Home Screen before push events can fire. | Display an in-app banner explaining the "Add to Home Screen" requirement to iOS users. |
| **Manual Bank Feeds** | Bank accounts require manual balance updates or CSV imports. | Integrate Open Banking APIs (Plaid / Tink / Salt Edge) in Phase 4. |

---

## 2. Comprehensive Product Roadmap (All 17 Enhancement Groups)

The future development roadmap is directly aligned with the Resiliessance Future Feature Registry:

### 🛡️ Group 01 · Foundation & Safety (Phase 1 Target)
1. **User Authentication:** Supabase Auth integration supporting Magic Links and WebAuthn Passkeys.
2. **Lock Down the Database:** Transition RLS policies from permissive anon to strict user-isolated policies (`auth.uid() = user_id`).
3. **Leaked Key Replacement:** Complete key rotation procedure for VAPID private keys and Supabase credentials.
4. **Offline Working Mode:** Local-first caching of habit logs and expenses with automatic background sync when connection resumes.
5. **Full Backup & One-Click Export:** Automated cloud backup snapshots plus a user-facing button to export all personal data as JSON/CSV.

### ⚡ Group 02 · Faster Logging (Phase 2 Target)
1. **Universal One-Line Command Box:** Home screen input parsing compound actions (e.g., *"petrol 1200 shell odo 42150"* files fuel log, expense, and odometer reading simultaneously).
2. **Voice Dictation Input:** Web Speech API integration to hold a button, speak an entry, and auto-populate forms.
3. **Wearables & Health Sync:** Connect Apple HealthKit and Google Fit APIs to automatically import sleep, steps, resting heart rate, and weight.
4. **Sticky Smart Defaults:** Pre-fill entry forms with previous values and provide a 1-click *"Same as yesterday"* button.
5. **Expanded Quick-Add Launchers:** Dedicated monthly quick-add tab alongside daily and weekly grids.

### 🔗 Group 03 · Joining the Modules Up (Phase 2 Target)
1. **Unified Shared Event Stream:** Single common record capturing every event across all 18 modules (action, timestamp, category, cost).
2. **Universal Entity Master View:** Dedicated page for every owned asset or pet showing its complete history: total expenditures, maintenance records, and upcoming schedules.
3. **Omni-Tagging & Unified Search:** Universal tag taxonomy that works across Second Brain cards, expenses, tasks, and inventory items.
4. **Undo Stack & 30-Day Recycle Bin:** Reversible action history with soft-deletes held in a 30-day recovery bin.

### 🎯 Group 04 · Planning Ahead (Phase 3 Target)
1. **Connected OKR Goals:** Connect annual goals to quarters, months, daily habits, and savings envelopes so progress is measured automatically from daily logs.
2. **Unified Master Calendar:** Consolidated interactive calendar displaying workouts, bills, task deadlines, vehicle servicing, and pet appointments with drag-and-drop rescheduling.
3. **Guided Review Walkthroughs:** Structured step-by-step weekly and monthly life review wizards.

### 🤖 Group 05 · Insight & AI (Phase 3 Target)
1. **Confidence Scoring:** Display confidence indicators for data estimates and health metrics.
2. **Heuristic Anomaly Detection:** Real-time flagging of unusual spending spikes, sudden weight shifts, or broken habit streaks.
3. **Single Composite Life Score:** Unified resilience index balancing physical training, habit adherence, and financial stability into a single daily score.
4. **Conversational Plain English Q&A:** "Ask Resiliessance" natural language interface powered by Claude/GPT generating read-only analytical queries.

### 🔔 Group 06 · Reminders That Work (Phase 2 Target)
1. **Automated Scheduled Push Cron:** Serverless cron dispatching push notifications on exact schedules.
2. **Morning Executive Brief:** Automated 8:00 AM push notification summarizing the day's agenda, due subscriptions, and focus habits.
3. **Streak Rescue & Quiet Hours:** Proactive evening alerts for incomplete habits with quiet hours enforcement.

### 💰 Group 07 · Deeper Money Tools (Phase 4 Target)
1. **Multi-Currency Support:** Auto-converting foreign currencies with real-time exchange rates.
2. **Asset Depreciation Engine:** Automated straight-line or declining-balance depreciation on vehicles and electronics.
3. **Savings Envelope Rollovers:** Automatic end-of-month rollover of unspent budget capacity into savings goals.

### 👥 Group 08 · More Than One Person (Phase 4 Target)
1. **Household Accounts:** Shared household budgets, collaborative grocery wishlists, and shared chore assignments.
2. **Public REST API & Webhooks:** Secure API keys allowing personal automations (e.g. Zapier, Shortcuts, Home Assistant) to write to Resiliessance.

### ✂️ Group 09 · What to Drop / Postpone
1. **Postpone Gamification Engine:** Defer virtual avatars and XP systems to preserve clean productivity focus.
2. **Consolidate Report Timeframes:** Focus on Weekly and Monthly reviews, deprecating redundant timeframe tabs.
3. **Standardize Navigation Tabs:** Unify tab styling across all modules.

### 🎨 Groups 10–17 · UX Ergonomics & Polish
- **Group 10 (Typography):** Standardize on 5 explicit type scale sizes; eliminate micro all-caps labels; unify chart color palettes.
- **Group 11 (Navigation):** Bottom navigation dock on mobile; type-to-jump (`Cmd+K`) shortcut; computer-optimized desktop sidebar.
- **Group 12 (Forms):** Bottom-sheet sliding drawers on mobile; instant auto-save; number-pad triggers; iOS zoom fix (`16px` base inputs).
- **Group 13 (Speed):** Optimistic skeleton screens; instant yesterday cache; corner toast feedback.
- **Group 14 (App Feel):** Safe-area notch padding; pull-to-refresh; tactile haptic vibrations on task completion; swipe actions on table rows.
- **Group 15 (Accessibility):** Accessible contrast ratios; pinch-to-zoom support; screen-reader aria labels; standard Lucide/Phosphor iconography.
- **Group 16 (Themes):** True OLED black dark mode; user-selectable accent color themes.
- **Group 17 (Home Screen):** Priority-ranked "Needs Attention" feed; prominent single Life Score; beautifully designed empty states.
