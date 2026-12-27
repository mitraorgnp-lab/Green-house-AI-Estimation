# Phase 1 — Security Foundation Implementation Plan

**Branch:** `feature/public-site-auth-foundation`  
**Starting commit:** `69fe45eaa6a8ae5ca071dcdc123520bb86f2c9ea`  
**Status:** In progress; plan recorded before application changes.

## Goal

Protect the existing internal greenhouse application before adding public pages or moving the dashboard. Preserve current order, BOQ, catalog, visual and quotation behavior.

## Planned design

- Use Auth.js Credentials for username/password validation and its signed, HttpOnly JWT cookie.
- Credentials sessions in Auth.js are JWT-based. To satisfy immediate server-side revocation, store a separate session row in Prisma and check its active state and device on every protected server request. Do not trust role claims in the cookie; load role and account status from the database.
- Hash passwords with Node's built-in scrypt using a unique random salt and constant-time verification. This avoids a new native password package while keeping a memory-hard password hash.
- Represent only `OWNER` and `ENGINEER`. Database uniqueness on account type allows one of each; only fixed-role server services may create accounts. One Device per User and one active Session per Device make the total limits two devices and two sessions.
- The Owner is provisioned once from a server-only bootstrap secret. The Owner provisions the Engineer and approves/replaces devices. Store only hashes of enrollment/reset tokens.
- Add shared server-only `getCurrentUser`, `requireAuthenticatedUser`, and permission helpers. Protect every current page and API independently; middleware may redirect early but is not the security boundary.
- Add same-origin checks to state-changing custom routes, failed-login throttling, audit events and bounded AI visual requests.
- Keep SQLite as the current datasource for this phase. Do not create or migrate the empty Supabase project, change production variables, deploy production, or add the public website.

## Impacted areas

- Prisma auth/device/session/throttle/audit records.
- Auth.js config and route handler; bootstrap, login, logout, Engineer enrollment and device replacement endpoints.
- Login/setup/enrollment pages and shared navbar state.
- Existing private pages and all seven API route files.
- Auth/security tests and CI setup needed to run them against an ephemeral SQLite database.
- Environment example, authentication docs and progress log.

## Risks and verification

- Session checks add a database read to each protected request; revocation is immediate at the next request.
- Bootstrap remains closed once an Owner exists. No credentials or setup secret will be committed.
- Email recovery needs a configured sender and verified Owner/Engineer email addresses. Code can be provider-adapted and tested with a mock, but real delivery remains blocked until those values are supplied.
- Account/device limits, role boundaries, login abuse, CSRF, session revocation, API privacy and existing calculation regressions must pass automated checks.
- Current npm audit has high/critical dependency advisories. Evaluate compatible fixes before any production release; do not use forced major upgrades without checking application compatibility.
- Vercel preview will be used for build verification only. No production promotion or Supabase schema change is authorized in this phase.


## कार्यान्वयन स्थिति — २०२६-१२-२७

- SQLite schema मा User, AuthDevice, AuthSession, AuthThrottle र AuditEvent थपिएका छन्। एउटै role दोहोरिन नदिने unique constraint र database मा token hash मात्र राख्ने व्यवस्था छ।
- /login, one-time Owner bootstrap API, Owner-only Engineer provisioning API, device सूची/रद्द API, र sign-out API थपिएका छन्। Bootstrap ले OWNER_BOOTSTRAP_SECRET माग्छ र पहिलो account बनेपछि बन्द हुन्छ।
- पासवर्डलाई Node.js scrypt, अलग random salt र constant-time verification प्रयोग गरेर राखिन्छ। सफल login मा session secret HttpOnly cookie मा हुन्छ; डेटाबेसमा १२ घण्टे revocable session राखिन्छ।
- प्रति user बढीमा दुई device र प्रति device बढीमा एउटा active session लागू गरिएको छ। Login failure पाँच पटकपछि १५ मिनेट रोक्ने persistent throttle थपिएको छ।
- हालका निजी pages र सबै business API handlers मा database जाँच गर्ने server-side auth guard थपिएको छ।
- प्रमाण: temporary SQLite file मा Prisma validate/db push, TypeScript, १६ tests र production build पास भए। Production DB, Vercel environment variables वा Supabase schema परिवर्तन गरिएको छैन।
- अझै बाँकी: Owner बाट Engineer/device administration का लागि UI, account recovery/email sender, role-by-role API policy review, CSRF/origin checks, complete auth flow/API tests, deployment preview recheck र security review। Owner bootstrap secret production/Vercel मा हालिएको छैन। त्यसैले Phase 1 अझै पूर्ण होइन।
