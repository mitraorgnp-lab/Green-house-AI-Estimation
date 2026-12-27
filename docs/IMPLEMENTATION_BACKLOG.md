# Implementation Backlog — AAGAMI AGRICULTURE OS

This is the shared work queue. Implement in dependency order. Create one GitHub issue per item and assign an owner/reviewer before coding. Status is intentionally **Planned** until verified in code and tests.

## Priority legend

- **P0:** Production blocker / foundational dependency
- **P1:** First greenhouse product milestone
- **P2:** Business operations expansion
- **P3:** Later capability

## Phase 0 — Audit and baseline (P0)

### AOS-001 — Complete repository and API inventory
- Scope: List every route, API handler, Prisma model, seed, calculation module, test, environment variable, and deployment workflow.
- Acceptance: Inventory is checked against the current branch; unknown/unverified items are explicitly marked.
- Depends on: none.

### AOS-002 — Reproducible quality baseline
- Scope: Run install, tests, TypeScript check, lint if supported, and production build; record exact results.
- Acceptance: A documented baseline distinguishes existing failures from regressions.
- Depends on: AOS-001.

### AOS-003 — Security review and threat model
- Scope: Review authentication, authorization, customer/order access, visual generation cost exposure, input validation, rate limits, secrets, and logs.
- Acceptance: Risks are prioritized; no public order or customer API is considered production-ready without server-side access checks.
- Depends on: AOS-001.

## Phase 1 — Product foundation and security (P0)

### AOS-010 — Authentication and session management
- Scope: Secure username + password sign-in, sign-out, password/session handling, protected server routes. Each account has a unique email for verified recovery; email is not a login ID.
- Account provisioning: exactly two accounts total—one Owner account with Super Admin privileges and one Engineer account. No separate Super Admin account; no public self-registration.
- Acceptance: Database-enforced, concurrency-safe maximum of two user records; only one Owner and one Engineer; Owner provisions Engineer; anonymous access is denied; duplicate usernames/emails are rejected; verified email recovery, single-use reset tokens, session expiry and invalid credentials are tested.
- Depends on: AOS-003.

### AOS-011 — Two-account authorization and device policy
- Account types (exactly two): Owner (includes Super Admin privileges) and Engineer. No separate Super Admin account and no other user accounts.
- Hard maximum: two user accounts total, enforced in the database/service transaction layer; exactly one Owner and one Engineer.
- Device policy: maximum two enrolled devices total, one assigned to each account by default. Owner approves enrollment and can revoke/replace a device; a third device is denied until a registered device is revoked.
- Device authorization uses revocable server-issued device credentials, not IP address or user-agent alone.
- Acceptance: Server-side permission checks protect every API/action; account and device limits are concurrency-safe and tested; Owner controls user/device administration; Engineer cannot elevate privileges. Commercial approval never substitutes for required Engineer approval.
- Depends on: AOS-010.

### AOS-012 — Customer and site records
- Scope: Separate customer identity/contact from project site and greenhouse order.
- Acceptance: A customer can have multiple sites/projects; access is scoped by role and ownership; validated contact/location fields.
- Depends on: AOS-011.

### AOS-013 — AAGAMI company profile and settings
- Scope: Configurable operating/brand name, verified legal name, operator/contact, address, email, website, logo, PAN/VAT, bank/payment instructions, organization experience metrics, quotation defaults, language and tax settings.
- Initial organization profile supplied by owner: operating name AAGAMI AGRICULTURE (आगामी एग्रिकल्चर); operator Nirmal Shrestha (निर्मल श्रेष्ठ); phone 9851147521; connected with more than 800 farmers across Nepal; worked on more than 500 projects.
- The farmer/project figures are organization-provided profile claims, not live database counts or independently audited statistics.
- Acceptance: No unverified company identifiers or contact/bank details are hardcoded; profile settings can be updated only by authorized roles; public profile metrics are kept distinct from actual registered farmer/project records.
- Depends on: AOS-011.
- Note: Confirm exact legal entity name, registration details, address, PAN/VAT, email, website and bank details before entering them as verified production values.

### AOS-014 — Audit log and revision history
- Scope: Record actor, action, entity, timestamp, before/after reference, and reason for important changes.
- Acceptance: Quote, project, approval, rate, and permission changes are traceable; audit records cannot be edited by ordinary users.
- Depends on: AOS-011.

### AOS-015 — Production database decision and migration plan
- Scope: Evaluate PostgreSQL, backup/restore, migration path from current SQLite, environment separation.
- Acceptance: A tested migration plan and restore test exist before any production database switch; no live data is discarded.
- Depends on: AOS-001, AOS-002.

## Phase 2 — Greenhouse engineering workspace (P1)

### AOS-020 — Greenhouse configuration model
- Types: Naturally Ventilated, Fan & Pad, Tunnel, Multi-Span, Net House, Custom.
- Acceptance: Type-specific options are represented through validated configuration, not scattered hardcoded conditionals.
- Depends on: AOS-012.

