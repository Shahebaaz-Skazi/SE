# Known Risks

| ID | Severity | Risk | Status |
|---|---|---|---|
| SEC-001 | Critical | JWT secrets previously had literal fallbacks; production now fails closed when missing, with a test-only fallback. | Fixed in code; deployment validation pending |
| SEC-002 | Critical | Login accepted universal `password123` and inferred a user by email text/role. | Fixed in code; database credential rotation required |
| SEC-003 | High | Frontend fabricated a demo identity when API was unavailable. | Disabled by default; explicit demo flag remains available only for controlled development |
| SEC-004 | High | Upload directory was publicly served and lacked per-record authorization. | Authentication now required; object/company authorization remains open |
| DATA-001 | High | JSON and in-memory repositories coexist with Prisma, with corruption archives already present. | Open |
| DATA-002 | High | Durable audit logging is not universal; `inMemoryAuditLogs` is process-local. | Open |
| OPS-001 | High | PostgreSQL service expected by tests is unavailable on `localhost:5433`. | Blocking verification |
| OPS-002 | High | Compose files contain fallback credentials/secrets if operators omit environment values. | Open |
| QA-001 | Medium | Lint completes with a large warning set; warnings include hook dependency, purity, unused code, and invalid JSX concerns. | Open |
| FUNC-001 | High | Multiple modules mix static/sample records and database records; complete workflow persistence is not yet proven. | Open |
