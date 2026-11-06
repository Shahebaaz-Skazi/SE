# Remediation Plan

## Before any production deployment

1. Provision an isolated PostgreSQL staging database; run migrations, seed synthetic data, and execute CRUD/concurrency/rollback tests.
2. Replace JSON/in-memory repositories and fixtures for all business records with Prisma-backed services; prohibit silent fallback persistence.
3. Replace `/uploads/:filename` with document-ID, record-scoped, audited download/preview endpoints; add file-signature validation and malware scanning.
4. Build endpoint-by-endpoint authorization tests for every role, assigned site, company/tenant boundary, sensitive object, refresh token, and administrative action.
5. Complete input schemas, idempotency keys, transactional boundaries, and reconciliation tests for payroll, payments, invoices, POs, attendance, and deployment.
6. Update the reviewed Axios dependency/lockfile to remove the `follow-redirects` advisory and rerun dependency/security checks.
7. Add structured logs, request IDs, error reporting, health/readiness checks, rate-limit events, database/queue/disk alerts, and incident runbooks.
8. Perform an isolated encrypted backup restore and document RPO/RTO.
9. Validate Windows service, TLS/reverse proxy, firewall, least-privilege account, Defender, patching, backups, and rollback on the intended host.
10. Run approved controlled load tests and browser acceptance tests against staging.

## Release criterion

Only reconsider release after all P0/P1 findings are closed with repeatable evidence and every critical release gate is PASS. BLOCKED critical gates are not acceptable for production.
