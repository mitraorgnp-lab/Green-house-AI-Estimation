# Engineering SRS 1.0 — Repository Gap Analysis

**Reviewed branch:** `feature/public-site-auth-foundation`  
**Reviewed commit:** `937d75a8d82cc8c0ff5362feb18efe0d95485901`  
**Review basis:** user-provided *AAGAMI Engineering System — SRS 1.0* and source files at the reviewed commit  
**Review date:** 2026-12-27

## 1. Executive summary

The repository already has a useful greenhouse quotation and estimation engine. It has a four-step order wizard, geometric calculations, structural/covering/drip BOQ, configurable cost components, quotation detail/print view and Excel-ready CSV export. The current calculator suite covers key arithmetic and geometry cases.

That is a **partial foundation**, not yet the SRS 1.0 Release 1 engineering reporting system. The largest gaps are:

1. No project/site record distinct from a customer quotation.
2. No versioned, verified standard design profile library.
3. No government rate schedule by district/fiscal year and no supplier/market rate history or source selection.
4. Calculation formulas and assumptions appear in BOQ notes, but lack stable formula IDs/versions and an immutable calculation snapshot with resolved rates and provenance.
5. No controlled engineering review, revision workflow, or approval-gated final issuance.
6. Current print/CSV facilities do not provide the specified Government and Commercial report templates, bilingual PDF export, or real XLSX workbook.
7. Existing seed data uses another company's identity and example rates. It must not be treated as Aagami's production master data.

**Recommendation:** retain and evolve the existing estimator; do not replace it or declare its present output an approved structural design. Keep legacy order behavior available while the new project/report workflow is built in dependency order.

## 2. Evidence and limits

### Verified in source

