# Authentication and Security Implementation Plan

**Status:** Two-account and two-device policy approved; implementation not yet started  
**Date:** 2026-12-27  
**Applies to:** AAGAMI AGRICULTURE OS v1.0

## 1. Scope

Implement a secure internal sign-in and authorization foundation for exactly two accounts: one Owner account with Super Admin privileges, and one Engineer account. There is no separate Super Admin account and no additional application users in this phase.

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
- Exactly one of two account types: `OWNER` (includes all Super Admin privileges) or `ENGINEER`.
- Active/disabled state.

Enforce a hard maximum of two user records in the database transaction layer, not merely in the UI. The only permitted role/account combinations are one Owner and one Engineer. Prevent duplicate or replacement account creation unless the Owner follows an audited account-replacement flow.
- Created/updated timestamps and last successful sign-in timestamp.

Do not create additional application roles. The Owner account holds Super Admin privileges and controls the Engineer account. The Engineer cannot create accounts, elevate privileges or change the Owner account.

## 4. Account creation and email

- No public self-registration. The Owner account provisions and manages the single Engineer account.
- Exactly two accounts may exist: one Owner (Super Admin privileges) and one Engineer. Do not create a separate Super Admin account.
- Each account must have a unique username, a unique email address, display name, account type and an initial password setup flow.
- Sign-in uses username + password only. Email is stored separately and must not silently become an alternate login identifier.
- Verify email ownership before enabling password recovery. Do not reveal whether a username or email exists in public responses.
- Password reset must use a short-lived, single-use, securely stored token delivered to the verified email address; never email an existing password.
- Do not place initial passwords or reset tokens in Git commits, logs or query strings.

## 5. Initial Owner bootstrap

- Do not seed a known default password or commit credentials to Git.
- Create the first Owner account (with Super Admin privileges) through a one-time, documented, server-side bootstrap procedure using secrets supplied outside source control.
- Make the bootstrap procedure idempotent and disable it after the Owner account exists.
- Require a password change after first access if a temporary credential is used.
- The Owner then provisions the one Engineer account through a secure invitation/activation flow.
- Record bootstrap and account-provisioning events in the audit log.

## 6. Authorization model

Create centralized server-only helpers:
- getCurrentUser() — validate the session and load the current active user from the database.
- requireAuthenticatedUser() — reject anonymous requests.
- requireRole(roles) — enforce the allowed role set.
- requirePermission(permission) — check a granular permission mapped only to the two approved account types: OWNER and ENGINEER. These are the only two accounts; permissions do not create additional roles or user categories.

Apply authorization to every protected page, Server Action and API handler. Route middleware may provide an early redirect, but it is not the only security boundary. Each data operation must also enforce authorization and record/company scope.

Initial responsibility boundaries:
- Owner (Super Admin): user/device administration, system configuration, company profile, commercial settings, business oversight and security administration.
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

## 8. Device limit and security requirements

- Enforce a hard maximum of two enrolled devices for the entire installation, with one active device assigned to the Owner account and one to the Engineer account by default.
- Device enrollment must require authenticated Owner approval; a device replacement must revoke the previous device credential and be recorded in the audit log.
- Bind device authorization to a revocable server-issued device credential stored securely on the device; do not rely on IP address, browser user-agent or a client-side-only device fingerprint as proof of identity.
- Enforce the device limit on the server for every new session and protected API request. A third device must be denied until the Owner revokes/replaces an enrolled device.
- Explain in product documentation that device controls reduce casual sharing but cannot guarantee that a person will never copy data or credentials; use secure sessions, revocation and audit trails.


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

1. Implement username + password sign-in; require a unique email per account for verified recovery. Owner account has Super Admin privileges and provisions exactly one Engineer account.
2. Add compatible authentication and password-hashing dependencies; pin versions.
3. Add the user model and reviewed migration without changing the production database.
4. Implement Auth.js credentials verification, session handling and server-only authorization helpers.
5. Add a safe first-Owner bootstrap procedure and a secure Engineer account activation flow.
6. Enforce exactly two accounts (one Owner and one Engineer) and at most two enrolled devices (one per account by default), including server-side concurrency-safe checks and Owner-controlled device replacement.
7. Protect existing API handlers one group at a time.
8. Add sign-in/sign-out UI and role-aware navigation.
9. Add tests for account-count limits, device-count limits, device revocation, every authorization boundary and regression tests for current greenhouse workflows.
10. Run install, Prisma validation/generation, tests, TypeScript check and production build; record exact results.

## 10. Explicit exclusions

This phase does not:
- Migrate SQLite data to PostgreSQL.
- Change greenhouse engineering formulas or structural assumptions.
- Add roles beyond the approved three.
- Add farmer self-registration or a customer portal.
- Publish unverified legal, tax, address or banking details.
- Claim production readiness before tests, review and deployment security checks pass.
