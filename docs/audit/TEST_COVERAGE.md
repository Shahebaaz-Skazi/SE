# Test Coverage

## Available suites

Backend Jest suites cover authentication/RBAC, workforce management, KYC, attendance, finance/payroll, self-service security, pilot readiness, and value-phase workflows. Browser scripts cover UI verification and screenshot capture.

## Baseline execution

- Frontend build: passed.
- Backend TypeScript build: passed.
- Lint: completed with many warnings.
- Isolated backend suite: did not execute because `localhost:5433` refused the PostgreSQL connection before database recreation.
- Anonymous guard probe: passed for Phase 8 billing, setup status, and upload paths; all returned `401` against the compiled app with a synthetic `_test` database URL and no database query.
- Browser verification: not claimed.

## Coverage gaps

No measurable line/branch coverage report is currently accepted as a release gate. Missing or blocked evidence includes cross-company object authorization, upload download isolation, concurrent updates, refresh-token revocation, process restart recovery, failed upload cleanup, and responsive/accessibility behavior.

## Next test gate

Start the intended PostgreSQL service on the configured port, run isolated migrations and `server/src/tests`, then run targeted security and workflow suites before broad regression tests.
