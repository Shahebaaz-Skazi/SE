# Database Integrity

## Status: FAIL / NO-GO

Prisma is configured for PostgreSQL and migrations are present, but no isolated migration, seed, CRUD, restart-persistence, referential-integrity, or recovery test completed. The audit runner protects the development database by using `sonali_test`, but this environment blocks spawned test commands before migrations run.

Core business state remains split between Prisma and JSON/in-memory repositories, including workforce, KYC, automation, precheck, and application-level fixtures. This creates restart, concurrency, and source-of-truth risks. No production migration or existing data preservation claim is justified.

### Persistence inventory and containment

| Area | Current write source | Production posture | Required closure |
|---|---|---|---|
| Core workers, deployments, payroll, client sites | Prisma/PostgreSQL | Intended authoritative path | Isolated migration, CRUD, transaction, restart, and reconciliation proof |
| Legacy workforce workspace/assignments/transfers | JSON cache plus disk | Production writes fail closed with `LegacyPersistenceDisabledError` | Migrate data and routes to Prisma, then remove repository |
| KYC records and consent | JSON cache plus disk | Production writes fail closed | Create durable KYC/consent schema, migration, authorization tests |
| Automation rules/drafts/run logs | JSON cache plus disk | Production writes fail closed | Create durable models, job/outbox semantics, retention and tests |
| AI document pre-checks | JSON cache plus disk | Production writes fail closed | Migrate records/files and eliminate seeded operational examples |
| Phase fixtures and in-memory audit arrays | Process memory | Not authoritative; still present | Replace with persisted records/audit sink or remove feature paths |

The fail-closed guards prevent new production JSON writes; they do not migrate existing records, make reads authoritative, or close the P0 mixed-persistence blocker.
