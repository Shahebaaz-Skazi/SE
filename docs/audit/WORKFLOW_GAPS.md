# Workflow Gaps

Audit status: **open findings; no claim of production readiness**.

These gaps are derived from source inspection and existing tests. They are
ordered by the risk of producing incorrect business records, not by visual
prominence.

## Findings

| ID | Severity | Workflow gap | Business impact | Evidence | Recommended next action |
|---|---|---|---|---|---|
| WORKFLOW-001 | P0 | Worker creation has Prisma and JSON-backed commands; onboarding can fall back from activation to direct worker creation | Duplicate workers, lost attribution, inconsistent command-center counts | `src/pages/Onboarding.jsx`; `server/src/index.ts`; `workforce_routes.ts`; workforce service/repository | Freeze alternate writes; define one worker command and migrate records |
| WORKFLOW-002 | P0 | Workforce service can mark a newly created worker `ACTIVE` before the onboarding/KYC lifecycle is complete | Ineligible workers may appear deployable or billable | `server/src/modules/workforce/workforceService.ts`; `availabilityEngine.ts` | Introduce explicit onboarding state transition and enforce it server-side |
| WORKFLOW-003 | P0 | Phase 8 operational arrays are process-local and overlap Prisma domain models | Restart or multi-instance operation can lose or fork leave, inventory, vendor, penalty, and other records | `phase8_models.ts`; `phase8_routes.ts` | Persist each production domain or quarantine the prototype routes |
| WORKFLOW-004 | P1 | Month-end status marks some steps `COMPLETED` without evidence-backed checks | Period close and compliance pack can report success prematurely | `phase_c_routes.ts` month-end status handler | Model each step from persisted prerequisites and add negative tests |
| WORKFLOW-005 | P1 | Invoice number uses row count plus one rather than the existing number-series mechanism | Concurrent invoice requests can collide or skip a controlled series | `finance_payroll_routes.ts`; Prisma `NumberSeries` model | Allocate invoice numbers transactionally and test concurrency |
| WORKFLOW-006 | P1 | Invoice generation has a demonstration/testing fallback that selects active workers when deployment/attendance evidence is absent | Incorrect invoices can be created from non-billable or unrelated workers | `finance_payroll_routes.ts` invoice transaction | Remove fallback in production path; require explicit source evidence |
| WORKFLOW-007 | P1 | Availability is calculated differently by workforce service and Prisma bench/deployment paths | HR and operations can see different worker availability | `availabilityEngine.ts`; workforce routes; index routes | Publish one availability query over authoritative assignments/KYC |
| WORKFLOW-008 | P1 | Approval actions are split between general approvals, quick approve, and direct status updates | Role, audit, and notification rules can differ by entry point | `index.ts`; `phase_c_routes.ts` quick approve | Centralize approval transition service and append audit/domain event |
| WORKFLOW-009 | P1 | Authenticated upload serving lacks object/company authorization | A logged-in user may retrieve another record’s document if the path is known | `server/src/index.ts` upload mount; document models | Add document metadata, ownership checks, and download tests |
| WORKFLOW-010 | P1 | Static/sample data remains in legacy UI and operational arrays | Empty, stale, or sample records may be presented as live ERP data | `src/data/dummyData.js`; Phase 8 models; legacy pages | Mark data origin in UI and remove production fallbacks |
| WORKFLOW-011 | P2 | Sidebar contains overlapping destinations and route aliases | Users can enter the same workflow through ambiguous labels and deep links | `Sidebar.jsx`; `App.jsx` routing map | Define canonical navigation and redirect legacy aliases |
| WORKFLOW-012 | P2 | Frontend role visibility is broader/different from backend operation scope in some modules | Users may see controls that later fail or, where backend checks are weak, perform too much | Hub role maps; route middleware scan | Create a route-by-role matrix and enforce it at API boundaries |
| WORKFLOW-013 | P2 | Database-backed integration suite cannot run because PostgreSQL `localhost:5433` is unavailable | Persistence, concurrency, and cross-module behavior remain unverified | `DATABASE_READINESS.md`; test runner output | Restore isolated PostgreSQL service and execute migrations/tests |
| WORKFLOW-014 | P2 | Audit/domain event durability is not uniform across mutation paths | Financial and administrative decisions may lack a complete trace | In-memory/partial audit paths and quick approve route | Make audit event creation part of transaction boundaries |

## Dependency-gate view

```mermaid
flowchart TD
    Worker[Worker master] --> KYC[KYC complete]
    KYC --> Assignment[Valid assignment]
    Assignment --> Att[Attendance captured]
    Att --> Cert[Attendance certified]
    Cert --> Payroll[Payroll preview and approval]
    Cert --> Bill[Invoice evidence]
    Payroll --> Lock[Month lock]
    Bill --> Receipt[Collection and reconciliation]
    Lock --> Compliance[Compliance pack]

    Worker -. broken by duplicate stores .-> Duplicate[WORKFLOW-001/003]
    KYC -. bypass risk .-> Early[WORKFLOW-002]
    Assignment -. conflicting calculation .-> Availability[WORKFLOW-007]
    Cert -. optimistic completion .-> MonthEnd[WORKFLOW-004]
    Bill -. unsafe number/fallback .-> InvoiceRisk[WORKFLOW-005/006]
```

## Release-blocking acceptance tests

The following tests should be added or executed after PostgreSQL is restored:

- Create the same candidate through Workers and Onboarding; assert one stable
  worker identifier and one audit trail.
- Attempt assignment with incomplete KYC; assert rejection and no persisted
  deployment.
- Restart the server after leave, overtime, inventory, and penalty mutations;
  assert records remain available from the authoritative store.
- Issue concurrent invoice requests; assert unique, sequentially allocated
  invoice numbers and idempotent retries.
- Mark one month-end prerequisite incomplete; assert the finalization endpoint
  refuses to close and the UI reflects the blocker.
- Attempt document download across users/companies; assert object-level denial.

