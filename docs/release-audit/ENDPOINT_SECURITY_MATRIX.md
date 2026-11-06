# Endpoint Security Matrix

## Inventory evidence

Static route discovery found **215** Express handlers in `server/src`. Authentication and RBAC are generally expressed with `authenticateToken` and `requireRole`, but static discovery is not a substitute for endpoint-by-endpoint negative authorization tests.

| Endpoint class | Observed guard | Test status | Gate |
|---|---|---|---|
| Login/refresh | Public, rate limited | Static only | BLOCKED |
| User administration | JWT + OWNER | Static only | BLOCKED |
| Worker/deployment writes | JWT + OWNER/HR | Static only | BLOCKED |
| Finance/payroll writes | JWT + OWNER/ACCOUNTANT | Static only | BLOCKED |
| AI conversations/files | JWT; ownership checks require dynamic proof | Static only | BLOCKED |
| `/uploads/*` | JWT + OWNER/HR/ACCOUNTANT | Record-level control incomplete | FAIL |
| Reports/export | Role restricted in current implementation | Static only | BLOCKED |

The complete source-of-truth route inventory is the route declarations in `server/src/index.ts` and `server/src/modules/**/*routes.ts`. Dynamic role/tenant/object tests must be run against an isolated PostgreSQL database before release.
