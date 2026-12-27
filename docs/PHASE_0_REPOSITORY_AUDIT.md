# Phase 0 — Repository Audit and Verified Baseline

**Reviewed branch:** `feature/public-site-auth-foundation`  
**Reviewed commit:** `6bc0d2650a60f6859c4b8e70a193d3f3bf18327a`  
**Review date:** 2026-12-27  
**Status:** Source and hosted baseline verified. No application code changed in this audit.

यो प्रतिवेदनले हालको branch मा प्रत्यक्ष जाँचिएका तथ्य, CI/Vercel बाट आएको नतिजा, र अर्को चरणका सिफारिस छुट्याउँछ। अघिल्ला audit दस्तावेजलाई प्रमाण मानिएको छैन; source र current checks सँग मिलाएर जाँचिएको छ।

## A. Repository Audit Report

- Repository मा 52 वटा tracked files छन्: Next.js app, 7 API route files, 6 shared UI components, Prisma schema/seed, calculation and formatting libraries, one Vitest file, CI workflow, and product/security documentation.
- Branch `feature/public-site-auth-foundation` को commit माथिको SHA हो। यो draft PR #3 मा `aagami/phase-1-foundation` तर्फ प्रस्तावित छ। PR #3 अझै open छ; यस audit ले merge गरेको छैन।
- PR #3 ले README र architecture/security documentation मात्र बदल्छ; application source परिवर्तन गरेको छैन।
- Local Git clone प्रयास port 443 मा network access नहुँदा रोकियो। त्यसैले source audit connected GitHub connector बाट र baseline hosted workflow बाट गरियो। Local working tree/SQLite database पढ्न सकिएन।
- मुख्य stack: Next.js App Router, React 19, TypeScript, Tailwind CSS, Prisma 6, Zod, Vitest.
- `package.json` मा production build, Vitest, TypeScript ecosystem, Prisma generate/push/seed र `next lint` scripts छन्। Authentication वा password-hashing dependency छैन।

### Verified baseline checks

GitHub Actions Quality Checks run #5, commit `6bc0d2650a60f6859c4b8e70a193d3f3bf18327a`, completed successfully:

| Check | Result |
|---|---|
| `npm ci` | सफल |
| `npx prisma generate` | सफल |
| `npm test` | सफल |
| `npx tsc --noEmit` | सफल |
| `npm run build` | सफल |
| `DATABASE_URL=file:./dev.db npx prisma validate` | सफल; DATABASE_URL बिना चलाउँदा अपेक्षित रूपमा P1012 आयो |
| `npm run lint` | असफल/अधुरो: `next lint` deprecated छ र ESLint config setup prompt देखाएर non-interactive run रोकियो |

Vitest मा एउटा calculator/formatting test file भित्र 14 वटा test cases छन्। तीमध्ये auth, API permission, account/device concurrency, session revocation वा database migration test छैनन्।

Vercel ले यही feature branch/commit को preview deployment **READY** देखाएको छ। यो baseline ले production readiness वा सुरक्षा प्रमाणित गर्दैन। Vercel मा जोडिएको project को हालको `main` deployment छुट्टै छ; त्यसमा `app/page.tsx` मा `Link` import नभएकाले build failure देखिएको छ। त्यो code active audit branch मा छैन, त्यसैले यहाँको feature-branch baseline सँग मिसाइएको छैन।

## B. Existing Feature Inventory

- Orders dashboard: saved greenhouse orders खोज्ने/filter गर्ने, खोल्ने र हटाउने UI.
- Order wizard: ग्राहक/site विवरण, greenhouse dimensions, field type, roof choice, MS/GI pipe, polymer film, mesh, drip options, transport, insurance, labour, discount र VAT.
- Estimate engine: geometry, frame/covering/drip BOQ, logistics/commercial totals र line-item overrides.
- Output: order details, printable quotation/invoice layout, CSV export र SVG greenhouse blueprint.
- AI visuals: optional Gemini Imagen/OpenAI image generation; provider key नभए parametric SVG fallback.
- Master catalog/settings: pipes, polymer, mesh, accessories, drip components, company settings and rates.
- Nepal utilities: NPR formatting/words, PAN validation, district list and local land-unit conversion.

यी सुविधा source मा छन्; हालको calculation वा product behaviour ले site-specific structural safety प्रमाणित गर्दैन।

## C. Current Architecture Diagram

```mermaid
flowchart TD
  Browser[Orders dashboard, wizard, catalog and detail pages]
  Pages[Next.js server pages]
  Routes[Next.js API route handlers]
  Validation[Zod request schemas]
  Domain[Calculator, catalog and Nepal formatting libraries]
  Prisma[Prisma Client]
  SQLite[(SQLite DATABASE_URL)]
  AI[Gemini / OpenAI image APIs]
  SVG[Parametric SVG fallback]

  Browser --> Pages
  Browser --> Routes
  Pages --> Prisma
  Routes --> Validation
  Routes --> Domain
  Routes --> Prisma
  Domain --> Prisma
  Prisma --> SQLite
  Routes --> AI
  Routes --> SVG
```

