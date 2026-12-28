# Engineering Estimation — Implementation Plan

## Branch and safety

- Integration base: `aagami/phase-1-foundation`
- Feature branch: `aagami/engineering-estimation-v1`
- Do not push directly to `main`.
- Do not deploy or run Prisma schema push against production as part of this feature branch.

## Delivery sequence

| ID | Work package | Completion evidence |
|---|---|---|
| ENG-01 | Approved SRS and workflow | `docs/AAGAMI_ENGINEERING_SRS_V1.md` |
| ENG-02 | Deterministic pricing core | `lib/engineering-estimation.ts` |
| ENG-03 | Rate-source tests | `__tests__/engineering-estimation.test.ts` |
| ENG-04 | Rate/profile/snapshot/review schema | New Prisma models in `prisma/schema.prisma` |
| ENG-05 | Standard Design Library | Populate only from Engineer-verified source drawings/specifications |
| ENG-06 | Authenticated API integration | Protected routes for rate CRUD, estimate calculation, review and final issue |
| ENG-07 | Project input UI | Profile-driven wizard with explicit override tracking |
| ENG-08 | Report templates | Government + Commercial, Nepali + English |
| ENG-09 | PDF/Excel rendering | Unicode font verification, print regression tests |
| ENG-10 | Migration and production release | PostgreSQL migration rehearsal, backup/restore, Engineer acceptance |

## Implemented in this branch

- SRS v1.0 with confirmed rate, input and approval decisions.
- Pure TypeScript pricing core that supports verified government rates (district + fiscal year), verified market rates (supplier + quote date), mixed source per BOQ line and documented custom rates.
- Explicit failure for missing/duplicate/unverified rates; no silent district/year fallback.
- Cost summary with charges, taxable base and VAT; market rates identify whether VAT/transport are included.
- Final-report issuance guard that requires approval of the current revision.
- Prisma data models for government rates, market rates, versioned design profiles, estimate snapshots and engineering reviews.
- Regression tests for rate resolution and approval guard.
- Quality workflow now runs on this feature branch.

## Additional implementation delivered

- Owner/Engineer sign-in, password hashing, signed HTTP-only session cookies and one-time two-account bootstrap.
- Server-side role checks, two unique device slots, Owner device listing/revocation.
- Existing orders, master-data, settings and visual-generation APIs now require an active account/device; destructive master-data and order deletion is Owner-only.
- Authenticated government/market rate and draft profile APIs.
- Estimate calculation loads verified rates from the database, requires a published profile, and persists an immutable input/BOQ/pricing/cost snapshot.
- Submit-for-review, Engineer profile publication, estimate review and current-revision final issue endpoints.
- A bilingual Government/Commercial print report page rendered only from a Final Issued snapshot.

## Important remaining work / release blockers

This is a first implementation slice, not a production-complete estimation application. The current legacy calculator still contains hard-coded assumptions and is not structural certification. The API/security foundation is now wired, but the full profile-driven interactive estimator UI, profile/rate administration screens, full PDF template/Unicode font packaging, XLSX export, and production PostgreSQL migration are not complete. The schema must be migrated only after a tested backup/restore rehearsal.

Before live use:
1. Complete the profile-driven estimator, rate administration, profile publication and review UI.
2. Connect the existing greenhouse geometry/BOQ generator to the new traceable pricing snapshot without bypassing formula validation.
3. Have a qualified engineer verify all formula rules and standard profiles against approved drawings and site conditions.
4. Package and verify a Unicode Nepali font; complete formal Government/Commercial PDF and XLSX export.
5. Add full security tests, audit history for device/profile/rate changes, rate limiting and CSRF/origin protections.
6. Run CI, migrate SQLite development data to PostgreSQL with rehearsal, backup/restore and Engineer acceptance.

## Data required from AAGAMI

- Engineer-approved naturally ventilated polyhouse drawings and member schedules.
- Confirmed standard profiles and allowable dimensions.
- District government rate schedule PDFs and fiscal-year labels.
- Current supplier quotations with specifications, quote dates, VAT and transport inclusions.
- Verified AAGAMI company identity, logo, address and contact details.

Unverified or sample prices in the legacy seed data must not be represented as current official government rates or verified supplier quotations.


## Reframed product direction (2026-12-28)

The product priority is now a shop-counter design-to-print workflow, not a rate-catalogue-first application. See:
- `docs/NEPAL_GREENHOUSE_DESIGN_STUDY.md` — Nepal site inputs, greenhouse/tunnel families, complete material/civil/automation BOQ and drawing requirements.
- `docs/SHOP_COUNTER_WORKFLOW.md` — customer intake, AI assistance, quantity-first estimating and print outputs.
- `docs/AAGAMI_ENGINEERING_SRS_V1.md` — updated product requirements.

Rates are editable Engineer-maintained data and may remain pending on a quantity-only draft. Structural formulas and dimensions remain versioned and reviewed. The current legacy calculator contains fixed spacing/foundation assumptions; do not treat those as validated engineering defaults. Before profile release, replace or explicitly mark each unverified rule and add regression tests.

The immediate implementation order is: (1) canonical parametric site/structure/member model, (2) deterministic geometry and full quantity take-off independent of price, (3) vector drawing output generated from the same model, (4) shop-counter wizard, (5) configurable materials/civil/automation packages, (6) bilingual print and exports, (7) AI-assisted intake. Rate administration is supporting functionality rather than the critical path.
