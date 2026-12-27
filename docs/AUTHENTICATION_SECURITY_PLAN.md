# Authentication and Security Implementation Plan

**Status:** Login identity approved; implementation not yet started  
**Date:** 2026-12-27  
**Applies to:** AAGAMI AGRICULTURE OS v1.0

## 1. Scope

Implement the minimum secure internal sign-in and authorization foundation for the three approved roles only: Super Admin, Business Owner and Engineer.

This work protects the existing greenhouse order, master-data, settings and visual-generation features. It does not add farmer/customer portal accounts or public self-registration.

## 2. Recommended authentication direction

Use Auth.js with a Credentials provider and the existing Prisma data layer, subject to dependency/version compatibility checks in the implementation branch.

- Keep user records in the application's own Prisma User model.
- Verify passwords using a dedicated password-hashing library; never store plaintext or reversible passwords.
- Validate credentials server-side with Zod.
- Use secure, HTTP-only, same-site cookies and production-only secure cookie settings.
- Use a short-lived JWT session for the Credentials flow, and re-check the user's active status and current role from the database in server-side authorization helpers. Do not trust role data supplied by the browser.
- Do not add social login, open registration or third-party identity providers in this phase.
- Do not use the organization's public contact phone as a login credential by assumption.

Auth.js documentation notes that the Credentials provider delegates verification and persistence logic to the application, including password hashing, rate limiting and password reset. It supports custom credential fields and server-side validation. References:
- https://authjs.dev/getting-started/authentication/credentials
- https://authjs.dev/reference/nextjs

## 3. User and role data

The user record should minimally support:
- Stable user ID.
- Display name.
- Unique username (required; used as the only login identifier).
- Email address (required; unique; used for account contact and password recovery, not as a login identifier).
- Email verification status and verification timestamp.
- Password hash.
- One of the three approved roles.
- Active/disabled state.
- Created/updated timestamps and last successful sign-in timestamp.

Do not create additional application roles. A user's role is assigned and changed only by an authorized Super Admin. The Business Owner may manage business information but cannot grant Super Admin access.

## 4. Account creation and email

- No public self-registration in this phase. A Super Admin creates accounts for the three approved roles.
- Each account must have a unique username, a unique email address, display name, role and an initial password setup flow.
- Sign-in uses username + password only. Email is stored separately and must not silently become an alternate login identifier.
- Verify email ownership before enabling password recovery. Do not reveal whether a username or email exists in public responses.
- Password reset must use a short-lived, single-use, securely stored token delivered to the verified email address; never email an existing password.
- Do not place initial passwords or reset tokens in Git commits, logs or query strings.

## 5. Initial Super Admin bootstrap

- Do not seed a known default password or commit credentials to Git.
- Create the first Super Admin through a one-time, documented, server-side bootstrap procedure using secrets supplied outside source control.
- Make the bootstrap procedure idempotent and disable it after a Super Admin exists.
- Require a password change after first access if a temporary credential is used.
- Record the bootstrap event in the audit log.

## 6. Authorization model

Create centralized server-only helpers:
- getCurrentUser() — validate the session and load the current active user from the database.
- requireAuthenticatedUser() — reject anonymous requests.
- requireRole(roles) — enforce the allowed role set.
- requirePermission(permission) — check a granular permission mapped only to the three approved roles.

Apply authorization to every protected page, Server Action and API handler. Route middleware may provide an early redirect, but it is not the only security boundary. Each data operation must also enforce authorization and record/company scope.

Initial responsibility boundaries:
- Super Admin: user and role administration, system configuration and security oversight.
- Business Owner: company profile, customers/projects, commercial settings and business reporting.
- Engineer: greenhouse design, technical calculations, engineering review and engineering approval.

A Business Owner's commercial decision never substitutes for Engineer approval. Custom designs and safety-relevant changes remain subject to the approved engineering workflow.

## 7. Protect existing API surface

The implementation must cover, at minimum, these inspected endpoints:
- /api/orders — list/create.
- /api/orders/[id] — read/update/quick patch/delete.
- /api/master-data and /api/master-data/[entity] — read and create.
- /api/settings — read/update.
- /api/generate-visual — order access and paid image generation.

Before authorizing a request, verify the user's role and permission for that exact operation. For order-specific routes, verify access to the requested order. Never rely only on hidden UI controls.

For visual generation, also enforce request schema, prompt length, per-user throttling and provider spend controls. Reject anonymous calls.

## 8. Security requirements

- Generic login failure messages; no user enumeration.
- Password hashing with a maintained, appropriately configured algorithm.
- Rate limiting and temporary lockout/backoff for repeated failed sign-in attempts.
- Secure cookie/session configuration and session expiry.
- CSRF protections appropriate to the selected Auth.js integration and all state-changing routes.
- Server-side input validation and bounded request sizes.
- Secrets only in environment variables/secret storage.
- Audit role changes, account disablement, login security events, design approvals, rate changes and issued quotations.
- No password hashes, session tokens, API keys or sensitive personal data in logs.
- Test anonymous, wrong-role, disabled-user and permitted-user cases for every protected API.

## 9. Implementation order

1. Implement the approved username + password sign-in; require a unique email per account for verified recovery. Super Admin provisions accounts.
2. Add compatible authentication and password-hashing dependencies; pin versions.
3. Add the user model and reviewed migration without changing the production database.
4. Implement Auth.js credentials verification, session handling and server-only authorization helpers.
5. Add a safe first-Super-Admin bootstrap procedure.
6. Protect existing API handlers one group at a time.
7. Add sign-in/sign-out UI and role-aware navigation.
8. Add tests for every authorization boundary and regression tests for current greenhouse workflows.
9. Run install, Prisma validation/generation, tests, TypeScript check and production build; record exact results.

## 10. Explicit exclusions

This phase does not:
- Migrate SQLite data to PostgreSQL.
- Change greenhouse engineering formulas or structural assumptions.
- Add roles beyond the approved three.
- Add farmer self-registration or a customer portal.
- Publish unverified legal, tax, address or banking details.
- Claim production readiness before tests, review and deployment security checks pass.
