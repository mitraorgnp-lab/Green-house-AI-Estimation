# Team Workflow — AAGAMI AGRICULTURE OS

This document is the shared operating guide for everyone contributing to this repository.

## Project objective

Build a secure, maintainable system for AAGAMI's greenhouse engineering and estimation first, then expand into irrigation, automation, procurement, inventory, project execution, service, and business operations. Preserve the existing greenhouse order, BOQ, estimate, drawing, and quotation capabilities while improving them safely.

## Source of truth

- Product direction and phases: `docs/AAGAMI_OS_ROADMAP.md`
- Work queue and acceptance criteria: `docs/IMPLEMENTATION_BACKLOG.md`
- System boundaries: `docs/ARCHITECTURE.md`
- Contribution rules: `CONTRIBUTING.md`
- Current code and tests: repository source; documentation never overrides tested code without an approved change.

If code and documentation disagree, raise the discrepancy in an issue and update the relevant document in the same pull request as the approved change.

## Roles (assign people in GitHub; these are responsibilities, not fixed names)

| Responsibility | Main duties |
|---|---|
| Product Owner / Maintainer | Priorities, scope, acceptance, release decisions |
| Technical Lead | Architecture, cross-module decisions, code review |
| Backend / Database Developer | APIs, Prisma schema, migrations, server validation |
| Frontend Developer | Screens, forms, accessibility, Nepali/English UX |
| Engineering Domain Lead | Greenhouse parameters, formulas, engineering review workflow |
| QA / Reviewer | Test plans, regression, acceptance evidence |
| DevOps / Release Owner | CI, environments, backups, deployment and rollback |

One person may hold multiple responsibilities in a small team. Assign a named owner and reviewer on each GitHub issue or pull request.

## Work cycle

1. **Select:** Take the next unblocked item from the backlog. Confirm no one else is implementing the same item.
2. **Specify:** Write user story, acceptance criteria, affected paths, dependencies, data impact, and test plan in the issue.
3. **Branch:** Create a task branch from the current shared development branch.
4. **Implement:** Make the smallest complete change. Keep UI, API, schema, tests, and docs aligned.
5. **Verify:** Run relevant tests, typecheck, and build. Add manual test evidence where automation is not yet available.
6. **Review:** Request review from the responsible domain owner. Resolve comments before merge.
7. **Integrate:** Merge through pull request into `aagami/phase-1-foundation`. Do not merge unfinished work into `main`.
8. **Release:** Only the release owner promotes a tested, approved state to `main` after backup and deployment checks.

## Parallel work rules

- Split work by bounded modules and file ownership; avoid two contributors editing the same Prisma schema or calculator file at once.
- Database schema changes must be coordinated with backend lead. Include migration and rollback/backup notes.
- Engineering formula changes require engineering domain review and test cases before merge.
- API changes must document authentication, authorization, validation, error responses, and rate/cost controls where relevant.
- UI work must use the agreed API contract; do not mock a behavior and mark it complete.
- If a dependency is blocked, record it in the issue and work on an independent backlog item.

## Communication template

Every issue or PR should state:

- **Goal:** What user/business problem is solved?
- **Scope:** What is included and explicitly excluded?
- **Files/areas:** Expected paths or modules.
- **Dependencies:** What must land first?
- **Acceptance:** Observable conditions for completion.
- **Tests:** Automated and manual verification.
- **Risks:** Data, security, cost, or engineering impact.
- **Owner / Reviewer:** Responsible people.

## Definition of Done

A task is done only when:

- Acceptance criteria pass.
- Server-side validation and permissions are implemented where needed.
- Tests cover expected and failure cases.
- Existing workflows have no known regression.
- Typecheck/build and relevant tests pass, or a pre-existing failure is documented.
- Documentation and examples are updated.
- A reviewer approves the PR.
- No secrets or real customer data are included.
- For engineering work, assumptions and approval status are visible and no unsupported structural-safety claim is made.

## Current collaboration rule

The active integration branch is `aagami/phase-1-foundation`. Keep `main` unchanged until the foundation and release criteria are satisfied. Do not assume a deployment is safe just because a branch or build exists.
