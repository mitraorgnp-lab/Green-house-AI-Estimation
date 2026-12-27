# Architecture Decision Record — AAGAMI AGRICULTURE OS v1.0

**Status:** Accepted  
**Decision date:** 2026-12-27  
**Approved by:** Product owner (approval provided in project conversation)  
**Applies to:** Initial AAGAMI AGRICULTURE OS architecture

## ADR-001 — Modular Monolith

**Decision:** Use a Modular Monolith.

**Context:** The existing product is a Next.js application. The team needs clear business boundaries and the ability to deliver incrementally without the operational overhead of distributed services.

**Rationale:**
- Preserves the existing application and reduces rewrite risk.
- Allows capability-oriented modules and independent testing.
- Keeps deployment, transactions, observability and local development simpler for the initial team.
- Leaves a path to extract a service later if a measured scaling or isolation need appears.

**Consequences:** Modules must have explicit interfaces and must not depend on another module's internal implementation. Microservices are not part of v1.0.

**Alternative not selected:** Microservices from the beginning, due to unnecessary distributed-system complexity at the current stage.

## ADR-002 — PostgreSQL as production database

**Decision:** PostgreSQL is the approved production database direction.

**Context:** The current repository uses SQLite. AAGAMI OS is expected to support concurrent business workflows, engineering records, approvals, quotations and operational data.

**Rationale:** PostgreSQL provides a robust production relational database foundation for concurrent, relational business workflows.

**Consequences:** Prisma schema and application queries must be audited and migration-tested. SQLite may remain temporarily for local development. No production switch is authorized until backup, migration, reconciliation, test and restore steps are completed.

**Alternative not selected:** Keeping SQLite as the long-term production database. Immediate untested migration is also explicitly rejected.

## ADR-003 — Single-company structure initially

**Decision:** Build for one company initially, while keeping the data model extensible for future branches or companies if a later decision requires it.

**Context:** The first delivery is for AAGAMI's own operations; multi-company SaaS would add tenant isolation and administration complexity before it is needed.

**Rationale:** Focuses the initial product on core company workflows and avoids premature multi-tenant complexity.

**Consequences:** Company-scoped records and settings should still be modeled cleanly. Do not build full multi-tenant SaaS behavior in v1.0. Any future expansion requires an explicit security and data-isolation design.

**Alternative not selected:** Multi-company SaaS from the start.

## ADR-004 — Engineer approval for custom and safety-relevant designs

**Decision:** Qualified Engineer approval is required for custom greenhouse designs and safety-relevant changes to approved designs.

**Context:** Geometry and BOQ calculations do not establish structural safety. Greenhouse structures are affected by site conditions, loads, members, connections, anchorage and foundations.

**Rationale:** Keeps engineering judgment and accountability in the workflow and prevents an estimate from being mistaken for a structural certification.

**Consequences:**
- Custom designs remain pending until an authorized Engineer approves them.
- Safety-relevant edits invalidate prior approval and trigger re-review.
- Business/commercial approval by the Business Owner cannot replace Engineer approval.
- Approval records must retain reviewer, timestamp, design revision, basis and notes.
- The system must distinguish pending, approved, rejected and invalidated states.

**Alternative not selected:** Automatic approval based only on geometry or BOQ output.

## ADR-005 — Exactly two internal accounts

**Decision:** The initial release has exactly two internal accounts: one Owner account with Super Admin privileges, and one Engineer account. There is no separate Super Admin account and no public/self-service registration.

| Account | Primary responsibility |
|---|---|
| Owner (Super Admin privileges) | System and company administration, user/device management, business operations, commercial decisions and audit oversight |
| Engineer | Greenhouse design, engineering review, technical calculations and engineering approval |

**Consequences:** The Owner provisions and manages the Engineer account. Enforce the two-account maximum and a maximum of two authorized devices on the server. Use granular permissions within these two accounts. Commercial approval and technical engineering approval remain separate responsibilities; the Owner cannot override the Engineer's technical approval.

## Review triggers

Revisit these decisions only when there is evidence of a material change in scale, deployment, organizational structure, regulatory/engineering requirements or business needs. Any revision must be documented as a new ADR; do not silently overwrite the decision history.