### AOS-021 — Roof geometry library
- Types: Gable, Arch, Gothic, Sawtooth, Ridge & Furrow/Multi-span, Custom.
- Acceptance: Each roof type has explicit geometry inputs, units, validation, drawing representation, and tests.
- Depends on: AOS-020.

### AOS-022 — Structural member and material profile library
- Scope: GI/MS and extensible circular, square, rectangular, and custom sections; dimensions, thickness, grade, coating, standard, unit mass, connection and source metadata.
- Acceptance: Project members reference catalog specifications or documented custom specs; no unsupported structural capacity is implied.
- Depends on: AOS-020.

### AOS-023 — Site and design-basis record
- Scope: Location, elevation, terrain/exposure, design wind basis/source, soil, drainage, crop, intended service life, and design notes.
- Acceptance: Required design inputs are explicit; missing critical data is flagged before engineering review.
- Depends on: AOS-012, AOS-020.

### AOS-024 — Component selection and configuration
- Scope: Independently enable/disable frame, foundation, roof covering, sidewall, ventilation, doors, accessories, irrigation, and automation.
- Acceptance: Optional components do not create hidden quantities or costs when disabled; dependencies are validated.
- Depends on: AOS-020.

### AOS-025 — Engineering review and approval workflow
- Scope: Standard-template limits, custom design review, safety-relevant change invalidation, reviewer identity, timestamps, comments and revision.
- Acceptance: Custom designs and flagged structural changes cannot be represented as approved until an authorized engineer records approval.
- Depends on: AOS-011, AOS-023.

## Phase 3 — BOQ, formula and costing engine (P1)

### AOS-030 — Versioned formula registry
- Scope: Named formula, version, units, input schema, source/reference, effective date, author/reviewer and test fixtures.
- Acceptance: Each calculation identifies exact formula versions; retired versions remain readable for historical estimates.
- Depends on: AOS-020.

### AOS-031 — Traceable material take-off
- Scope: Member schedules, cutting/roll layouts, connection schedules, fasteners, foundations, coverings, wastage and units.
- Acceptance: Every BOQ line traces to input/component/formula and has unit tests; no generic factor is presented as structural design.
- Depends on: AOS-021, AOS-022, AOS-024, AOS-030.

### AOS-032 — Price list and landed-cost model
- Scope: Supplier, currency, purchase rate, import/customs/clearing, freight, exchange-rate date, local transport, validity and approval.
- Acceptance: Central and project-specific rates are supported with source/date; historical estimates retain the rate snapshot.
- Depends on: AOS-013.

### AOS-033 — Project costing
- Scope: Material, labour, transport, installation, configuration, commissioning, overhead, margin, discount and configurable tax.
- Acceptance: Each cost category is independently visible and testable; rounding and tax behavior are documented.
- Depends on: AOS-031, AOS-032.

### AOS-034 — Immutable estimate snapshot
- Scope: Persist project inputs, formula versions, catalog specifications, rates, BOQ, cost breakdown, user and timestamp.
- Acceptance: Reopening an issued estimate reproduces the original numbers even after catalog/formula updates.
- Depends on: AOS-030, AOS-032, AOS-033.

## Phase 4 — Quotation and project delivery (P1)

### AOS-040 — Quotation lifecycle and approvals
- Scope: Draft, internal review, approved, sent, accepted/rejected, expired, revised, cancelled.
- Acceptance: State transitions are permission-checked and audited; issued revisions are preserved.
- Depends on: AOS-014, AOS-025, AOS-034.

### AOS-041 — Nepali/English quotation and BOQ documents
- Scope: A4 print/PDF, company identity, scope, exclusions, validity, payment terms, tax, bank details, signatures and revision.
- Acceptance: Authorized company details only; Nepali and English rendering tested; totals match immutable estimate snapshot.
- Depends on: AOS-013, AOS-040.

### AOS-042 — Project execution and handover
- Scope: Work breakdown, schedule, material issue, site progress, installation checklist, commissioning, photos, handover and warranty.
- Acceptance: Approved quotation can create a project; completion and handover evidence is traceable.
- Depends on: AOS-040.

## Phase 5 — Business operations (P2)

### AOS-050 — Supplier and procurement
- Scope: Supplier records, purchase requests/orders, goods receipt, supplier bills and purchase history.
- Acceptance: Purchase records update stock only through authorized receipt workflow.
- Depends on: AOS-011, AOS-032.

### AOS-051 — Inventory and warehouse
- Scope: Multiple stores, stock movements, reservations, project issue/return, reorder levels, serial/batch and stock adjustments.
- Acceptance: Every stock movement has actor, source, destination, quantity, unit and reference.
- Depends on: AOS-050.

