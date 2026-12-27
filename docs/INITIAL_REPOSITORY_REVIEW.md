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
