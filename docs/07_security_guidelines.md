# Security Guidelines: Resiliessance Platform Protection

**Document Version:** 2.0 (Comprehensive Security & Compliance Protocol)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Security Architecture & Threat Model

Resiliessance centralizes highly sensitive personal data: financial account balances, net worth, liabilities, personal health logs, dietary biometrics, physical vehicle telemetry, and genealogical family records. Security is enforced through multi-layered defenses:

```
[Client PWA / Browser]
        │  HTTPS Strict TLS 1.3 / Strict-Transport-Security (HSTS)
        ▼
[Cloudflare Edge Network & WAF]
  - Cloudflare Worker Edge Sandbox (nodejs_compat + OpenNext)
  - Environment Secret Isolation (vars vs wrangler secrets)
        │
        ▼  PostgREST HTTPS API over TLS with JWT Bearer
[Supabase Relational Cloud Engine]
  - PostgreSQL 15+ with Row Level Security (RLS) on all 30+ tables
  - Automated Daily Backups & Point-in-Time Recovery (PITR)
  - Data Encrypted at Rest (AES-256) and in Transit (TLS 1.3)
```

---

## 2. Row Level Security (RLS) & Multi-User Hardening

### 2.1 Baseline Single-User Implementation
Currently, all tables in `schema.sql` have RLS explicitly enabled:
```sql
ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anonymous read/write" ON table_name FOR ALL USING (true) WITH CHECK (true);
```
This architecture facilitates streamlined single-user development while establishing the structural requirement that no queries bypass the RLS engine.

### 2.2 Production Multi-User Hardening Migration (Group 01 · Foundation & Safety)
To enforce strict multi-tenant isolation, execute the following SQL migration:

1. **Add `user_id` Foreign Key Column to All Tables:**
   ```sql
   ALTER TABLE liquidity ADD COLUMN user_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
   ALTER TABLE history_expenses ADD COLUMN user_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
   ALTER TABLE habit_data ADD COLUMN user_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
   -- (Repeat across all application tables)
   ```

2. **Replace Permissive Policies with User-Isolated Policies:**
   ```sql
   DROP POLICY IF EXISTS "Allow anonymous read/write" ON liquidity;
   CREATE POLICY "User isolated access on liquidity" ON liquidity
   FOR ALL
   USING (auth.uid() = user_id)
   WITH CHECK (auth.uid() = user_id);
   ```

3. **Supabase Auth Integration:** Enable Supabase Email Magic Links or Passkeys (`@supabase/auth-ui-react`) to restrict access exclusively to authenticated owners.

---

## 3. Secret & API Key Management Protocol

| Credential | Exposure | Storage Location | Sensitivity | Rotation Procedure |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Client | `.env.local`, `wrangler.jsonc` | Low | Supabase Project Settings -> API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Client | `.env.local`, `wrangler.jsonc` | Medium | Regenerate in Supabase Dashboard (Update all clients) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public / Client | `.env.local`, `wrangler.jsonc` | Low | Regenerate via `/api/generate-vapid` |
| `VAPID_PRIVATE_KEY` | Server-Only | Cloudflare Secrets / `.env.local` | **Critical** | Regenerate via `/api/generate-vapid`, set via `wrangler secret put` |
| Supabase `service_role` Key | Server-Only | Never in Git / Cloudflare Worker | **Critical** | Bypasses all RLS; used only for administrative migrations |

### Key Rotation Steps for Leaked Keys:
1. Open Resiliessance at `/settings`.
2. Click **Generate New Keypair** in the Push Notifications module.
3. Update `wrangler.jsonc` with the new public key and execute:
   ```bash
   npx wrangler secret put VAPID_PRIVATE_KEY
   ```
4. Update client `.env.local` and redeploy the Cloudflare Worker.

---

## 4. Web Push Notification Security (RFC 8291 / 8292)

- Payloads dispatched through `/api/push/send` are encrypted end-to-end between the Cloudflare Worker and the user device using Elliptic Curve Diffie-Hellman (`ECDH prime256v1`) and HMAC-based Key Derivation (`HKDF`).
- All push endpoints are sanitized and validated. If a client endpoint responds with HTTP 410 (Gone) or 404 (Not Found), the subscription record is immediately deleted from `push_subscriptions` to prevent replay attempts and resource waste.

---

## 5. Data Privacy & PII Safeguards

1. **Financial Ledgers:** Liquidity account numbers and financial balances must never be logged in client console output or Cloudflare Worker tail logs.
2. **Genealogical & Relationship Records:** Family tree records containing sensitive biological data (e.g. deceased status, parentage) are isolated behind RLS policies.
3. **Health & Biometrics:** Weight and body measurements in `nutrition_biometrics` are strictly scoped to the user profile.

---

## 6. Developer Security Checklist

- [ ] Ensure no server secrets (such as `VAPID_PRIVATE_KEY` or `service_role`) are prefixed with `NEXT_PUBLIC_`.
- [ ] Verify `.env.local` is listed in `.gitignore` and never committed to version control.
- [ ] Run `pnpm audit` monthly to identify and patch vulnerable Node dependencies.
- [ ] Ensure automated daily backups are active in Supabase with Point-in-Time Recovery (PITR) configured.
- [ ] Enforce HTTPS strict transport security (HSTS) on the Cloudflare custom domain.
