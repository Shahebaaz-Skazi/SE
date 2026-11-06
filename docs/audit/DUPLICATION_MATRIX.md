# Duplication Matrix

Audit status: **duplication confirmed by source inspection; remediation not yet
implemented**.

## Classification

- **A — duplicate data source:** the same business entity can be persisted in
  different stores or repositories.
- **B — role-specific view:** different screens intentionally present the same
  record for different roles; acceptable when they share one command/query
  owner.
- **C — duplicate interface or route alias:** multiple labels/routes reach the
  same screen without a documented canonical route.
- **D — conflicting business logic:** two paths calculate or mutate the same
  business outcome differently.

## Matrix

| ID | Area | Evidence | Class | Risk | Recommended canonical owner |
|---|---|---|---|---|---|
| DUP-001 | Worker creation | `src/pages/Workers.jsx` → `/workers`; `workforce_routes.ts` → `workforceService.createWorker`; `Onboarding.jsx` fallback → `/workers` | A/D | Critical | Prisma worker command service, with one API contract |
| DUP-002 | Worker persistence | `server/src/index.ts` Prisma worker routes versus `workforceRepository.ts` JSON file/cache | A | Critical | Prisma `Worker` and related models |
| DUP-003 | Worker status | Prisma `Worker.status` versus workforce service defaulting new records to `ACTIVE` | D | High | State machine driven by onboarding/KYC evidence |
| DUP-004 | Availability | `availabilityEngine.ts` computes KYC/assignment status; Prisma bench route reads raw worker/deployment state | D | High | Shared availability query/service |
| DUP-005 | Deployment writes | Prisma deployment handlers and JSON assignment methods | A/D | High | Prisma `Deployment` transaction boundary |
| DUP-006 | Leave/overtime | Phase 8 arrays such as `LEAVE_APPLICATIONS` and `OVERTIME_REQUESTS` alongside Prisma models/routes | A | High | Prisma leave/overtime records |
| DUP-007 | Operational master data | `phase8_models.ts` arrays for staff, vendors, stock, penalties, leads, grievances | A | High | Prisma models or a clearly quarantined prototype namespace |
| DUP-008 | Approvals | General approvals API, owner quick-approve, and direct quotation/status transitions | D | High | Central approval command plus audit event |
| DUP-009 | Invoice numbering | Finance route uses `invoice.count() + 1`; schema contains `NumberSeries` | D | High | Transactional `NumberSeries` service |
| DUP-010 | Month-end completion | Live prerequisite checks mixed with unconditional `COMPLETED` steps | D | High | Evidence-backed month-end state machine |
| DUP-011 | Navigation: workforce/deployments | Sidebar “Workers & Team” and separate “Client Factories” both lead to assignment-related surfaces | C | Medium | Workforce hub with one canonical Deployments tab |
| DUP-012 | Navigation: reports/help | Settings “All Reports” and “Help & Manual” share `reports` key/match pages | C | Medium | Separate report and help route keys |
| DUP-013 | Route aliases | `command-center`/`workforce-command`, `collections`/`collections-cockpit`, `wizard`/`month-end-wizard`, and similar aliases | C | Low/Medium | Canonical URLs with compatibility redirects and telemetry |
| DUP-014 | Static/demo data | `src/data/dummyData.js`, seeded sample arrays, and legacy fallback displays | A/D | High | Database queries with explicit empty/loading states |
| DUP-015 | Upload access | Authenticated static serving still uses filename path rather than document ownership | D | High | Document metadata and scoped download command |

## Duplication topology

```mermaid
flowchart LR
    WorkerUI[Workers page] --> PrismaWorker[(Prisma Worker)]
    OnboardingUI[Onboarding fallback] --> PrismaWorker
    WorkforceUI[Workforce hub] --> JsonWorker[(workforce_records.json)]
    JsonWorker -. diverges .-> PrismaWorker

    AvailabilityA[availabilityEngine] --> JsonWorker
    AvailabilityB[bench endpoint] --> PrismaWorker
    AvailabilityA -. conflicting result .-> AvailabilityB

    LeaveUI[Leave UI] --> Phase8Mem[(Phase 8 arrays)]
    LeaveUI --> PrismaLeave[(Prisma LeaveApplication)]
    Phase8Mem -. restart loss .-> PrismaLeave

    ApprovalUI[Approvals] --> ApprovalAPI[Approval API]
    OwnerUI[Owner quick approve] --> DirectMutation[Direct status mutation]
    ApprovalAPI -. separate policy .-> DirectMutation
```

## Remediation order

1. Stop introducing new writes to duplicate stores.
2. Select Prisma as the authoritative store for worker, assignment, attendance,
   finance, and approval records.
3. Add reconciliation/import tooling for JSON and in-memory records; preserve
   source snapshots for audit.
4. Replace alternate UI fallbacks with an explicit retry/error state.
5. Retain compatibility URL aliases only as redirects to canonical routes.

