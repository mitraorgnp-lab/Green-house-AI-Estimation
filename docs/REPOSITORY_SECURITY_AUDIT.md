# Repository Security Audit — AAGAMI OS Foundation

**Branch reviewed:** `feature/public-site-auth-foundation`  
**Review date:** 2026-12-27  
**Status:** Initial source inspection completed; runtime baseline and full security implementation remain pending.

## 1. Confirmed repository baseline

- Next.js 15.3.x with React 19 and TypeScript.
- Prisma 6.6.x with SQLite configured in `prisma/schema.prisma`.
- Zod is present for request validation.
- The inspected `package.json` does not include Auth.js, another authentication framework, or a password-hashing package.
- The Prisma schema currently has no User, Device, Session, password-reset or audit-log model.
- `package-lock.json` is present. Any dependency change must update this lockfile reproducibly.
- Existing scripts include `build`, `test`, `lint`, `db:push` and `db:seed`. These commands have not yet been run in this review.

## 2. Inspected application routes

### Pages
- `app/page.tsx` — currently renders the Orders Dashboard and queries greenhouse orders directly.
- `app/orders/new/page.tsx`
- `app/orders/[id]/page.tsx`
- `app/orders/[id]/edit/page.tsx`
- `app/master-data/page.tsx`

### API handlers
- `app/api/orders/route.ts` — GET and POST.
- `app/api/orders/[id]/route.ts` — GET, PUT and DELETE.
- `app/api/master-data/route.ts` — GET.
- `app/api/master-data/[entity]/route.ts` — POST.
- `app/api/master-data/[entity]/[id]/route.ts` — PUT and DELETE.
- `app/api/settings/route.ts` — GET and PUT.
- `app/api/generate-visual/route.ts` — POST.

The inspected handlers directly access Prisma and do not currently call a shared authenticated-user or permission guard. This means private order, master-data, settings and visual-generation operations must be protected before the workspace is exposed publicly.

## 3. Data and migration cautions

- The current datasource is SQLite. PostgreSQL is a target architecture decision, not the database currently configured in this branch.
- Do not change the datasource or run a production migration as part of the authentication foundation without a separately reviewed migration and backup/restore test.
- `prisma/seed.ts` seeds company settings and master catalog data and may create sample greenhouse orders when none exist. Authentication bootstrap must not add credentials to this seed or overwrite existing business data.
- Existing greenhouse order calculations, BOQ snapshots and visual records must remain regression-tested.

## 4. Security implementation gates

1. Select and pin compatible authentication and password-hashing dependencies; update and verify `package-lock.json`.
2. Design the User, Device, Session/revocation and audit records, including concurrency-safe enforcement of exactly one Owner and one Engineer and no more than two enrolled devices.
3. Implement a one-time Owner bootstrap that accepts secrets only from server environment/secret storage; never commit passwords or tokens.
4. Implement username/password sign-in, secure sessions, logout/revocation, rate limiting and server-side permission helpers.
5. Protect every page, API handler and any Server Action; UI hiding and middleware redirects are not sufficient.
6. Add automated tests for anonymous access, wrong account type, disabled accounts, device enrollment/revocation, concurrent account/device creation and existing greenhouse workflows.
7. Run dependency installation, Prisma validation/generation, tests, TypeScript checks, lint and production build. Record actual results before declaring the foundation complete.

## 5. Explicit non-actions in this audit

- No application code, Prisma schema, database, seed data, production deployment or `main` branch was changed.
- No dependency was installed.
- No tests, typecheck, lint or production build were executed.
- No claim of production readiness is made.
