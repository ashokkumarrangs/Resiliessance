# Operations Runbook: Resiliessance System Maintenance

**Document Version:** 2.0 (Day-to-Day Maintenance & Incident Remediation)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Routine Operational Schedule

| Task | Frequency | Automated / Manual | Procedure |
|---|---|---|---|
| **Database Vacuum & Index Maintenance** | Monthly | Automated (Supabase) | Run `VACUUM ANALYZE;` manually in SQL editor after large bulk imports. |
| **Prune Dead Push Subscriptions** | Bi-weekly | Automated | System auto-deletes on HTTP 410; or run `DELETE FROM push_subscriptions WHERE created_at < NOW() - INTERVAL '180 days';`. |
| **Verify Backup Snapshots** | Weekly | Manual | Verify snapshot health in Supabase Dashboard -> Database -> Backups. |
| **Dependency & Vulnerability Audit** | Monthly | Manual | Run `pnpm audit` and apply security patches. |
| **Review Vehicle Wear Warnings** | Weekly | In-App | Check `/vehicles/components` for any parts reaching $\ge 85\%$ threshold. |

---

## 2. Health Check Procedures

### 2.1 Daily 3-Minute Health Check
1. Open the platform home screen (`/`) on mobile or desktop.
2. Confirm the **Today's Agenda** renders without network error toasts.
3. Check the **Activity Timeline** (`/activity-timeline`) to verify recent entries are logged properly.
4. Verify one push notification arrives or trigger a test notification in **Settings** (`/settings`).

### 2.2 Weekly Review Health Check
1. Navigate to **Reports** (`/reports`) and review weekly score aggregates.
2. Verify **Finance** liquidity balances match active bank accounts.
3. Check **Vehicle** odometer warnings to confirm no critical maintenance alerts are unacknowledged.
4. Review **Second Brain** spaced repetition review queue (`/second-brain/review`).

---

## 3. Incident Troubleshooting Matrix

### Incident 1: "Failed to Fetch" or PostgREST Network Errors
- **Symptom:** UI displays red toast alert: "Failed to load data".
- **Root Cause:** Supabase project paused due to free-tier inactivity, or network firewall blocking WebSocket connections.
- **Remedy:**
  1. Open Supabase Dashboard: `https://supabase.com/dashboard/project/mfkzyryotmsmevnweuws`.
  2. If project status is "Paused", click **Restore project** (takes ~60 seconds).
  3. Verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` match active settings.

### Incident 2: Web Push Notifications Not Delivering
- **Symptom:** Test push notification in `/settings` fails to appear on mobile or desktop.
- **Root Cause:** Expired VAPID keys, missing Service Worker permissions, or iOS PWA not installed to Home Screen.
- **Remedy:**
  1. On iOS: Ensure the site is added to Home Screen via Safari Share sheet (required for iOS Web Push).
  2. In browser settings: Confirm notification permissions are set to "Allow".
  3. Navigate to `/settings`, click **Generate New Keypair**, and update `VAPID_PRIVATE_KEY` in Cloudflare Worker secrets.

### Incident 3: Cloudflare 500 Worker Error
- **Symptom:** Browser shows Cloudflare 500 Internal Server Error.
- **Root Cause:** Missing environment variable in `wrangler.jsonc` or unhandled edge promise rejection.
- **Remedy:**
  1. Execute `npx wrangler tail --name resiliessance --status error` in terminal.
  2. Inspect stack trace. Confirm all 4 environment variables are present in `vars`.
  3. If regression occurred following a deployment, execute zero-downtime rollback in Cloudflare Dashboard.

---

## 4. Emergency Support & Escalation Contacts

- **Primary Support Channel:** SquareShift Engineering Operations
- **Infrastructure Lead:** SquareShift Cloud Operations Team
- **Database Administrator:** Supabase Managed Cloud Platform Support
