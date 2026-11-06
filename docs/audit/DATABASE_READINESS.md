# Database Readiness

## Recommendation

Use PostgreSQL as the production system of record. The domain has relational workforce/client/site/deployment relationships, financial transactions, approvals, audit requirements, and concurrent office users; PostgreSQL matches those transactional and constraint needs and is already represented by the Prisma schema.

## Required architecture

- Keep Prisma behind repository/service interfaces; route handlers must not mix legacy JSON and database records.
- Add explicit company/firm ownership to every business entity that can cross firm boundaries.
- Use database transactions for onboarding completion, deployment/transfer, attendance lock/correction, invoice/payment, payroll finalization, and approval transitions.
- Use optimistic version checks for editable records and unique constraints for worker identifiers, invoice numbers, receipt numbers, and period/site locks.
- Store document metadata, ownership, classification, checksum, retention, and verification state in PostgreSQL; keep bytes in protected storage.
- Persist audit events durably, with actor, target, before/after summary, request correlation ID, and timestamp.

## Migration sequence

1. Inventory and freeze legacy JSON schemas; take verified read-only snapshots.
2. Create additive Prisma migrations and backfill into staging.
3. Compare record counts, identifiers, relationships, totals, and hashes.
4. Run dual-read comparison without dual-write side effects.
5. Cut over module by module behind a reversible feature flag.
6. Keep read-only legacy archives until restore and reconciliation sign-off.

No migration was executed in this audit.