Verified gaps in the current boundary: pages and API handlers access data directly; no authentication/permission service or audit module sits between the request and private data.

## D. Database Assessment

Current Prisma datasource is SQLite using `DATABASE_URL=file:./dev.db`. The schema defines eight models:

- Catalog: `PipeMaster`, `PolymerMaster`, `MeshMaster`, `AccessoryMaster`, `DripMaster`.
- Business: `CompanySettings`, `GreenhouseOrder`, `OrderVisual`.

There are no user, device, session, password-reset, audit, customer, site, project, approval, quotation-revision or public-inquiry models. Orders store customer details, dimensions, material IDs, commercial inputs, BOQ/summary JSON and totals. They do not store a formula version, material-rate snapshot ID or immutable issued revision. Status is a free string with Draft/Quoted/Approved documented values.

The schema and seed default company settings name a different company; seed data also adds sample catalog rates and can create sample orders. Do not run seed against business data or treat those defaults as AAGAMI-approved production values.

The account's Supabase project is active but its `public` schema has no tables. It is not yet the app database. The Vercel project is linked to this GitHub repository, but Vercel project connector listing returned no service connections and the existing database environment entries contain no usable connection values. Do not switch Prisma or deploy a database change until connection, backup and restore steps are verified.

## E. API Inventory

| Route | Methods | Current purpose | Validation | Auth/permission |
|---|---|---|---|---|
| `/api/orders` | GET, POST | List/search orders; calculate and create estimate | Zod on POST | छैन |
| `/api/orders/[id]` | GET, PUT, DELETE | Read, recalculate/update, delete order; select visuals | Zod on PUT | छैन |
| `/api/master-data` | GET | Return catalog/settings | none | छैन |
| `/api/master-data/[entity]` | POST | Add catalog records | Per-entity Zod | छैन |
| `/api/master-data/[entity]/[id]` | PUT, DELETE | Change/remove catalog records | Zod on PUT | छैन |
| `/api/settings` | GET, PUT | Read/create and update company settings | Zod on PUT | छैन |
| `/api/generate-visual` | POST | Generate/save visual for an order | Required order ID; limited view type parsing | छैन |

The server pages for `/`, `/orders/new`, `/orders/[id]`, `/orders/[id]/edit` and `/master-data` also access private records without an authentication guard. The active feature branch root is the orders dashboard; it does not yet provide the later public-site/internal-workspace split.

## F. Security Gap Analysis

**P0 — block before exposing the private workspace publicly**

1. Anonymous requests can read customer/order data and can create, update or delete orders.
2. Anonymous requests can read/write material catalogs and company settings. Settings GET may create a default record.
3. Visual generation has no user authorization, request-size/prompt-length limit, rate limit, per-user cost control or audit record. Provider calls can incur cost.
4. No authentication, password hashing, sessions, account provisioning, role checks, device enrollment/revocation, CSRF strategy or failed-login throttling exists.
5. No server-side ownership/scope checks exist on order-specific operations.
6. Error/log handling should be reviewed for information exposure and sensitive-data retention.
7. No audit trail exists for pricing, settings, order deletion, design changes or approvals.

Required first release boundary: exactly one Owner (with Super Admin privileges) and one Engineer, no public registration, and at most two authorized devices. Every private page, route and future Server Action must enforce identity and permission server-side.

## G. Greenhouse Engineering Gap Analysis

- Current roof type is only V/gable or Curve/arch. No separate Gable, Gothic, Sawtooth, Ridge-and-Furrow/Multi-Span or Custom geometry contract exists.
- Calculator hardcodes a 3.0 m column-spacing ceiling and field-specific footing/bracing/concrete factors. These are legacy quantity assumptions, not verified structural design rules.
- Site/design basis does not capture wind source/loads, exposure/terrain, soil, drainage, elevation, crop or design life.
- Pipe catalog has diameter, wall thickness and unit mass but lacks complete section shape, grade, standard, coating/corrosion protection, connection and source fields.
- BOQ and estimate are produced, but no formula/rate version registry or immutable issued snapshot exists.
- Status values do not form a permissioned engineering/commercial approval workflow.
- Current drawings and AI visuals are concept/quantity aids. No qualified-engineer structural checks or certification are represented.

## H. Technical Debt Report

- Large UI/calculation files: OrderWizardForm ~76 KB, MasterDataManager ~68 KB, OrderDetailView ~60 KB and calculator ~39 KB. They mix presentation, domain and persistence concerns.
- Route handlers duplicate direct Prisma access and lack shared use cases/guards.
- Business enums and workflow state are mostly strings; validation and persistence can drift.
- BOQ snapshot JSON is useful for display but has no schema/version identity or immutable revision lifecycle.
- Current setup uses `prisma db push`, not a reviewed migration history; seed contains unrelated sample identity/rates/orders.
- Test coverage is limited to calculator/formatting; no API, persistence, auth, permission, security or end-to-end coverage.
- CI runs Node 20, while Vercel project configuration reports Node 26.x; keep build/runtime compatibility explicit.
- Standalone `prisma validate` पास भयो जब local SQLite `DATABASE_URL` दिइयो। `npm run lint` हाल non-interactive CI मा चल्दैन: `next lint` deprecated छ र ESLint config setup prompt मा अड्किन्छ।\n- `npm audit` मा 10 advisories (2 moderate, 6 high, 2 critical) छन्। Transitive issuesमध्ये केही patch/minor upgrade बाट समाधान हुन्छन्; Vitest/Next/Zod मा प्रस्तावित fix ले major upgrade माग्छ।
- Supabase connection and PostgreSQL data migration are not ready; the account project is empty and usable DB connection values are not configured.

