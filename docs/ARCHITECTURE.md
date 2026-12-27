# Architecture — AAGAMI AGRICULTURE OS

## 1. Architectural goal

Evolve the existing Next.js application incrementally. Avoid a big-bang rewrite. Keep the current greenhouse estimation flow available while separating concerns so additional agriculture infrastructure and business modules can be added without coupling every feature to one calculator or order form.

## 2. Logical layers

### Presentation layer
- Next.js App Router pages and reusable UI components.
- Nepali and English language support.
- Forms use shared validation schemas and display units clearly.
- UI permissions improve usability but never replace server-side authorization.

### Application/API layer
- Authenticated route handlers and server actions.
- Enforce role, ownership, tenant/company scope, validation, rate limits and audit requirements.
- Orchestrate use cases; do not embed engineering formulas or pricing rules directly in route handlers.

### Domain layer
Organize by business capability:
- Identity and access
- Company settings
- Customers and sites
- Greenhouse projects and design
- Material catalog
- Engineering calculations and review
- BOQ and pricing
- Quotations and documents
- Procurement and inventory
- Project execution and service
- Finance
- Irrigation and automation
- IoT and customer portal

### Infrastructure layer
- Prisma persistence and migrations.
- File/object storage for drawings, photos and generated documents.
- Email/notification providers when selected.
- Logging, monitoring, backup and deployment configuration.

## 3. Engineering calculation boundaries

Keep these responsibilities separate:

1. **Geometry:** dimensions, areas, lengths, slopes, volumes and roof surface geometry.
2. **Material take-off (BOQ):** member schedule, cutting/roll layout, connectors, fasteners, foundation quantities, covering and wastage.
3. **Structural engineering checks:** loads, load combinations, member capacity, stability, connections, anchorage, foundation/soil checks and serviceability.
4. **Commercial costing:** material rates, labour, transport, installation, commissioning, overhead, margin and tax.
5. **Approval:** engineer review of design basis, assumptions, calculations and revisions.

A geometry result or BOQ is not evidence that a structure is safe. The system must show whether structural review is not required, pending, approved, rejected or invalidated, based on an approved policy. Never auto-approve a custom design.

## 4. Greenhouse configuration model

Start with Naturally Ventilated Greenhouse. Keep the configuration extensible for:
- Naturally Ventilated
- Fan & Pad
- Tunnel
- Multi-Span
- Net House
- Custom

Roof geometry should be pluggable/configurable: Gable, Arch, Gothic, Sawtooth, Ridge & Furrow/Multi-span and Custom. Each type must define its own validated inputs and geometry implementation.

Structural members must reference an extensible profile specification:
- Material: GI, MS, and future materials.
- Shape: circular, square, rectangular, angle/channel/other approved sections as needed.
- Dimensions and thickness.
- Grade, coating/galvanization, standard and manufacturer/source.
- Unit mass and commercial unit.
- Connection/detail references.

Do not infer member capacity from shape, size, or unit mass alone.

## 5. Project component boundaries

A project may independently include or exclude:
- Primary and secondary structure
- Foundation and anchorage
- Roof and covering
- Sidewalls and insect/shade net
- Ventilation and doors
- Accessories
- Irrigation and fertigation
- Automation and controls

Disabled components must not contribute hidden quantities or costs. Component dependencies must be validated explicitly.

## 6. Versioned calculation and quotation snapshots

For every issued estimate, retain:
- Original project inputs and site/design basis.
- Selected design/template and revision.
- Formula IDs and versions.
- Material catalog specification snapshot.
- Supplier/project rate snapshot and currency/date.
- BOQ lines, quantities, units and wastage.
- Cost breakdown, rounding, tax configuration and final totals.
- Actor, timestamp, approval state and document revision.

Historical issued quotations must remain reproducible after formulas, catalog items, or prices change. Never recalculate an old issued quotation using today's rates.

## 7. Data and database strategy

The current repository uses SQLite. Evaluate PostgreSQL for production concurrency, backups, access patterns and deployment. Do not change the datasource or run destructive schema operations against production until:
1. Current data is backed up.
2. A migration path is tested on a copy.
3. Record counts and key totals are reconciled.
4. Restore is tested.
5. A rollback/recovery plan is approved.

Use explicit migrations for production. Avoid unreviewed destructive database pushes.

## 8. Security and privacy

- Authenticate every private API request.
- Authorize each action by role and record ownership/company scope.
- Validate all input on the server.
- Protect credentials with secure password hashing and session handling.
- Add rate limits and spend controls to paid AI/image endpoints.
- Keep secrets in environment variables or a managed secret store.
- Do not log passwords, tokens, private customer details, or full payment credentials.
- Apply least-privilege access and audit sensitive changes.

## 9. Suggested future code organization

Refactor toward capability-oriented modules without moving everything at once. A possible target:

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
```

This is a target direction, not an instruction to create empty folders or move existing files immediately. Each refactor must preserve behavior and tests.

## 10. Architecture decision process

For changes affecting database structure, authentication, calculation contracts, pricing snapshots, or engineering safety:
- Open an issue describing the decision.
- Document options and trade-offs.
- Obtain technical/domain review.
- Add or update this document when the decision is accepted.
- Implement with tests and migration/release notes.
