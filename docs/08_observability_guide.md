# Observability Guide: Monitoring & Troubleshooting Resiliessance

**Document Version:** 2.0 (Telemetry, Query Optimization & Edge Monitoring)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Observability Architecture

Observability across Resiliessance spans three distributed layers:
1. **Cloudflare Edge Analytics & Worker Tail Logs:** Edge request volume, execution CPU time, response status codes, and unhandled runtime exceptions.
2. **Supabase Database Metrics & PostgREST Logs:** Connection pooling metrics, slow query logs, disk I/O, and PostgREST API latency.
3. **Client-Side Telemetry & Diagnostic Feedback:** In-app toast feedback (`sonner`), service worker push registration states, and React error boundary diagnostics.

---

## 2. Cloudflare Edge Observability

Edge observability is enabled natively in `wrangler.jsonc`:
```jsonc
"observability": {
  "enabled": true
}
```

### 2.1 Live Edge Log Tailing
To monitor live requests, console outputs, and errors across the Cloudflare global edge:
```bash
# Stream all worker requests in real time
npx wrangler tail --name resiliessance

# Stream only error status codes (4xx and 5xx)
npx wrangler tail --name resiliessance --status error
```

### 2.2 Key Performance Indicators (KPIs) & Health Thresholds
- **Cached Asset Latency:** Target $< 50\text{ ms}$ globally.
- **SSR Edge Render Duration:** Target $< 250\text{ ms}$.
- **Worker Error Rate (5xx):** Must remain $< 0.05\%$.
- **Edge Subrequest Quota:** Monitor subrequest counts per invocation to stay within Cloudflare limits.

---

## 3. Supabase Database & Query Performance

Access the Supabase Dashboard (`https://supabase.com/dashboard/project/mfkzyryotmsmevnweuws`):

### 3.1 Key Tables to Monitor for Index Optimization
As data accumulates over years of personal tracking, ensure indexes exist on heavy query targets:
- **`habit_data`:** Index on `(date, habit)` composite key.
- **`history_expenses`:** Index on `(created_at, account)` for rapid financial summaries.
- **`activity_timeline`:** Index on `created_at DESC` to ensure sub-50ms infinite scroll timeline loads.
- **`brain_cards`:** Full-text search index (`GIN(to_tsvector('english', title || ' ' || body))`) for instant search results.

### 3.2 Isolating Slow Queries
In Supabase SQL Editor:
```sql
SELECT query, calls, total_exec_time, mean_exec_time, rows
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;
```

---

## 4. Web Push Telemetry & Token Pruning

The push delivery endpoint (`/api/push/send`) tracks notification outcomes:
- **HTTP 201 Created:** Successful receipt by FCM / Apple Push Notification Service.
- **HTTP 410 Gone / 404 Not Found:** Stale or revoked device subscription. The service automatically prunes the dead token from `push_subscriptions`.
- **HTTP 401 Unauthorized:** Invalid VAPID signature or expired token. Requires checking `VAPID_PRIVATE_KEY` configuration.

---

## 5. End-to-End Tracing: Multi-Domain Quick-Add Action

```
[User inputs: "petrol 1200 shell odo 42150" in Quick Add]
                     │
                     ▼ (Browser Client: lib/blockParser.ts parses tokens)
[Edge API / PostgREST Batch Dispatch]
                     │
                     ▼ (Wrangler Tail: Edge Worker routes subrequests)
[Supabase Database: 3 Coordinated Writes]
   1. INSERT into history_expenses ($1200, "Fuel", "Shell")
   2. UPDATE liquidity (deduct $1200 from primary account)
   3. INSERT into vehicle_fuel_logs (odo: 42150, cost: $1200) & UPDATE vehicle_config current_odometer
                     │
                     ▼ (lib/vehicle-calculations.ts checks wear thresholds)
[Realtime WebSocket Broadcast + Sonner Toast: "Fuel expense & odometer logged!"]
```
