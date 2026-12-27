# Contributing to AAGAMI AGRICULTURE OS

Thank you for contributing. This repository is evolving from a greenhouse estimation application into AAGAMI AGRICULTURE OS. Work in small, reviewable changes and preserve existing working features.

## 1. Before starting

1. Read `README.md`, `docs/AAGAMI_OS_ROADMAP.md`, `docs/IMPLEMENTATION_BACKLOG.md`, and `docs/TEAM_WORKFLOW.md`.
2. Check open issues and pull requests. Do not duplicate work.
3. Confirm the task's acceptance criteria and dependencies with the project maintainer.
4. Start from the latest `aagami/phase-1-foundation` branch unless a task explicitly targets another branch.

## 2. Branch naming

Use one branch per task:

- `feat/<short-feature-name>` — new feature
- `fix/<short-bug-name>` — bug fix
- `docs/<short-topic>` — documentation
- `test/<short-topic>` — tests only
- `refactor/<short-topic>` — behavior-preserving refactor

Examples: `feat/auth-rbac`, `feat/company-profile`, `fix/order-api-ownership`.

Do not commit directly to `main`. Do not force-push shared branches.

## 3. Change discipline

- Keep pull requests focused on one backlog item or a tightly related group.
- Explain the problem, approach, risks, and test evidence in the PR.
- Do not silently change existing calculation outputs, units, tax behavior, database records, or quotation formats.
- Add or update tests whenever calculation, validation, API, permissions, or persisted data changes.
- Do not add real customer data, credentials, API keys, private URLs, or production database files.
- Never commit `.env`, secrets, generated database files, or personal data.
- Keep company identity and commercial rates configurable. Do not invent AAGAMI PAN/VAT, phone, email, bank, or supplier rates.

## 4. Engineering safety rules

- Geometry and material take-off are not structural certification.
- Do not label a design safe based only on a template, spacing value, or quantity formula.
- Site-specific wind basis, exposure, soil, terrain, drainage, and load assumptions must be recorded.
- Structural checks and approval must be performed by a qualified engineer according to applicable standards and project conditions.
- Any change to a safety-relevant input must invalidate or re-request the required approval.
- Preserve formula version, input snapshot, material/rate snapshot, and calculation output for issued estimates.

## 5. Quality checks

Run the checks relevant to your change:

```bash
npm ci
npm test
npx tsc --noEmit
npm run build
```

If a script is unavailable or fails before your change, record the exact command and error in the PR. Do not claim a check passed unless it was run successfully.

## 6. Pull request checklist

- [ ] Linked backlog item / issue
- [ ] Scope is focused and acceptance criteria are met
- [ ] Existing behavior and data compatibility considered
- [ ] Validation and authorization enforced server-side
- [ ] Tests added or updated
- [ ] Relevant checks run and results recorded
- [ ] No secrets, real customer data, or production data committed
- [ ] Documentation updated
- [ ] Engineering safety implications reviewed, if applicable

## 7. Review and merge

At least one maintainer review is required. Security-sensitive, database migration, pricing, quotation, and engineering-calculation changes require review from the relevant technical owner. Merge only after required checks pass. Use the repository's agreed merge strategy and keep `main` deployable.
