# Deployment & Infrastructure Guide: Cloudflare & Supabase Setup

**Document Version:** 2.0 (Edge Deployment & Cloud Infrastructure)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Cloud Architecture Overview

Resiliessance is built on a distributed, serverless architecture across two primary cloud providers:
1. **Cloudflare Edge Workers:** Delivers the Next.js 16 App Router application, React Server Components (RSC), SSR execution, and edge API routes (`/api/*`) via `@opennextjs/cloudflare`.
2. **Supabase Managed Cloud Platform (AWS):** Houses the PostgreSQL 15+ relational database, Row Level Security policies, automated backups, and Realtime WebSocket pub/sub engine.

---

## 2. Infrastructure as Code & Configuration Files

### 2.1 `wrangler.jsonc` Configuration
```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "resiliessance",
  "main": ".open-next/worker.js",
  "compatibility_date": "2024-11-18",
  "minify": true,
  "compatibility_flags": [
    "nodejs_compat"
  ],
  "assets": {
    "directory": ".open-next/assets",
    "binding": "ASSETS"
  },
  "services": [
    {
      "binding": "WORKER_SELF_REFERENCE",
      "service": "resiliessance"
    }
  ],
  "vars": {
    "NEXT_PUBLIC_SUPABASE_URL": "https://mfkzyryotmsmevnweuws.supabase.co",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "NEXT_PUBLIC_VAPID_PUBLIC_KEY": "BCgrgG00p0lPtv5qiEiQLoKjKOdjynZHO4HWlvpZVRojB1jNR-3qCcbWbaqCj9IlEiXCm2W5tk4G8caf_0rT7sY"
  },
  "observability": {
    "enabled": true
  }
}
```

### 2.2 `open-next.config.ts` Configuration
```typescript
import type { OpenNextConfig } from "@opennextjs/cloudflare";

const config: OpenNextConfig = {
  default: {
    override: {
      wrapper: "cloudflare-node",
      converter: "edge",
      incrementalCache: "dummy",
      tagCache: "dummy",
      queue: "dummy",
    },
  },
};

export default config;
```

---

## 3. Step-by-Step Deployment Procedure

### 3.1 Prerequisites
- Node.js v20+ and `pnpm` installed.
- Cloudflare CLI authenticated via `npx wrangler login`.
- Active Supabase project with `schema.sql` executed in the Supabase SQL editor.

### 3.2 Production Deployment Commands

1. **Install Dependencies:**
   ```bash
   pnpm install
   ```

2. **Verify Code Quality & Type Integrity:**
   ```bash
   pnpm typecheck
   pnpm lint
   ```

3. **Build OpenNext Cloudflare Worker Bundle:**
   ```bash
   pnpm pages:build
   ```
   *(Compiles Next.js 16 and generates `.open-next/worker.js` and `.open-next/assets`)*

4. **Deploy to Cloudflare Global Edge:**
   ```bash
   npx wrangler deploy
   ```

5. **Store Server Secrets Securely in Cloudflare:**
   ```bash
   npx wrangler secret put VAPID_PRIVATE_KEY
   ```

---

## 4. Rollback Procedure

Cloudflare Workers feature immutable versioned releases:
1. Open the Cloudflare Dashboard $\implies$ **Workers & Pages** $\implies$ **resiliessance**.
2. Navigate to the **Deployments** tab.
3. Locate the previous healthy deployment ID.
4. Click **Rollback to this deployment**. Rollback completes globally in $< 5\text{ seconds}$ with zero downtime.

---

## 5. Database Disaster Recovery & Automated Snapshots

- **Daily Backups:** Supabase automatically creates daily snapshots of the PostgreSQL database.
- **Point-in-Time Recovery (PITR):** Available under Supabase Dashboard $\implies$ **Database** $\implies$ **Backups**.
- **Manual CLI Backup Snapshot:**
  ```bash
  npx supabase db dump -f backup_$(date +%Y%m%d).sql
  ```
