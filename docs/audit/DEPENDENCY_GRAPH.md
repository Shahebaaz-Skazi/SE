# Dependency Graph

Audit status: **source-reconstructed; database and browser execution pending**.

## Runtime dependency graph

```mermaid
flowchart TB
    Browser[React pages and hubs]
    AppShell[src/App.jsx route aliases]
    Sidebar[src/components/Layout/Sidebar.jsx]
    WorkforceHub[WorkforceHub]
    FinanceHub[FinanceHub]
    PayrollHub[PayrollHub]
    AttendanceHub[AttendanceHub]
    OpsHub[OperationsHub]
    SettingsHub[SettingsHub]

    API[Express API: server/src/index.ts]
    WorkforceRoutes[workforce_routes.ts]
    FinanceRoutes[finance_payroll_routes.ts]
    PhaseCRoutes[phase_c_routes.ts]
    Phase8Routes[phase8_routes.ts]
    PilotRoutes[pilot_phase_e_routes.ts]
    KycRoutes[kyc_routes.ts]
    PrecheckRoutes[precheck_routes.ts]
    AutomationRoutes[automation_routes.ts]

    Prisma[(PostgreSQL via Prisma)]
    JsonWorkforce[(workforce_records.json)]
    Phase8Memory[(phase8_models.ts arrays)]
    Uploads[(uploads directory)]
    Events[(DomainEvent / AuditLog)]

    Browser --> AppShell
    Browser --> Sidebar
    AppShell --> WorkforceHub
    AppShell --> FinanceHub
    AppShell --> PayrollHub
    AppShell --> AttendanceHub
    AppShell --> OpsHub
    AppShell --> SettingsHub
    WorkforceHub --> API
    FinanceHub --> API
    PayrollHub --> API
    AttendanceHub --> API
    OpsHub --> API
    SettingsHub --> API
    API --> WorkforceRoutes
    API --> FinanceRoutes
    API --> PhaseCRoutes
    API --> Phase8Routes
    API --> PilotRoutes
    API --> KycRoutes
    API --> PrecheckRoutes
    API --> AutomationRoutes
    WorkforceRoutes --> Prisma
    WorkforceRoutes --> JsonWorkforce
    FinanceRoutes --> Prisma
    PhaseCRoutes --> Prisma
    PhaseCRoutes --> Phase8Memory
    Phase8Routes --> Prisma
    Phase8Routes --> Phase8Memory
    PilotRoutes --> Prisma
    KycRoutes --> Prisma
    KycRoutes --> Uploads
    PrecheckRoutes --> Prisma
    AutomationRoutes --> Prisma
    API --> Events
```

The graph is not a claim that every edge is used by every screen. It is a
source-level map of the principal edges and the two important split-storage
boundaries.

## Machine-readable dependency catalogue

The following JSON is intentionally small enough to consume in a script while
retaining the audit classification and verification state.

```json
{
  "version": 1,
  "verification": {
    "source": "repository inspection",
    "runtime": "blocked: PostgreSQL on localhost:5433 unavailable",
    "browser": "not run"
  },
  "nodes": [
    {"id":"ui.app","kind":"frontend","path":"src/App.jsx","owner":"routing"},
    {"id":"ui.sidebar","kind":"frontend","path":"src/components/Layout/Sidebar.jsx","owner":"navigation"},
    {"id":"ui.workforce","kind":"hub","path":"src/pages/hubs/WorkforceHub.jsx","owner":"workforce"},
    {"id":"ui.finance","kind":"hub","path":"src/pages/hubs/FinanceHub.jsx","owner":"finance"},
    {"id":"ui.payroll","kind":"hub","path":"src/pages/hubs/PayrollHub.jsx","owner":"payroll"},
    {"id":"ui.attendance","kind":"hub","path":"src/pages/hubs/AttendanceHub.jsx","owner":"attendance"},
    {"id":"api.index","kind":"api","path":"server/src/index.ts","owner":"platform"},
    {"id":"api.workforce","kind":"api","path":"server/src/modules/workforce_routes.ts","owner":"workforce"},
    {"id":"api.finance","kind":"api","path":"server/src/modules/finance_payroll_routes.ts","owner":"finance-payroll"},
    {"id":"api.phase-c","kind":"api","path":"server/src/modules/phase_c_routes.ts","owner":"month-end-operations"},
    {"id":"api.phase-8","kind":"api","path":"server/src/modules/phase8_routes.ts","owner":"legacy-operations"},
    {"id":"service.workforce","kind":"service","path":"server/src/modules/workforce/workforceService.ts","owner":"workforce"},
    {"id":"repo.workforce-json","kind":"repository","path":"server/src/modules/workforce/workforceRepository.ts","owner":"workforce"},
    {"id":"store.phase-8-memory","kind":"store","path":"server/src/modules/phase8_models.ts","owner":"legacy-operations"},
    {"id":"db.prisma","kind":"database","path":"server/prisma/schema.prisma","owner":"platform"},
    {"id":"store.uploads","kind":"file-store","path":"server/uploads","owner":"documents"}
  ],
  "edges": [
    {"from":"ui.app","to":"ui.workforce","kind":"route-alias","risk":"medium"},
    {"from":"ui.workforce","to":"api.workforce","kind":"http","risk":"high"},
    {"from":"ui.workforce","to":"api.index","kind":"http-fallback","risk":"high"},
    {"from":"api.workforce","to":"service.workforce","kind":"delegates","risk":"high"},
    {"from":"service.workforce","to":"repo.workforce-json","kind":"writes","risk":"critical"},
    {"from":"api.index","to":"db.prisma","kind":"writes-workers","risk":"critical"},
    {"from":"api.finance","to":"db.prisma","kind":"transactional-finance","risk":"high"},
    {"from":"api.phase-c","to":"db.prisma","kind":"month-end-and-operations","risk":"high"},
    {"from":"api.phase-c","to":"store.phase-8-memory","kind":"legacy-read-write","risk":"high"},
    {"from":"api.phase-8","to":"db.prisma","kind":"mixed-domain-access","risk":"high"},
    {"from":"api.phase-8","to":"store.phase-8-memory","kind":"in-memory-mutations","risk":"critical"},
    {"from":"api.workforce","to":"store.uploads","kind":"document-paths","risk":"high"}
  ]
}
```

## High-risk dependency edges

| Edge | Why it matters | Required resolution |
|---|---|---|
| Workforce UI → two worker creation paths | A failed canonical request can fall back to a different persistence owner | One canonical command endpoint; fallback only for transport retry, never alternate storage |
| Workforce service → JSON repository | Process-local cache and file locking cannot provide database transaction semantics across instances | Migrate writes to Prisma and reconcile existing JSON records |
| Phase C/Phase 8 → in-memory arrays | Restart, multi-process deployment, and concurrent requests can lose or fork state | Persist domain records or explicitly mark feature read-only |
| Invoice numbering → `count() + 1` | Concurrent invoice creation can collide despite a unique invoice number | Use `NumberSeries` transactionally |
| Month-end UI → unconditional completed steps | Users can finalize a period without evidence-backed completion | Compute every step from persisted prerequisites |
| Upload route → filename-only static serving | Authentication alone does not enforce company/document ownership | Add document metadata and object-level authorization |

