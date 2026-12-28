# AAGAMI AGRICULTURE OS — Greenhouse Engineering & Estimation

This repository contains the existing greenhouse order, BOQ, estimate, drawing and AI-visual application that is being evolved incrementally into **AAGAMI AGRICULTURE OS**. The first delivery focus is secure Greenhouse Engineering & Estimation for AAGAMI. Existing working features should be preserved while the product is expanded.

> **Development status:** This is an evolving codebase, not a declaration of production readiness. The current application has documented gaps in authentication/authorization, engineering configurability, company defaults, and historical calculation snapshots. See the project documents before contributing or deploying.

## Existing application capabilities

The current codebase includes:
- MS/GI pipe and material catalog, polymer film, mesh, accessories and drip components.
- Greenhouse order input wizard with dimensions, material choices, field options and live preview.
- Existing parametric BOQ calculations for structure, covering, drip and commercial cost items.
- Printable A4 quotation/invoice view and CSV export.
- SVG greenhouse drawings and optional AI visual generation with SVG fallback.
- Nepal-focused currency, tax and land-unit formatting.

These are **existing implementation features**, not a guarantee that every engineering rule or calculation is suitable for every project. In particular, the current calculator contains fixed assumptions (including a column-spacing limit and field-based factors). Treat these as legacy behavior pending review; do not use them as universal structural design criteria or as proof of structural safety.

## Product direction

The target system will grow in phases:
1. Repository audit, security baseline and reproducible tests.
2. Authentication, role permissions, AAGAMI company profile, customer/site records and audit history.
3. Naturally Ventilated Greenhouse engineering workspace with standard/custom design, roof geometry and extensible GI/MS member profiles.
4. Versioned formulas, traceable BOQ, project pricing and immutable estimate snapshots.
5. Engineer approval, bilingual quotation, project execution and handover.
6. Procurement, inventory, finance, technician and after-sales service.
7. Irrigation/fertigation, automation, IoT, customer portal and public website.

## Engineering estimation foundation

The AAGAMI engineering-estimation foundation is documented in [SRS v1.0](docs/AAGAMI_ENGINEERING_SRS_V1.md) and [implementation plan](docs/ENGINEERING_ESTIMATION_IMPLEMENTATION_PLAN.md). The pure pricing layer in `lib/engineering-estimation.ts` resolves verified government rates by district/fiscal year, supplier market rates, mixed per-line sources and documented custom rates. It refuses silent rate fallbacks and includes a current-revision approval guard. This foundation is not yet wired to authenticated application screens or final PDF templates; see the implementation plan for release blockers.

## Secure access and engineering APIs

The feature branch adds a server-verified Owner/Engineer sign-in flow. Public registration is not provided. The one-time bootstrap endpoint creates exactly one Owner and one Engineer from server environment variables; remove the bootstrap secret and account-password variables immediately after initialization. The global device registry has two unique slots. The Owner can inspect and revoke devices at `GET/DELETE /api/auth/devices`.

Set these server environment variables before first use:

- `AAGAMI_AUTH_SECRET`: unique random secret of at least 32 characters.
- `AAGAMI_BOOTSTRAP_TOKEN`: temporary random token of at least 24 characters.
- `AAGAMI_OWNER_USERNAME`, `AAGAMI_OWNER_PASSWORD`: initial Owner credentials.
- `AAGAMI_ENGINEER_USERNAME`, `AAGAMI_ENGINEER_PASSWORD`: initial Engineer credentials.

Use passwords of at least 12 characters. After deploying the schema and setting these variables, call `POST /api/auth/bootstrap` once with the `x-aagami-bootstrap-token` header. Then remove bootstrap credentials from the deployment environment and redeploy. Never put these values in browser code or commit a real `.env` file.

Protected API routes include `/api/engineering/rates`, `/api/engineering/profiles`, `/api/engineering/estimates`, estimate submit/review/issue routes, and the legacy orders, settings, master-data and visual-generation APIs. Owner manages rates and master data; Engineer reviews/publishes profiles, reviews estimates and issues final revisions.

A final report is available at `/engineering/estimates/[snapshot-id]/report` after the Engineer issues it. The report page supports browser Print / Save PDF. The report uses the exact persisted BOQ and cost snapshot; it does not substitute for a formal engineering design certificate.

## Team and project documentation

Read these before starting work:

- [Development roadmap](docs/AAGAMI_OS_ROADMAP.md)
- [Initial repository review](docs/INITIAL_REPOSITORY_REVIEW.md)
- [Authentication and security implementation plan](docs/AUTHENTICATION_SECURITY_PLAN.md)
- [Implementation backlog and acceptance criteria](docs/IMPLEMENTATION_BACKLOG.md)
- [Organization profile](docs/COMPANY_PROFILE.md)
- [Approved Architecture v1.0](docs/ARCHITECTURE.md)
- [Architecture decision log](docs/ARCHITECTURE_DECISIONS.md)
- [Team workflow and responsibilities](docs/TEAM_WORKFLOW.md)
- [Contributor guide](CONTRIBUTING.md)

The active integration branch is `aagami/phase-1-foundation`. Do not commit directly to `main`. Work through focused branches and pull requests as described in [CONTRIBUTING.md](CONTRIBUTING.md).

## Local development

```bash
npm ci
npm test
npx tsc --noEmit
npm run dev
```

The current Prisma datasource is SQLite. For a disposable local development database only, the existing project setup script can generate the Prisma client, push the schema and seed sample data:

```bash
npm run db:setup
```

**Caution:** Do not run schema push or seed commands against a production database. Back up data and follow an approved migration/restore plan before changing database providers or schema.

## Environment variables

Copy `.env.example` to `.env` for local development and add only your own development credentials. Never commit `.env` or API keys. AI image generation may use `GEMINI_API_KEY` or `OPENAI_API_KEY`; protect these endpoints with authentication, authorization, rate limits and spend controls before production exposure.

## Engineering and data safety

- Geometry and BOQ are not structural certification.
- Structural adequacy depends on site-specific design basis, loads, member checks, connections, anchorage, foundation and soil conditions.
- Custom designs and safety-relevant changes require qualified engineer review under the approved workflow.
- Preserve formula versions, input snapshots, material/rate snapshots and issued quotation revisions.
- Do not insert unverified company identifiers, bank details, contact details or supplier prices as production defaults.
