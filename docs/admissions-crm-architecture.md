# CyberBodha Admissions CRM — Isolated Architecture & Release Gate Plan

## 1. Production Protection Guarantees

- **Zero modification to `leads` table:** Existing `migrations/0001_leads.sql` and `submitEnquiry` (`src/lib/lead-actions.ts`) are untouched. Public enrollment forms continue writing to `leads` identically.
- **Additive-only CRM overlay (`migrations/0002_admissions_crm.sql`):** All CRM state (`crm_lead_state`, `crm_follow_ups`, `crm_audit_logs`) lives in separate tables keyed by `lead_id`.
- **Backward-compatible fallback:** If `crm_*` tables are not yet applied in a target database, the CRM backend gracefully falls back to `leads`-only read-only mode (`crmSchemaReady: false`) without crashing.
- **Fail-closed authentication & RBAC:** Server-side `HMAC-SHA256` signed `HttpOnly` session cookies (`cb_crm_session`) with `PBKDF2-SHA256` password verification (`src/lib/crm/crm-auth.server.ts`). Roles (`admissions_admin`, `admissions_counselor`, `admissions_auditor`) are enforced on the server before any data is returned or mutated.

## 2. Isolated Staging Setup (Never Production)

1. **Create an isolated staging D1 database** (do not use production `cyberbodha-leads`):
   ```bash
   npx wrangler d1 create cyberbodha-leads-staging
   npx wrangler d1 execute cyberbodha-leads-staging --remote --file=./migrations/0001_leads.sql
   npx wrangler d1 execute cyberbodha-leads-staging --remote --file=./migrations/0002_admissions_crm.sql
   ```
2. **Seed synthetic test leads** into `cyberbodha-leads-staging` only.
3. **Configure Worker secrets on staging** (never in `VITE_*` client vars, never committed to git):
   - `CRM_SESSION_SECRET` (random >= 32-byte secret)
   - `CRM_USERS_JSON` (JSON array of `{ id, email, name, role, passwordHash }` with `pbkdf2_sha256$...` hashes)

## 3. Rollback Plan

- **Application rollback:** Instant Cloudflare Workers rollback (`npx wrangler rollback <deployment-id>`) or `git revert` on the PR merge commit. Because `/admin/admissions` is an isolated route and `src/routes/admin.tsx` and `src/lib/lead-actions.ts` are untouched, public routes and lead capture remain unaffected.
- **Database rollback:** Because `0002_admissions_crm.sql` only adds `crm_lead_state`, `crm_follow_ups`, and `crm_audit_logs`, rolling back the application leaves `leads` 100% intact with zero data loss.

## 4. Production Release Approval Checklist

- [ ] `bun x tsc --noEmit` passes with 0 errors
- [ ] ESLint passes on all CRM modules with 0 errors
- [ ] `bun run test` passes (auth/RBAC, DB compatibility, enrollment regression, routing)
- [ ] `bun run build` succeeds
- [ ] Staging verification completed with synthetic data
- [ ] Owner approval obtained for `0002_admissions_crm.sql` migration & production Worker secrets (`CRM_SESSION_SECRET`, `CRM_USERS_JSON`)
