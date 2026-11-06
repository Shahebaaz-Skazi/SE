# Architecture Audit

## Current shape

The frontend is a single Vite SPA with lazy-loaded hub pages and an application-level navigation map rather than URL-driven route components. Axios attaches a bearer token from browser storage. The backend is a single Express application that mounts several feature routers plus a large legacy route surface in `server/src/index.ts`.

Prisma models cover users, sessions, audit logs, clients/sites, workers/documents/KYC, deployments, attendance, payroll, invoices, payments, approvals, inventory, and related workflows. In parallel, workforce, KYC, and automation repositories still use JSON-file reads/writes or in-memory state. This creates two persistence boundaries that need to converge before production.

## Request/data flow

```text
Browser SPA
  -> Axios bearer token / localStorage
  -> Express authentication and role middleware
  -> feature routers or legacy index routes
  -> Prisma/PostgreSQL and selected JSON/in-memory repositories
  -> uploads and generated files
```

## Architectural strengths

- Prisma schema has transaction-capable entities and several useful unique constraints.
- Most exposed business routes visibly use authentication and role middleware.
- Workforce creation derives recruiter identity from the authenticated request.
- Financial routes contain transaction and idempotency patterns in several areas.

## Architectural risks

- The monolithic `server/src/index.ts` mixes transport, domain logic, mock data, file handling, and persistence.
- Authorization is role-based but not consistently demonstrably object/site/company-scoped.
- Audit history is partly in-memory and therefore not durable.
- Public/static file handling and legacy JSON repositories bypass a single data-access/security policy.
- Frontend navigation permissions are convenience controls; backend enforcement remains authoritative.