### AOS-052 — Invoice, payment and receivables
- Scope: Advance, milestone payment, invoice, receipt, outstanding balance, refund and payment reconciliation.
- Acceptance: Financial events are immutable/audited and linked to customer/project/quotation.
- Depends on: AOS-040.

### AOS-053 — Expenses and project profitability
- Scope: Project expenses, staff/labour costs, transport, overhead allocation, margin and profitability reports.
- Acceptance: Reports reconcile to recorded transactions; permissions protect financial data.
- Depends on: AOS-052.

### AOS-054 — Technician and after-sales service
- Scope: Service ticket, assignment, visit, diagnosis, parts used, work report, warranty and service history.
- Acceptance: Customer/project asset has searchable service history and role-controlled updates.
- Depends on: AOS-042, AOS-051.

## Phase 6 — Irrigation, automation and IoT (P2/P3)

### AOS-060 — Irrigation and fertigation design
- Scope: Water source, pump, filtration, main/sub-main, laterals, emitters, valves, fertigation and hydraulic design inputs.
- Acceptance: Hydraulic calculations, assumptions and equipment selection are separately reviewed; BOQ is traceable.
- Depends on: AOS-020, AOS-031.

### AOS-061 — Automation configuration and commissioning
- Scope: Sensor/controller catalog, I/O mapping, control logic, wiring schedule, installation and commissioning records.
- Acceptance: Device and control configuration has version, test evidence and authorized commissioning sign-off.
- Depends on: AOS-042.

### AOS-062 — IoT telemetry and customer portal
- Scope: Device registry, secure ingestion, time-series readings, alert rules, access control and customer dashboard.
- Acceptance: Device identity and authorization are enforced; telemetry retention and alert behavior are tested.
- Depends on: AOS-061, AOS-011.

## Phase 7 — Public website and e-commerce (P1/P2)

### AOS-080 — Public product catalog and storefront
- Scope: Public mobile-first Nepali/English catalog, categories, search/filter, product details, product images, approved NPR selling prices and availability.
- Data source: Dedicated StoreProduct catalog; do not expose engineering master-data APIs or internal purchase rates/margins.
- Acceptance: Only explicitly published products and allowlisted customer-facing fields are public; internal cost/formula/staff data is never exposed.
- Depends on: AOS-011, AOS-013, AOS-032.

### AOS-081 — Guest cart and checkout
- Scope: Cart, guest checkout, customer contact/delivery details, server-side price/tax calculation and immutable order item snapshots.
- Acceptance: Customer can order without staff account; browser-supplied totals are never trusted; duplicate submission and concurrent stock changes are handled safely.
- Depends on: AOS-080.

### AOS-082 — Commerce inventory and order fulfillment
- Scope: Owner-managed public price, stock/availability, order confirmation, processing, dispatch, delivery and cancellation workflow.
- Acceptance: Only authorized Owner can manage public catalog/pricing/stock/orders; stock movement is auditable; existing greenhouse quotations remain separate.
- Depends on: AOS-011, AOS-081.

### AOS-083 — Customer order tracking and notifications
- Scope: Privacy-safe order status lookup and customer notifications.
- Acceptance: Unguessable/verified lookup prevents access to another customer's order; contact details are protected and rate-limited.
- Depends on: AOS-082.

### AOS-084 — Online payment integration
- Scope: Integrate a verified merchant payment provider after AAGAMI confirms provider and merchant onboarding.
- Acceptance: Signed callbacks, idempotency, reconciliation and refund handling are tested; no card credentials are stored.
- Depends on: AOS-082.

## Phase 8 — Public website and integrations (P2/P3)

### AOS-070 — AAGAMI public website and lead capture
- Scope: Company profile, services, project gallery, product/service pages, contact and quote request.
- Acceptance: Public forms are validated, spam-protected and create leads without exposing internal records.
- Depends on: AOS-013.

### AOS-071 — Customer portal
- Scope: Customer's own quotations, project progress, documents, payments and service requests.
- Acceptance: A customer can only access records explicitly linked to their account.
- Depends on: AOS-011, AOS-040, AOS-042, AOS-052.

## E-commerce product plan

See [Public E-commerce Module Plan](ECOMMERCE_MODULE_PLAN.md) for the storefront journey, separate retail catalog, safe guest checkout, immutable order snapshots, payment constraints and unresolved business decisions.

E-commerce is a separate customer-facing module. Public customers do not become internal staff users and do not consume the two internal account/device slots.

## First delivery milestone

Do not start every phase in parallel. First complete AOS-001 to AOS-003, then AOS-010 and AOS-011. In parallel, independent documentation and test planning may proceed. The first usable product milestone is a secured, auditable Naturally Ventilated Greenhouse design-to-approved-quotation workflow.

## Status update convention

Use one of: `Planned`, `Ready`, `In Progress`, `In Review`, `Blocked`, `Done`. Change status only with a linked issue/PR and evidence. A document entry alone does not mean the feature is implemented.
