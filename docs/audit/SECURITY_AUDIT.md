# Security Audit

## Findings

### SEC-001 — JWT secret defaults

See `MASTER_AUDIT.md`. Fixed in `server/src/modules/authMiddleware.ts` with test-only fallback and production fail-closed behavior.

### SEC-002 — credential bypass and account confusion

See `MASTER_AUDIT.md`. Removed universal password, mock-user authentication surface, and email-text role inference. Seed requires a supplied password.

### SEC-003 — client-side fabricated authentication

See `MASTER_AUDIT.md`. Demo session fallback and the quick-role login panel are opt-in only through `VITE_ENABLE_DEMO_AUTH=true`; cached identity is cleared when backend validation fails.

### SEC-004 — document access control

- Module/location: `server/src/index.ts` upload mount.
- Severity: High.
- Expected: document metadata determines the requesting user's company/site/role access.
- Actual: static file serving is authenticated but filename-level ownership is not enforced.
- Fix status: Partial.
- Remediation: store upload metadata in Prisma, return opaque document IDs, authorize downloads against worker/client/company scope, and stream through a guarded controller.

### SEC-005 — permissive CORS and missing security middleware

- Module/location: `server/src/index.ts` application bootstrap.
- Severity: High.
- Evidence: CORS was configured without an allowlist; no helmet/rate-limit middleware was found in the bootstrap.
- Status: CORS fixed to use `CORS_ORIGINS` or deny cross-origin requests in production; secure headers and durable rate limiting remain open.
- Remediation: configure secure headers, request/body limits, and durable rate limiting at the reverse proxy/API boundary.

### SEC-006 — deployment fallback secrets

- Module/location: `docker-compose.prod.yml`.
- Severity: High.
- Evidence: Compose expressions provide fallback database/JWT values when environment variables are absent.
- Status: Open.
- Remediation: remove fallbacks, fail deployment validation when required variables are absent, and rotate any previously used values.

### SEC-007 — unauthenticated phase and setup routes

- Module/location: `server/src/modules/phase8_routes.ts`, `server/src/modules/pilot_phase_e_routes.ts`.
- Severity: Critical.
- Evidence: static route scan found the Phase 8 business router had no authentication middleware; setup status and first-run setup were also callable without a token.
- Fix status: Phase 8 is now router-authenticated; setup status requires authentication; first-run setup requires an authenticated owner. Role hardening within Phase 8 remains open.
- Remaining risk: authenticated users still need per-operation least-privilege checks in Phase 8.

The remaining Phase 8 authorization issue is tracked as an open P1: the router now requires a valid session, but individual operations still need explicit role and object/site scope.

Non-destructive testing only was performed. No external or production systems were attacked.
