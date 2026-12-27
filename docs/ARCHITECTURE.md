# Approved Architecture — AAGAMI AGRICULTURE OS

**Version:** 1.0  
**Status:** Approved  
**Approval date:** 2026-12-27  
**Integration branch:** `aagami/phase-1-foundation`

## 1. Approved architecture decisions

The following decisions are approved and are the source of truth for the initial system architecture:

| Decision | Approved choice |
|---|---|
| Application architecture | Modular Monolith |
| Production database direction | PostgreSQL |
| Company structure | Single company initially; design remains extensible |
| Engineer approval | Required for custom designs and safety-relevant changes |
| Internal accounts | Exactly one Owner account (with Super Admin privileges) and one Engineer account |

The decision rationale, consequences and alternatives are recorded in [ARCHITECTURE_DECISIONS.md](ARCHITECTURE_DECISIONS.md).

## 2. Product and delivery principles

AAGAMI AGRICULTURE OS will evolve the existing Next.js greenhouse estimation application incrementally. Do not perform a big-bang rewrite. Preserve working behavior while introducing secure, testable business modules.

The first delivery focus is **Greenhouse Engineering & Estimation**, beginning with the Naturally Ventilated Greenhouse. The wider platform will progressively support the agriculture infrastructure business, including projects, procurement, inventory, finance, irrigation, automation, IoT and after-sales service.

Core principles:
- Modular boundaries inside one deployable application.
- Server-side authorization and validation.
- Engineering traceability and human approval.
- Versioned formulas and immutable issued quotation snapshots.
- Bilingual-ready user experience (Nepali and English).
- Explicit database migrations, backups and tested recovery.
- No unverified company, supplier, tax or engineering assumptions in production defaults.

## 3. System architecture

### 3.1 Application style: Modular Monolith

Use one Next.js application and one primary deployment initially. Organize code by business capability with explicit interfaces between modules.

A module owns its:
- Domain concepts and business rules.
- Application use cases.
- Input/output validation.
- Persistence access through controlled repositories/services.
- Tests and documentation.

Modules must not reach into another module's internal implementation. Cross-module work should use documented application services or stable domain contracts. Do not introduce microservices, distributed transactions, or message-broker infrastructure without a documented scale or isolation need and an approved architecture decision.

### 3.2 Technology direction

| Area | Direction |
|---|---|
| Web application | Next.js App Router, React, TypeScript |
| UI | Existing Tailwind-based component system |
| Validation | Shared schema validation; validate again on the server |
| ORM/data access | Prisma, with reviewed migrations |
| Production database | PostgreSQL |
| Existing local database | SQLite may remain for current local development during the transition |
| Authentication | Secure server-managed authentication and sessions; implementation selected after auth audit |
| File storage | Storage abstraction; use durable object storage for production drawings, photos and documents |
| Documents | Server-generated PDF/print documents with reproducible templates |
| Testing | Unit, integration and end-to-end tests appropriate to each workflow |
| Source control | GitHub feature branches and reviewed pull requests |
| Deployment | Existing deployment target retained until separately reviewed and approved |

PostgreSQL is the approved production database direction. This approval does **not** authorize an immediate datasource switch, destructive schema operation, or production migration. First audit the current Prisma schema and data, prepare a migration plan, test against a copy, reconcile records, test restore, and document rollback.

## 4. Application layers

### Presentation
- Public landing website: Home, About, Services, Products, Project Gallery, Quotation/Inquiry and Contact.
- Authenticated internal workspace for Owner and Engineer only.
- Customer-facing portal in a later phase; no customer self-registration in the initial two-account release.
- Responsive Nepali/English UI.
- UI-level permission checks for usability only.

### Application and API
- Server actions and authenticated route handlers.
- Use-case orchestration.
- Server-side authentication, authorization, validation, ownership checks, rate limiting and audit events.
- No engineering formula or pricing implementation embedded in route handlers.

