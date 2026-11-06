# Architecture Inventory

## Observed components

- Frontend: React/Vite in `src/`.
- Backend: Express/TypeScript in `server/src/index.ts` plus feature routers in `server/src/modules/`.
- Database: Prisma/PostgreSQL schema in `server/prisma/schema.prisma`; five dated migrations were found.
- Storage: `server/uploads`, `server/private_uploads`, `server/data`, and backup directories.
- Integrations: local LLM endpoints, WhatsApp Cloud API settings, KYC provider settings, PDF generation, scheduled jobs.

## Dependency path

`React UI → API client → Express route/middleware → Prisma or JSON/in-memory repository → PostgreSQL/files/external provider`.

## Persistence concern

`server/src/index.ts`, workforce, KYC, precheck, automation, and holiday modules retain JSON-file or in-memory state alongside Prisma. This is not a single durable source of truth and fails the production persistence gate.

## Environment status

The inspected `.env` contains PostgreSQL and JWT setting names but values were not disclosed. The active database, data classification, and deployment host are UNKNOWN. Treat this workspace as local development only.
