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

## Important remaining work / release blockers

This is a first implementation slice, not a production-complete estimation application. The current legacy calculator still contains hard-coded assumptions and is not structural certification. Existing API routes currently lack the agreed complete authentication/authorization boundary. The new schema has not been migrated to production, the new models are not yet wired into the application UI/API, and report templates are not yet rendered from persisted snapshots.

Before live use:
1. Complete and test Owner/Engineer authentication and server-side authorization.
2. Build authenticated rate/profile CRUD and connect the pricing core to existing calculation BOQ.
3. Have a qualified engineer verify all formula rules and standard profiles against approved drawings and site conditions.
4. Add review UI and ensure issued documents are immutable.
5. Complete Nepali/English PDF templates and XLSX export.
6. Run CI, database migration rehearsal and backup/restore testing.

## Data required from AAGAMI

- Engineer-approved naturally ventilated polyhouse drawings and member schedules.
- Confirmed standard profiles and allowable dimensions.
- District government rate schedule PDFs and fiscal-year labels.
- Current supplier quotations with specifications, quote dates, VAT and transport inclusions.
- Verified AAGAMI company identity, logo, address and contact details.

Unverified or sample prices in the legacy seed data must not be represented as current official government rates or verified supplier quotations.