### Domain
- Identity and access.
- Company configuration.
- Customers and sites.
- Greenhouse projects and design.
- Materials and member profiles.
- Engineering calculations and review.
- BOQ and commercial pricing.
- Quotations and documents.
- Project delivery.
- Procurement and inventory.
- Finance.
- Irrigation, automation and IoT.
- Service and warranty.

### Infrastructure
- Prisma and PostgreSQL persistence.
- File/object storage.
- Email and notification adapters when selected.
- Logging, monitoring, backup and deployment configuration.
- External AI provider adapters with authentication, rate and spend controls.

## 5. Initial accounts and authorization

Exactly two internal accounts are approved for the initial release:

### Owner (Super Admin privileges)
- The single Owner account also holds all Super Admin privileges; do not create a separate Super Admin account.
- Manage the company, users, device enrollment, access policies, system configuration and integrations.
- Access business operations, customers, projects, quotations, commercial/financial views and audit oversight.
- Approve business and commercial decisions.

### Engineer
- The single Engineer account creates and maintains greenhouse designs.
- Reviews engineering inputs, assumptions, calculations, BOQ and technical specifications.
- Approves or rejects custom designs and safety-relevant revisions within assigned authority.
- Records review notes, design basis, limitations and revision history.

Authorization rules:
- No public/self-service account registration; the Owner provisions the Engineer account.
- Enforce permissions on the server for every protected action and record.
- Do not treat hidden buttons or frontend route guards as security.
- Apply least privilege and audit account changes, device changes, approvals, design revisions, pricing changes and issued documents.
- The Owner's commercial/business approval does not replace engineering approval.
- A custom design cannot be issued as technically approved until the Engineer has approved it.
- Changes affecting structural safety invalidate the relevant prior approval and require re-review.
- Enforce a maximum of two enrolled/authorized devices for the installation, with server-side checks and Owner-controlled revocation/replacement.

## 6. Greenhouse engineering scope

Start with **Naturally Ventilated Greenhouse**. Keep the domain model extensible for:
- Fan & Pad.
- Tunnel.
- Multi-Span.
- Net House.
- Custom Design.

Supported roof geometry should be extensible: Gable, Arch, Gothic, Sawtooth, Ridge & Furrow/Multi-Span and Custom. Each geometry implementation must declare and validate its own inputs.

### Structural member catalog

Support an extensible specification for:
- Material: GI, MS and future approved materials.
- Profile shape: circular, square, rectangular and other approved sections.
- Dimensions, thickness, grade and applicable standard.
- Coating/galvanization and manufacturer/source.
- Unit mass, commercial unit and stock length.
- Connection/detail references.

Shape, dimensions or unit mass alone must never be treated as proof of member capacity.

### Configurable project components

A project may independently include or exclude:
- Primary and secondary structural frame.
- Foundation and anchorage.
- Roof and covering.
- Sidewalls, insect net and shade net.
- Ventilation and doors.
- Accessories.
- Irrigation and fertigation.
- Automation and controls.

Disabled components must not contribute hidden quantities or costs. Validate component dependencies explicitly.

### Site and design basis

Capture relevant project-specific information, including location, elevation, terrain/exposure, wind basis, soil and drainage information, crop/use, service-life assumptions, geometry, member specifications, covering and ventilation details.

Do not encode a universal column spacing, member size or structural rule. Engineering assumptions must be visible, versioned and appropriate to the site and design method.

## 7. Separate engineering and commercial calculation domains

Keep these calculation responsibilities independent:

1. **Geometry:** dimensions, areas, lengths, slopes, volumes and roof surface geometry.
2. **Material take-off / BOQ:** member schedules, cutting and roll layouts, connectors, fasteners, foundation quantities, covering and wastage.
3. **Structural engineering:** loads, combinations, member capacity, stability, connections, anchorage, foundations/soil and serviceability checks.
4. **Commercial costing:** material rates, landed/import cost, labour, transport, installation, configuration, commissioning, overhead, margin and tax.
5. **Approval workflow:** engineer review of design basis, assumptions, calculation results and revisions.