- Prisma currently uses SQLite.
- Current models are material/rate catalogs, company settings, greenhouse orders, visuals and authentication/session/audit/throttle records. There are no project/site, design-profile-version, government-rate, supplier-rate, calculation-snapshot, review, report-template or report-revision models.
- `OrderWizardForm` has client details, field/structure, materials/drip, and logistics/VAT steps.
- `calculateGreenhouseEstimate` computes structural geometry and structure, covering and drip BOQ, with labor, transport, insurance, discount and VAT summary values. Inputs also include optional fertigation and water tank choices.
- The 14 calculator unit cases cover geometry, structural spacing/roof, terrain adjustments, pipe units, drip, VAT/cost components, overrides, NPR formatting and land-unit conversion.
- `OrderDetailView` supports print-to-PDF through the browser, an Excel-ready CSV export, a drawing/blueprint and AI visual actions. There is no dedicated PDF template or XLSX generation in the reviewed source.
- The latest hosted Quality Checks run (run #15 for this reviewed commit) passed unit tests, TypeScript check and production build. This proves code/build checks, not engineering correctness against a verified project.

### Not verified in this review

- No authenticated end-to-end sample project was created on the preview.
- No engineer-approved Nepal greenhouse drawing/BOQ was supplied for benchmark comparison.
- No government rate source, supplier quotation, fiscal-year schedule or district-specific rate dataset was supplied.
- No local or production database was opened or changed.

## 3. Requirement-by-requirement gap matrix

Legend: **Implemented** = the core exists; **Partial** = useful code exists but misses one or more SRS controls; **Missing** = no matching feature found; **Blocked by reference data** = implementation must wait for authoritative inputs.

| SRS requirement | Status | Current evidence and gap |
|---|---|---|
| FR-01 Project Management | **Partial** | `GreenhouseOrder` stores client and greenhouse quote details. It is not a separate project/site record and lacks the full project ID, municipality/ward, coordinates, purpose/category and prepared-by lifecycle requested. |
| FR-02 Standard Design Library | **Partial / blocked by reference data** | Roof, field type and engineering profiles exist in code. They are not selectable/versioned design profiles with technical references, verification status or profile history. No profile should be marked verified before engineering source data is supplied and reviewed. |
| FR-03 Automatic Input System | **Partial** | Existing wizard gathers client, field/structure, material/drip and logistics/VAT data. It lacks profile selection/auto-fill and conditional facilities for fan-pad, electrical, automation, sensors and IoT. |
| FR-04 Engineering Calculation Engine | **Partial / blocked by reference data** | Geometry, structure, coverings, drip, labor/logistics and cost math exist. Formula notes are not stable formula IDs/versions with recorded assumptions/source. Several calculations are rule-of-thumb quantities; no full load, member-capacity, soil-bearing, foundation reinforcement, ventilation sizing, electrical or automation analysis was found. Mark such quantities estimated and require Engineer review. |
| FR-05 Government Rate Master | **Missing / blocked by reference data** | No district, fiscal-year, official-source, effective-date or verification fields/models. |
| FR-06 Market Rate Master | **Missing / blocked by reference data** | Existing catalog has a single current rate per item. Supplier, location, quote document, VAT/transport inclusion, validity and verification history are absent. |
| FR-07 Rate Selection | **Missing** | BOQ lines have a rate, but no Government/Market/Custom source selection or per-line rate-source provenance. |
| FR-08 BOQ Generation | **Partial** | Structure, covering and drip lines and quantity/rate/amount are generated; overrides are supported. Item code/specification/remarks and source per item are incomplete; override reason and immutable audit history are not guaranteed. |
| FR-09 Cost Estimate | **Partial** | Current summary includes materials, labor, logistics, insurance, discount and VAT. It does not model all listed categories (civil, fertigation, electrical, automation, installation/testing, approved contingency) as complete cost sections. Tax behavior needs explicit policy; do not assume the same tax treatment for every report. |
| FR-10 Report Generation | **Partial** | Browser print and CSV export are available. Government and commercial templates, bilingual report generation, generated-document records, report number/revision, A4 PDF generation and XLSX workbook are missing. |
| FR-11 Engineer Review and Approval | **Missing** | Existing order status includes Draft/Quoted/Approved, but this is not the specified review workflow. No required checklist, revision-required/rejected state, approval identity/reference/version lock or approval-gated final issuance was found. |
| FR-12 PDF and Excel Export | **Partial** | Print-to-PDF and Excel-ready CSV exist. Dedicated downloadable PDF/XLSX, bilingual fonts, page numbering, template-specific header/footer and preview are absent. |
| Two-account access policy | **Partial** | Owner/Engineer authentication and sessions exist. Role-specific authorization for each sensitive operation, account/device admin UI and full access-control test coverage remain in Phase 1. |
| Calculation snapshots / revisions | **Missing** | BOQ and summary JSON are saved on an order, but a separately versioned snapshot containing formula/profile version and resolved rate-source records is absent. Rate/profile changes must not rewrite prior approved reports. |
| Audit history | **Partial** | Authentication/security audit events exist. Project/BOQ/rate/review/report change history with actor, time, before/after and reason is not yet implemented. |

## 4. Important current-data risk

At the time of the first SRS review, schema/seed defaults contained another company's identity. The current branch corrects new-install defaults to Aagami Agriculture Suppliers. Existing databases are not overwritten by this change and need owner review. Seed material rates remain example values without government or supplier provenance.

Before any customer-facing estimator/report setup:

- Keep seed material rates explicitly isolated as unverified demo fixtures; do not present them as Aagami market or government rates.
- Do not run `db:seed` or `db:setup` against a production database until the seed and settings are reviewed.
- Load Aagami company details and rates only from owner-approved source records.
- Display missing/unverified rate provenance rather than silently implying that an example rate is official.

## 5. File-by-file implementation plan

This plan preserves the existing quote engine and adds the SRS workflow alongside it. Exact schema fields should be settled in a migration design before implementation.

### Phase A — Foundation, data provenance and permissions

| File / area | Planned work |
|---|---|
| `prisma/seed.ts` | Remove fictional company defaults from production-capable setup. Separate demo fixtures from deploy setup, label their source/status, and avoid seeding an item as verified without evidence. |
| `prisma/schema.prisma` | Add project/site, design-profile/version, rate schedule/item, supplier quote/rate, calculation snapshot, review, report/revision and domain audit entities. Keep current order/catalog records compatible during transition. |
| `prisma/migrations/*` (or documented SQLite-safe migration path) | Add non-destructive migrations and backup/restore rehearsal. Do not reset existing databases. |
| `lib/types.ts` | Add typed project, profile/version, rate source, snapshot, report and review DTOs; keep the legacy order types until migration is complete. |
| `lib/validation.ts` | Add schemas for project location, profile overrides, rates, review transitions and report settings; validate ranges and required provenance. |
| `lib/auth.ts` plus new `lib/permissions.ts` | Add consistent Owner/Engineer permission helpers and enforce the SRS permission matrix in every API/server action. |
| `app/api/master-data/**`, `app/api/settings/route.ts` | Apply role-specific checks and later expose versioned rates/profile operations; never expose mutation to anonymous users. |
| `__tests__/auth.test.ts` and new API authorization tests | Verify role matrix, account/device limits, denied access, revocation and protected mutation routes. |

**Gate A:** migration/rollback plan reviewed; seed data is safe; role tests pass. No verified design/rate data is fabricated.

### Phase B — Verified design and rate foundation

| File / area | Planned work |
|---|---|
| New `lib/design-profiles.ts` | Load published profile versions, apply safe overrides, expose defaults with source, verification state and effective version. |
| New `lib/rates.ts` | Resolve Government, Market or Custom rates by item, district, fiscal year/date, supplier and validity; return source metadata with every selected rate. |
| `lib/master-data.ts` | Keep existing catalog reads compatible and add project/profile/rate lookup functions with explicit not-found/unverified states. |
| New `app/api/design-profiles/**` and `app/api/rates/**` | Add Owner/Engineer-controlled profile and rate operations with audit entries and version creation; avoid overwriting historical versions. |
| `app/master-data/page.tsx` and `components/MasterDataManager.tsx` | Add rate source, district/year, supplier, dates, source document and verification state. Restrict publishing/management per approved permissions. |
| New tests for profile and rate resolvers | Verify version pinning, district/year filters, expired supplier quotes, mixed-source BOQ and missing/unverified rate handling. |

**Gate B:** only source-backed profiles/rates can be marked verified. Requires an engineer-reviewed design source, government schedules and supplier quotations.

### Phase C — Project and input workflow

| File / area | Planned work |
|---|---|
| New project/site models in `prisma/schema.prisma` | Store project identity, organization/customer, location hierarchy, optional coordinates, purpose/category/status and creator. |
| New `components/EngineeringProjectWizard.tsx` | Implement Project Details → Select Design → Dimensions & Facilities → Rate & Report Settings. Auto-fill from selected profile; show only relevant facility inputs; visibly mark custom overrides. |
| New `app/projects/**` pages and `app/api/projects/**` routes | Add authenticated project list/create/edit/detail endpoints and pages; keep `/orders/**` compatibility until parity is proven. |
| `app/workspace/page.tsx` and dashboard component | Add project states and entry points while preserving existing quote dashboard links and access guards. |
| `components/GreenhouseBlueprint.tsx` | Reuse as a concept/layout visual only; label it clearly and do not represent it as an approved structural drawing. |

**Gate C:** profile defaults, conditional facilities, validation, draft persistence and custom override visibility pass acceptance tests.

### Phase D — Calculation, BOQ and immutable snapshot

| File / area | Planned work |
|---|---|
| `lib/calculator.ts` | Preserve existing tested geometry/BOQ code. Add explicit formula identifiers/versions, assumptions and estimated/verified status; add only modules supported by reviewed engineering data. |
| `lib/types.ts` | Add BOQ rate-source, material code, remarks and formula metadata; add calculation snapshot input/output types. |
| `lib/master-data.ts` and new `lib/calculation-snapshot.ts` | Resolve all profile/rate inputs once and persist a reproducible snapshot with source/version/actor/time. Pin the snapshot on reports and revisions. |
| `app/api/orders/**` and new project calculation routes | Recalculate server-side from validated input and selected rates; save reasoned overrides and snapshot atomically. Prevent client-provided totals from being authoritative. |
| `components/OrderWizardForm.tsx` | Reuse calculation display where appropriate; avoid changing legacy output until parity tests pass. |
| New `__tests__/calculation-snapshot.test.ts` and rate/BOQ tests | Verify formula metadata, quantity × rate, mixed rate sources, override reasons, snapshot replay and immutability after rate/profile updates. |

**Gate D:** one engineer-verified sample project matches the approved reference BOQ within an agreed tolerance. Estimated quantities remain labelled and require review.

### Phase E — Reports, revisions and approval

| File / area | Planned work |
|---|---|
| New `components/reports/**` | Build Government Engineering Report and Commercial Proposal templates from the supplied SRS outline, with Nepali/English variants and A4 layout. |
| `components/OrderDetailView.tsx` or new project detail/review components | Add review checklist, comments/revision request, approved/rejected states, report preview and version history. |
| `lib/csv-export.ts` plus new XLSX/PDF modules | Preserve CSV; add real XLSX sheets and downloadable PDF with Unicode-safe Nepali fonts, page number, metadata, BOQ, cost abstract and annexures. |
| New review/report API routes | Enforce valid state transitions server-side. Only approved snapshots may be issued as Final; revisions create new documents without changing prior versions. |
| `prisma/schema.prisma` and domain audit service | Store reviewer/approver identity, time, decision, reference, document version, change reason and report checksum or equivalent integrity metadata. |
| New report/approval integration tests | Verify unauthenticated denial, role rules, approval gate, revision preservation, report language, VAT/totals and output contents. |

**Gate E:** Government and Commercial sample reports are reviewed for content, Nepali rendering, page layout and approval state before release.

### Phase F — Verification and release

- Run calculation, API, role, migration/rollback, report/PDF/XLSX and project workflow checks.
- Compare at least one real Nepal project against an engineer-reviewed calculation/BOQ.
- Confirm company identity, rates, tax rules and report terms with authorized source records.
- Review production database backup/restore and environment variables.
- Deploy only after all gates pass and deployment is explicitly authorized.

## 6. Required reference inputs

Implementation can begin with schemas and non-verified UI, but verified profiles, rates and engineering rules require:

1. Engineer-checked drawings and BOQ for at least one naturally ventilated greenhouse.
2. Government rate documents with district, fiscal year, effective dates and source files.
3. Supplier quotations with specification, date/validity, VAT and transport inclusion.
4. Approved Aagami company details, logo and report identity.
5. Engineer decision on profile defaults, allowable overrides, formula references, review roles and approval reference format.
6. Accountant/Owner-approved tax and commercial quotation rules.

The SRS example “12m × 20m” is illustrative and must not become a verified default profile without technical validation.

## 7. Release decision

**Current estimator:** retain as a legacy greenhouse quotation/BOQ foundation.  
**Current engineering status:** calculations are unit-tested, but not externally validated as a safe structural design.  
**Release 1 status against SRS:** **not ready** for government submission or approval-gated final report issuance.  
**Next implementation order:** safe Aagami seed/settings → role-by-role access controls → verified design/rate data model → project wizard → versioned calculation snapshot → report/review workflow.

No application code or database was changed as part of this audit.
