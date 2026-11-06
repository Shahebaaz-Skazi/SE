# Data Integrity Audit

## Current observations

- Prisma provides relational constraints, unique identifiers, and transaction support for core entities.
- JSON repositories use temporary files/backups in some implementations, but multiple corrupt KYC JSON archives exist in `server/data`, demonstrating that recovery paths are active and need operational proof.
- In-memory audit logs and sequence counters are process-local and are not safe as the system of record.
- Browser localStorage offline attendance is not a transactional multi-user store.
- No migration or restore operation was executed during this audit.

## Findings

| ID | Severity | Finding | Status |
|---|---|---|---|
| DATA-001 | High | Split Prisma/JSON/in-memory persistence can produce divergent records. | Open |
| DATA-002 | High | Audit history can disappear on process restart when held in memory. | Open |
| DATA-003 | High | File records and file bytes are not governed by one transactional ownership model. | Open |
| DATA-004 | Medium | Concurrent JSON writers and crash recovery need dedicated tests. | Open |
| DATA-005 | Medium | Sequence generation and duplicate prevention need database-backed uniqueness/transaction tests across all document types. | Open |

## Acceptance evidence required

Concurrent write test, kill/restart recovery test, backup/restore drill, foreign-key consistency checks, duplicate/idempotency tests, and audit-log durability test.
