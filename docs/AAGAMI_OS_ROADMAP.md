# AAGAMI AGRICULTURE OS — Development Roadmap

## Product direction
Evolve this repository into AAGAMI AGRICULTURE OS while preserving the existing greenhouse estimation workflow. Greenhouse Engineering & Estimation is the first production module. Keep the existing application working during the transition; do not replace the current database or calculation behavior in one unreviewed migration.

## Engineering principles
- Separate geometry, material take-off (BOQ), pricing, quotation snapshots, and structural engineering approval.
- Never present a quantity formula or a preset as proof of structural safety.
- Structural dimensions, spacing, profiles, materials, connections, and foundations must be configurable per project and reviewed against site-specific loads and conditions.
- Version calculation rules and persist the exact inputs, catalog rates, formula version, and outputs used by each issued estimate.
- Keep standard templates and custom engineer-designed projects. Standard templates may be auto-estimated only within approved limits; custom designs and safety-relevant edits require engineer review.
- Support Nepali and English, NPR, Nepal-specific units, and configurable tax/company settings without hardcoding another company's identity.

## Delivery phases

### Phase 0 — Repository audit and safety baseline
- Map routes, API handlers, components, data models, seed data, tests, and deployment configuration.
- Run install, lint/typecheck, tests, and production build in a reproducible environment.
- Identify secrets, demo data, default credentials, and unsafe assumptions.
- Document current behavior and regression tests before refactoring.

### Phase 1 — Product foundation
- Establish AAGAMI branding and configurable company profile.
- Enforce exactly two internal accounts: Owner (with Super Admin privileges) and Engineer; no separate Super Admin account and no public registration.
- Enforce no more than two authorized devices across the installation, with server-side enrollment and revocation.
- Publish the public landing website as part of the initial platform foundation: Home, About, Services, Products, Project Gallery, Quotation/Inquiry and Contact.
- Keep customer portal access as a later phase; public visitors do not receive internal OS accounts.
- Define project/customer/site records and project lifecycle.
- Add audit trail and revision model for estimates and engineering approvals.
- Plan SQLite-to-PostgreSQL migration with backup and migration tests; do not switch production data without a verified migration.

### Phase 2 — Public website and Greenhouse engineering workspace
- Deliver the public AAGAMI landing website in Nepali/English-ready design.
- Include Home, About, Services, Products, Project Gallery, Quotation/Inquiry and Contact.
- Only publish company facts, images, products, prices and project details approved by the Owner.
- Keep public content and inquiry APIs isolated from internal workspace APIs and records.
- Start the authenticated Naturally Ventilated Greenhouse workspace.
- Start with Naturally Ventilated Greenhouse.
- Support standard and custom configurations.
- Geometry choices: Gable, Arch, Gothic, Sawtooth, Ridge & Furrow/Multi-span, Custom.
- Member library: GI/MS and configurable circular, square, rectangular, and custom sections.
- Component toggles: frame, foundation, roof/covering, sidewalls, ventilation, doors, accessories, irrigation, automation.
- Capture site location, terrain, exposure, wind design basis, soil, drainage, elevation, crop, and design life.
- Separate geometry and take-off from structural design checks and engineer sign-off.

### Phase 3 — BOQ and costing
- Produce traceable, unit-aware quantities with formula references and wastage.
- Support central price lists and project-specific rates.
- Cost materials, labour, transport, installation, commissioning, overhead, margin, discounts, and configured taxes separately.
- Freeze rate/formula/input snapshots on issued quotations.

### Phase 4 — Quotation and approvals
- Nepali/English A4 quotation and BOQ PDF.
- Standard-template approval limits, custom-design approval, revision history, approval identity and timestamps.
- Customer review/acceptance and quotation status lifecycle.

### Phase 5 — Operations
- Inventory, purchasing, suppliers, stock movements, project execution, installation checklists, service tickets, expenses, and payments.

### Phase 6 — Irrigation, automation and IoT
- Irrigation/fertigation design and BOQ.
- Automation configuration and commissioning records.
- Device telemetry and customer monitoring portal after core engineering data is stable.

## Immediate next actions
1. Complete file/route/schema/API/test audit.
2. Establish baseline build and test results.
3. Replace unsafe hardcoded engineering assumptions with explicit configurable inputs and approval flags, backed by tests.
4. Design versioned calculation snapshots and engineering review workflow.
5. Implement the first Naturally Ventilated Greenhouse workflow incrementally.
