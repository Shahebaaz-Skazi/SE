# Issue Register

## P0-001 — Mixed sources of truth
- **Severity:** P0; **modules:** workforce, KYC, precheck, automation, core routes.
- **Observed:** JSON files, in-memory maps/arrays, and Prisma are used for business state.
- **Impact:** restart loss, split-brain records, concurrent corruption, unreliable audit trail.
- **Disposition:** Open. Migrate every business entity to PostgreSQL and remove fallback writes; prove with isolated restart/concurrency tests.

## P1-001 — Legacy upload authorization is not record-level
- **Severity:** P1; **file:** `server/src/index.ts`.
- **Observed:** legacy files were token-gated only; this audit added broad role restriction, but filenames remain direct URLs.
- **Impact:** authorized broad-role users can access unrelated legacy files.
- **Disposition:** Partially mitigated. Replace static path access with document-ID downloads enforcing worker/site/company ownership and audit logging.

## P1-002 — Database integration evidence unavailable
- **Severity:** P1; **modules:** all Prisma workflows.
- **Observed:** isolated runner cannot spawn shell commands in this environment before migrations execute.
- **Impact:** migrations, persistence, transactions and recoveries are unverified.
- **Disposition:** Open/BLOCKED. Run on an approved isolated PostgreSQL host.

## P1-003 — Refresh sessions not persisted
- **Severity:** P1; **file:** `server/src/index.ts`.
- **Observed:** refresh token was issued without a `Session` row; logout tried deleting an access token as a refresh session.
- **Fix:** sessions are created on login, verified on refresh, and deleted on authenticated logout.
- **Evidence:** backend TypeScript build passes. Dynamic regression test remains BLOCKED.

## P1-004 — Payroll/invoice dead-route regressions
- **Severity:** P1; **file:** `server/src/modules/finance_payroll_routes.ts`.
- **Observed:** invoice attendance preview returned an unrelated 410; direct bank export remained capable of generating fabricated beneficiary data.
- **Fix:** restored preview route and disabled bank export.
- **Evidence:** backend TypeScript build passes. Financial integration tests remain BLOCKED.

## P2-001 — In-process rate limits are incomplete
- **Severity:** P2; **file:** `server/src/index.ts`.
- **Fix:** bounded login, refresh, uploads and AI routes; adds 429/Retry-After.
- **Remaining risk:** no persistence, cluster coordination, broad endpoint coverage, telemetry, or concurrent test evidence.

## P2-002 — Dependency advisory
- **Severity:** P2; **modules:** frontend HTTP client.
- **Observed:** one high advisory in `follow-redirects@1.16.1` via axios.
- **Disposition:** Open; update with reviewed lockfile and regressions.
## Remediation checkpoint (2026-11-01)

- **P0 mixed persistence:** Production writes in legacy workforce, KYC, automation, and AI pre-check repositories now fail closed with `LegacyPersistenceDisabledError`. This contains new JSON writes but does not migrate existing state or close the release blocker.
- **P1 document access:** Direct `/uploads/*` delivery is denied. Worker and payroll evidence use authenticated record-ID routes with scope checks, canonical-path validation, and database audit events. Remaining document classes still require the unified policy and negative tests.
- **P2 dependency advisory:** The lockfile now resolves `follow-redirects@1.16.2`; `npm audit --omit=dev --package-lock-only --json` returned zero vulnerabilities on 2026-11-01.
