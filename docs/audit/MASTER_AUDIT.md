# Master Audit

Audit status: **In progress — not production-ready**.

## Executive conclusion

The application is a substantial ERP implementation with broad workforce, finance, payroll, KYC, attendance, and operational coverage. Frontend and backend compilation currently pass. The system cannot yet be accepted as commercially dependable because database-backed integration tests are blocked, persistence is split between Prisma/JSON/in-memory stores, file authorization is incomplete, and the deployment configuration contains unsafe fallback secrets.

## Workflow reconstruction

Detailed workflow artifacts:

- [`BUSINESS_WORKFLOW_MAP.md`](BUSINESS_WORKFLOW_MAP.md) — end-to-end stages,
  role gates, and recommended canonical ownership.
- [`DEPENDENCY_GRAPH.md`](DEPENDENCY_GRAPH.md) — Mermaid runtime graph and
  machine-readable JSON dependency catalogue.
- [`FEATURE_CATALOGUE.md`](FEATURE_CATALOGUE.md) — surfaced feature inventory,
  routes, data owners, and verification state.
- [`DUPLICATION_MATRIX.md`](DUPLICATION_MATRIX.md) — duplicate stores, views,
  aliases, and conflicting business logic.
- [`WORKFLOW_GAPS.md`](WORKFLOW_GAPS.md) — prioritized cross-module gaps and
  release-blocking acceptance tests.

The most material integration finding is that worker creation and assignment
are not owned by one persistence boundary. Prisma-backed `/workers` routes and
the JSON-backed workforce service can create or calculate different records;
the onboarding UI also contains an alternate create fallback. This is a
business-record integrity risk, not merely a UI duplication.

## Findings

### SEC-001 — signing secret fallback

- Module/location: `server/src/modules/authMiddleware.ts`
- Severity: Critical
- Description: JWT signing previously fell back to short literal values.
- Expected: Production startup requires strong operator-provided secrets.
- Actual: Code now fails closed outside tests; test-only values are isolated to `NODE_ENV=test`.
- Evidence: baseline source inspection and targeted patch.
- Root cause: permissive defaults in authentication configuration.
- Fix status: Implemented; build verification pending.
- Test evidence: backend build was green before this patch; rerun required.
- Remaining risk: secrets must be rotated and injected securely in deployment.

### SEC-002 — universal password and role inference

- Module/location: `server/src/index.ts`, `server/prisma/seed.ts`
- Severity: Critical
- Description: Login accepted `password123`; unknown emails could be mapped to the first user matching a role keyword.
- Expected: Exact account lookup and bcrypt verification only.
- Actual: Universal password and role inference were present; both are removed. Seed now requires `SEED_ADMIN_PASSWORD`.
- Evidence: source inspection at the login route and seed script.
- Root cause: demo compatibility logic embedded in production authentication.
- Fix status: Implemented; database/API verification pending.
- Remaining risk: any existing seeded credentials require rotation.

### SEC-003 — offline fabricated identity

- Module/location: `src/context/AuthContext.jsx`
- Severity: High
- Description: API/network failure could create an owner/role session in browser storage.
- Expected: Backend outage denies access or shows an unavailable state.
- Actual: Fallback is now disabled unless `VITE_ENABLE_DEMO_AUTH=true` is explicitly set.
- Fix status: Implemented; frontend build verification pending.
- Remaining risk: controlled demo builds must never be deployed as production.

### SEC-004 — upload exposure

- Module/location: `server/src/index.ts`
- Severity: High
- Description: Uploads were mounted as public static files.
- Expected: Authenticated, object-scoped document access.
- Actual: Authentication is now required for the static mount; per-document/company authorization is still missing.
- Fix status: Partial.
- Remaining risk: any authenticated user who guesses a filename may still access a file.

### SEC-007 — unauthenticated business/setup router

- Module/location: `server/src/modules/phase8_routes.ts`, `server/src/modules/pilot_phase_e_routes.ts`
- Severity: Critical
- Description: Static route inspection found broad Phase 8 business routes and setup routes without authentication middleware.
- Expected: Every business and administrative operation requires authentication and appropriate role/object scope.
- Actual: Phase 8 now has router-level authentication; setup status is authenticated; first-run setup requires an owner. Phase 8 operation-specific role restrictions remain incomplete.
- Fix status: Partial.
- Remaining risk: authenticated non-owner roles may reach Phase 8 operations that need narrower authorization.

### WORKFLOW-001 — split worker and assignment ownership

- Module/location: `src/pages/Workers.jsx`, `src/pages/Onboarding.jsx`, `server/src/index.ts`, `server/src/modules/workforce_routes.ts`, `server/src/modules/workforce/workforceRepository.ts`
- Severity: Critical
- Description: Worker creation, status, assignment, and availability are split between Prisma routes and a JSON-backed workforce service.
- Expected: One durable worker/assignment command model with stable identifiers and shared eligibility rules.
- Actual: Both paths remain present; onboarding can fall back from activation to direct worker creation.
- Fix status: Open; architecture decision and reconciliation are required before safe code convergence.
- Verification: Source-confirmed; database/browser verification blocked.

### WORKFLOW-003/004 — non-durable operational state and optimistic month-end

- Module/location: `server/src/modules/phase8_models.ts`, `server/src/modules/phase8_routes.ts`, `server/src/modules/phase_c_routes.ts`
- Severity: High
- Description: Production-looking operations use in-memory arrays, while several month-end steps report `COMPLETED` without fully evidence-backed checks.
- Expected: Persisted records and evidence-derived step state.
- Actual: Mixed Prisma/in-memory behavior and optimistic completion remain.
- Fix status: Open.
- Verification: Source-confirmed; restart and isolated database tests pending.

### WORKFLOW-005/006 — invoice numbering and source-evidence fallback

- Module/location: `server/src/modules/finance_payroll_routes.ts`
- Severity: High
- Description: Invoice sequence allocation uses row count plus one, and invoice generation contains a demonstration/testing fallback when deployment or attendance evidence is absent.
- Expected: Transactional number series and explicit billable evidence.
- Actual: Existing `NumberSeries` model is not used by this path; fallback behavior remains.
- Fix status: Open; financial rule requires controlled implementation and concurrency tests.
- Verification: Source-confirmed; database verification blocked.

## Priority plan

1. Restore a controlled PostgreSQL service and execute isolated migrations/tests.
2. Replace JSON/in-memory domain stores with Prisma-backed repositories or explicitly quarantine them.
3. Implement document metadata ownership and object-level download authorization.
4. Remove deployment fallback credentials and validate environment at startup.
5. Complete browser workflow and responsive/accessibility verification.

## Audit artifacts

The remaining audit dimensions are documented in [`FUNCTIONAL_AUDIT.md`](FUNCTIONAL_AUDIT.md), [`DATA_INTEGRITY_AUDIT.md`](DATA_INTEGRITY_AUDIT.md), [`SECURITY_AUDIT.md`](SECURITY_AUDIT.md), [`DATABASE_READINESS.md`](DATABASE_READINESS.md), and [`FINAL_ACCEPTANCE.md`](FINAL_ACCEPTANCE.md). None should be interpreted as production sign-off while the open workflow and database blockers remain.