A geometry result or BOQ is not evidence of structural safety. The application must clearly distinguish not-required, pending, approved, rejected and invalidated review states according to policy. Never automatically approve a custom design.

## 8. Formula, rate and quotation versioning

For every issued estimate/quotation, preserve:
- Original project inputs and site/design basis.
- Design/template and revision.
- Formula identifiers and versions.
- Material specification snapshot.
- Supplier/project rate snapshot, currency and effective date.
- BOQ lines, quantities, units and wastage.
- Cost breakdown, rounding, tax configuration and final totals.
- Engineer review and business approval records where applicable.
- Actor, timestamp, document revision and status.

Historical issued quotations must remain reproducible after formula, catalog or price changes. Never silently recalculate an issued quotation using current rates.

## 9. Data strategy and PostgreSQL migration

PostgreSQL is the approved production target. SQLite may be retained temporarily for local development while the existing application is audited and migration work is prepared.

Before switching or migrating:
1. Audit Prisma schema, current SQLite data, seed scripts and application queries.
2. Back up the source database and verify that the backup is readable.
3. Create and test a PostgreSQL migration on a non-production copy.
4. Reconcile record counts, relationships, key totals, dates, decimals and constraints.
5. Run application tests against PostgreSQL.
6. Test restore and document rollback/recovery.
7. Obtain approval before production cutover.

Use reviewed, explicit Prisma migrations. Do not use destructive schema push or seed operations against production.

## 10. Security, privacy and audit

- Authenticate every private request.
- Authorize every protected action on the server by role and record/company scope.
- Validate all untrusted input on the server.
- Use secure password hashing, session handling and secret management.
- Apply rate limits and spend controls to AI/image endpoints.
- Keep secrets outside source control.
- Do not log passwords, tokens or full payment credentials.
- Record sensitive changes, role changes, design approvals, pricing changes and document issuance in an audit trail.
- Back up production data and periodically test restoration.

## 11. Target code organization

Refactor incrementally toward capability-oriented modules:

```text
app/
  (public)/
  (auth)/
  (workspace)/
  api/
modules/
  identity/
  company/
  customers/
  greenhouse/
  engineering/
  materials/
  pricing/
  quotations/
  projects/
  inventory/
  procurement/
  finance/
  service/
  irrigation/
  automation/
lib/
  auth/
  db/
  validation/
  audit/
  i18n/
docs/
prisma/
tests/
```

This is a target structure, not a request to create empty directories or move all existing code immediately. Each refactor must preserve behavior and tests.

## 12. Delivery sequence

1. **Foundation audit:** inspect current routes, schema, auth, APIs, formulas, tests and deployment assumptions; establish reproducible baseline.
2. **Identity and security:** implement username/password authentication for exactly one Owner (Super Admin privileges) and one Engineer, server-side permissions, no public registration, two-device enforcement, company profile and audit events.
3. **Public website:** publish the public landing page and approved company/service/product/project content, with inquiry and quotation entry points. Keep public routes and APIs separate from protected workspace data.
4. **Greenhouse engineering:** deliver Naturally Ventilated Greenhouse templates and custom design inputs with explicit site/design basis.
5. **Calculation integrity:** separate geometry, BOQ, structural review and commercial costing; add formula/rate versioning and snapshots.
6. **Approval and quotation:** implement Engineer review, Business Owner commercial workflow and immutable issued documents.
7. **Operations:** projects, procurement, inventory, finance and service.
8. **Expansion:** irrigation/fertigation, automation, IoT and customer portal.

Every phase requires acceptance criteria, tests, review and migration/release notes. Public website forms must never expose internal order, master-data, settings or AI-generation APIs. Do not claim production readiness based only on a successful build.

## 13. Change control

Changes to application architecture, database strategy, role model, engineering approval rules, calculation contracts or quotation snapshot behavior require a documented decision with options, risks, reviewer and migration impact. Update this document and the decision log when an approved decision changes.
