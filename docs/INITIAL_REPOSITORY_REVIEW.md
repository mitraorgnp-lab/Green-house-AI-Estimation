# Initial Repository Review — AAGAMI AGRICULTURE OS

## Existing foundation confirmed
- Next.js App Router, React, TypeScript, Tailwind CSS, Prisma, Vitest.
- SQLite is the current datasource.
- Existing catalog models: pipe, polymer film, mesh, accessories, drip components, company settings.
- Existing order model stores dimensions, selected materials, options, BOQ/summary JSON, totals, and selected visual relation.
- Existing calculator covers structural geometry, pipe quantities, covering, drip, labour/logistics/tax and estimate output.
- Existing order wizard includes client, field/structure, material/drip, and logistics/tax steps.
- Existing output features described in README include printable quotation, CSV, SVG drawings and optional AI visuals.

## Risks and gaps requiring verification
1. Company defaults in CompanySettings identify a different company and address. Replace with configurable AAGAMI profile; do not assume sample defaults are production data.
2. SQLite is suitable for local development but PostgreSQL should be evaluated for production. Migration must preserve existing records.
3. Calculator currently hardcodes MAX_COLUMN_SPACING_M = 3.0 and field profiles with fixed footing depths, bracing multipliers, and concrete bags per column. These are assumptions, not a site-specific structural calculation.
4. Roof input currently uses V/Curve in the documented model; expand via a typed, extensible roof configuration rather than adding scattered conditionals.
5. Pipe model has diameter and thickness but does not yet represent a complete section/material specification (shape, grade, coating, standard, connection and source).
6. Order model stores calculation JSON and totals, but formula/catalog version identity and a formal immutable issued-quotation snapshot need verification/design.
7. Order status currently documented as Draft/Quoted/Approved; a fuller approval/revision lifecycle and role-based authorization are needed.
8. Site-specific engineering inputs (wind basis, exposure, soil, elevation, drainage, design life) need explicit structured records.
9. Test coverage and production build status have not yet been run in this review.

## Safety boundary
Geometry and material take-off can be automated when the inputs and formulas are explicit. Structural adequacy (member sizing, wind/seismic loads, connections, anchorage and foundations) must not be inferred from simple geometry or field labels. Show engineering review status and require a qualified engineer's approval where required.

## Next audit files
Inspect all routes and API handlers, validation/types, seed data, auth/authorization, quotation rendering, visual-generation endpoint, tests, environment handling, and deployment configuration. Record test/build outcomes before changing calculation behavior.


## Additional API/security review
- No `middleware.ts` was found at the repository root during this check.
- The inspected `GET/POST /api/orders`, `GET/PUT /api/orders/[id]`, `POST /api/generate-visual`, and `GET /api/master-data` handlers contain no visible authentication or role/ownership authorization checks.
- The order endpoints expose customer/order information and allow creating or editing orders; the visual endpoint can trigger paid third-party image generation when API keys are configured. Treat this as a production-blocking security issue until authentication, authorization, input limits, and rate limiting are implemented and tested.
- The Prisma seed inserts another company's sample company identity and Nepal-market sample rates when the relevant tables are empty. These values must be reviewed and replaced with AAGAMI-approved company data and verified supplier rates before production use.
- The current order API snapshots BOQ JSON and totals, but does not visibly persist a formula version or catalog/rate snapshot identifier. Historical quotation reproducibility therefore needs a dedicated versioned snapshot design.


## Phase 0 audit — verified findings (2026-12-27)

The following items were checked directly against the current integration branch:

### Repository and current implementation
- The repository is a Next.js 15 / React 19 / TypeScript application using Prisma 6, Zod and Vitest.
- Current top-level application areas include `app`, `components`, `lib`, `prisma`, and `__tests__`. The current code is still organized primarily as pages, shared components and utility files; the approved modular boundaries have not yet been implemented.
- The Prisma schema currently defines eight models: `PipeMaster`, `PolymerMaster`, `MeshMaster`, `AccessoryMaster`, `DripMaster`, `CompanySettings`, `GreenhouseOrder`, and `OrderVisual`.
- The Prisma datasource is `sqlite`; `.env.example` uses a local SQLite file URL. PostgreSQL migration has not been performed.
- The package scripts include `test`, `build`, `db:push`, `db:seed` and `db:setup`. The database setup script runs Prisma generate, schema push and seed together; it must remain a local/disposable-database workflow and must not be used against production.

### Authentication and authorization
- No authentication package or role model is present in the inspected dependency list or Prisma schema.
- No root `middleware.ts` is present in the branch root listing.
- The inspected order, order-detail, master-data, settings and visual-generation API handlers do not contain visible server-side authentication or role/record-ownership authorization checks.
- The order detail API supports read, full update, quick patch and delete operations without a visible authorization boundary. The master-data entity API supports create operations without a visible role check. Settings supports read/update without a visible role check.
- The visual-generation endpoint accepts an order ID and optional custom prompt and may call paid Gemini/OpenAI image services; authentication, input limits and rate limiting are not visible in that handler.

**Assessment:** Do not expose this current API surface to public production traffic until the three approved roles and server-side authorization are implemented and tested. This is the first implementation priority after the audit baseline.

### Engineering and estimate integrity
- `lib/calculator.ts` enforces a hard-coded maximum column spacing of 3.0 m and includes fixed field-based footing-depth, bracing-factor and concrete-quantity profiles.
- `lib/validation.ts` repeats the maximum-spacing restriction and currently limits roof shape to `V` or `Curve`.
- The current tests explicitly assert these legacy rules. They prove expected behavior of the current calculator, not structural adequacy for a real site.
- The current order schema stores BOQ and summary JSON plus monetary totals. The inspected order create/update handlers recalculate and overwrite those fields using the current catalog. A formula-version identifier and immutable issued-quotation revision snapshot are not visible.
- The current model does not yet contain dedicated customer/site, design review/approval, user/role, audit-event or quotation-revision models.

### Company and seed data
- The current `CompanySettings` defaults and seed data name Himalayan AgroTech & Polyhouse Construction Pvt. Ltd. and use a Lalitpur address and sample contact/PAN values.
- These are existing sample values, not approved AAGAMI company details. Do not replace them with guessed AAGAMI contact, PAN, bank or address data.
- Seed data also includes sample material rates. They must be reviewed against verified supplier quotations before production use.

### Verification status and next actions
- This repository audit was performed by reading branch files through GitHub. No local install, test run, TypeScript check or production build was executed in this audit step.
- Do not change the calculator's engineering assumptions or migrate the database as part of this audit report.
- Next focused task: design and implement the minimum secure authentication and server-side authorization foundation for exactly three roles — Super Admin, Business Owner and Engineer — after confirming the authentication/session approach and protecting every existing API route.
- Keep the current integration branch as the work target; do not modify `main`.
