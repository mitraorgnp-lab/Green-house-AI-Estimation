# AAGAMI Engineering System — Software Requirements Specification

**Version:** 1.0  
**Status:** Approved product requirements  
**Module:** Greenhouse Engineering, BOQ & Cost Estimation  
**Currency:** NPR  
**Languages:** Nepali and English

## 1. Product objective

Extend the existing Greenhouse AI Estimation application into AAGAMI's engineering estimation workspace without replacing working calculator, BOQ, drawing, quotation or export functionality. The system collects concise project inputs, applies a versioned design profile, calculates traceable quantities, prices each BOQ item from a selected rate source, and produces reviewable reports.

A generated calculation is a technical working document, not proof of structural safety. A Final Report must not be issued until an authorized Engineer has reviewed and approved the exact project revision.

## 2. Confirmed product decisions

1. **Rate sources:** district- and fiscal-year-specific government schedules and supplier/market rates are both supported. A project may mix sources item-by-item. Custom rates require a reason and actor.
2. **Input experience:** selecting a published Standard Design pre-fills most configuration fields. Engineers may override permitted fields; overrides are recorded and trigger review where safety-relevant.
3. **Approval:** only Engineer Review and approval can move a report to Final Issued. Owner business approval cannot replace technical approval.
4. **Language:** Nepali and English report output use the same saved inputs, formulas, quantities and prices.
5. **Preservation:** existing application features and historical records must not be discarded during migration.

## 3. User roles and access

Exactly two accounts are permitted:
- **Owner:** Super Admin privileges, company settings, user provisioning, master data and commercial administration.
- **Engineer:** project configuration, calculations, technical review and engineering approval.

Public registration is disabled. The system must enforce account and permission limits on the server, not only in the UI. The agreed device policy is at most two enrolled devices total, with device enrollment/revocation controlled by Owner. No third role or separate Super Admin account is permitted.

## 4. Core workflow

1. Create project and customer/site details.
2. Select greenhouse category and a published Standard Design, or start a Custom Design.
3. Auto-fill profile values; collect only missing/site-specific inputs and optional facilities.
4. Select district, fiscal year, rate source defaults and supplier context.
5. Calculate geometry and material take-off; show assumptions, warnings and traceability.
6. Generate draft BOQ and cost estimate.
7. Prepare Government or Commercial report in Nepali or English.
8. Submit the exact revision for Engineer Review.
9. Engineer approves or returns for revision with comments.
10. Issue and lock the approved Final Report; later changes create a new revision.

## 5. Functional requirements

### FR-01 Project and site records
Store project number, project name, client/beneficiary, contact, province, district, municipality, ward, coordinates (optional), site elevation/terrain/exposure, land area, intended crop/use, purpose, status and author.

### FR-02 Standard Design Library
Support versioned profiles for:
- Naturally Ventilated Polyhouse (Release 1)
- Net House
- Plastic Tunnel
- Fan & Pad Greenhouse
- Custom Design

A profile stores type, version, units, dimensions and configurable parameters, materials, covering, ventilation, optional systems, calculation-rule references, source documents, author/reviewer and publication state. Only reviewed profiles may be selectable as published standards. No default profile may imply universal structural adequacy.

### FR-03 Input and override
Prefill dimensions and configuration from the selected profile. Display required site-specific inputs and optional facilities conditionally. Every override stores original value, new value, actor, timestamp and reason. Safety-relevant changes invalidate previous approval.

### FR-04 Engineering calculation
Use named, versioned calculation rules with input schema, units, formula description, source/reference, effective date, reviewer and test fixtures. Every computed BOQ quantity must identify its source input, component and formula version. Missing critical design data produces a warning/block; it must not be silently guessed.

### FR-05 Rate catalog
Government rates require material/item code, specification, unit, NPR rate, district, fiscal year, source document, effective date and verification status. Market rates require supplier, supplier location, specification, unit, currency/NPR conversion basis where relevant, VAT inclusion, transport inclusion, quote date, validity and source attachment. Historical rate records are immutable; corrections create new records.