## I. Recommended Module Architecture

Keep the approved modular monolith and add boundaries incrementally:

1. `auth`: credentials, bootstrap, account provisioning, session/device enrollment and permissions.
2. `audit`: append-only security/business events and immutable references.
3. `company`: verified company profile and settings.
4. `catalog`: technical specifications, commercial rates and version history.
5. `customers-sites`: customer/site records and access scopes.
6. `engineering`: typed geometry, design basis, calculations and review status.
7. `estimates`: BOQ, formula/rate snapshots, estimate revisions and quotation.
8. `public-content-inquiries`: separately permissioned public content and inquiry intake, only after private access is secured.
9. `operations`: projects, procurement, inventory, finance and service, introduced incrementally.
10. `integrations`: AI adapters, file storage and later IoT/device telemetry with server-side credentials.

Use route handlers as thin adapters; validate inputs and enforce authorization before calling module services. Preserve existing calculator outputs during the security foundation.

## J. Detailed Implementation Backlog

### Phase 0 — baseline and audit
- **Complete for this branch:** repository inventory, source review, hosted test/build baseline and documented gaps.
- **Remaining:** run standalone lint and `prisma validate` in a local or CI environment; inspect a real local SQLite backup only after one is safely supplied/accessed.

### Phase 1 — security foundation (next; no public-site expansion first)
1. Verify current Auth.js/Next.js and password-hashing compatibility; select/pin dependencies and update lockfile.
2. Add secure bootstrap for one Owner using out-of-band secrets. No seeded/default password; disable bootstrap after use.
3. Add the Engineer invitation/activation and verified-email recovery design. Store only hashes of reset tokens; never put credentials in logs/URLs.
4. Implement persistent/revocable server-side sessions and device records. Enforce two accounts and two devices with transaction-safe rules; Owner controls Engineer/device replacement.
5. Add shared `getCurrentUser`, `requireAuthenticatedUser` and permission helpers.
6. Protect every page and API; keep public routes explicitly allowlisted. Add CSRF, secure cookies, rate limiting and safe error responses.
7. Add append-only audit events for account, device, auth, settings, catalog, order, pricing and approval actions.
8. Add tests for anonymous access, Owner/Engineer boundaries, account/device concurrency, revoked sessions, failure throttling and regression of existing order/calculation workflows.
9. Run CI and preview checks; do not switch database provider or deploy production as part of this phase.

### Later phases
- Phase 2: owner-approved Nepali/English-ready public website and public inquiry boundary, after auth is verified.
- Phase 3: authenticated `/workspace` split while preserving current dashboard and APIs.
- Phases 4–6: greenhouse geometry/design-basis, extensible materials, calculation/BOQ versioning, engineer approval and immutable quotation.
- Phases 7–8: procurement, inventory, finance, service, AI and IoT; each with persistence, access, audit and tests.
- Phase 9 customer portal only after the separately required authorization.

## K. Migration and Rollback Plan

### Current safe position
Keep the existing SQLite datasource during Phase 1. No schema or database changes were made by this audit. The empty Supabase project is not a backup of any SQLite data and does not prove there is no production/local data.

### Before a later PostgreSQL migration
1. Identify every database file/environment and owner; take a consistent SQLite backup and verify it can be restored/read.
2. Inventory row counts, relationships, unique fields, JSON payloads, timestamps, defaults and sample-vs-business records.
3. Create a non-production PostgreSQL target and reviewed Prisma migrations; never use `db push`, `db seed`, reset or destructive DDL against production.
4. Migrate a copy; reconcile counts and key totals, test constraints and run the full suite against PostgreSQL.
5. Test application smoke flows, recovery and restore from the backup. Document a go/no-go owner and maintenance window.
6. Cut over only after explicit release approval; retain the old database and previous environment values until verification completes.

### Rollback
Stop writes, route traffic back to the previous deployment/database configuration, restore the verified SQLite backup if writes occurred after cutover, reconcile any post-cutover changes, run smoke checks, and record the incident. Never delete/reset either database as a rollback shortcut.

## Verified, assumed and recommended

- **Verified:** facts tied to the branch SHA, source tree, CI job and Vercel/Supabase account views above.
- **Assumption:** the empty Supabase project is intended for this product; the connected account has only one project. Confirm this before using it as a target.
- **Recommendation:** implement and test Phase 1 on the approved branch while keeping SQLite; connect PostgreSQL only through a separate reviewed migration.