### FR-06 Rate selection
Support Government, Market, Mixed and Engineer-entered Custom rates. Each BOQ line records its actual rate source, selected rate record, district/fiscal year or supplier/quote date, unit rate and snapshot. Missing matching rates must be reported explicitly; do not silently substitute another district/year or a zero rate.

### FR-07 BOQ
Each line contains item code, description, specification, unit, quantity, formula/quantity source, rate, rate source, amount, override reason and remarks. Amount = rounded quantity × rounded rate. User quantity/rate overrides are auditable.

### FR-08 Cost estimate
Support structural works, civil/foundation, covering, ventilation, irrigation/fertigation, electrical, automation, labour, transport, installation, testing/commissioning, other charges, discount, tax and approved contingency. Taxability and VAT treatment are configurable per charge/item and must not be assumed identical for every project. Show subtotals, tax basis, tax amount, grand total and cost per m².

### FR-09 Reports
Generate:
- Government engineering report, detailed BOQ, rate analysis, abstract of cost, technical specifications, drawings and annexures.
- Commercial engineering proposal, BOQ, quotation, scope, exclusions, timeline, warranty, payment terms and acceptance.
Both report families support Nepali and English. A language change must not change calculations. Output is A4 PDF with Unicode Nepali fonts, page numbering, document number, revision, company profile and prepared/checked/approved fields. BOQ and estimate export to XLSX/CSV.

### FR-10 Review and issue
States: Draft → Calculated → Under Review → Revision Required / Approved → Final Issued. Approval records reviewer identity, timestamp, revision hash/reference, review checklist and comments. Only an approved revision can be issued. Any material change after approval creates a new revision and invalidates the old approval for the changed document.

### FR-11 Audit and snapshots
Persist exact project inputs, profile version, formula versions, catalog item specs, rate records, BOQ, charges, tax settings, report language/template version and approval. Historical reports must remain reproducible after catalog/rate/profile changes.

### FR-12 Security and operations
Protect all customer, project, master-data, report and AI-visual endpoints with server-side authentication/authorization, validation, rate limiting where appropriate, secure secrets and audit logging. Production database direction is PostgreSQL; migration from current SQLite requires backup, migration, reconciliation and restore test before cutover.

## 6. Non-functional requirements

- Strict TypeScript and schema validation at API boundaries.
- Deterministic calculations with explicit units and rounding.
- Unit tests for formulas, rate resolution, tax and approval transitions.
- Nepali Unicode PDF rendering with embedded/available Unicode font.
- Accessible responsive UI; concise three/four-step project wizard.
- No hard-coded live supplier/government rates or unverified organization details.
- Preserve old estimate snapshots and document revisions.
- Avoid presenting an unreviewed estimate as a structural certification.

## 7. Release 1 scope

- Naturally Ventilated Polyhouse profile framework.
- Standard/custom input flow.
- District/FY government and supplier market rate catalog.
- Mixed-source BOQ pricing and traceable cost summary.
- Existing geometry/material calculator retained pending engineering validation.
- Government and Commercial report templates in Nepali/English.
- Engineer review and Final Issue workflow.
- PDF/Excel export, revisions and audit history.

Net House, Tunnel, Fan & Pad, advanced structural analysis and IoT integrations follow after Release 1.

## 8. Acceptance criteria

1. Selecting a published profile pre-fills its approved parameters.
2. Changing a dimension recalculates dependent quantities.
3. Government rate lookup requires matching district and fiscal year.
4. Market rate lookup identifies supplier and quote date.
5. Mixed-rate BOQ shows source on every line.
6. A missing rate is a visible blocking issue, not a silent fallback.
7. Nepali and English reports share identical numerical snapshots.
8. Draft/Calculated/Under Review documents cannot be issued as Final.
9. Engineer approval is tied to one exact revision.
10. A later rate/profile change does not alter an issued report.
11. Unauthorized and anonymous requests cannot read or mutate project data.
12. The existing calculator, drawing, quotation and export features remain covered by regression tests.
