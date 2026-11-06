# Business Workflow Map

Audit status: **source-reconstructed; runtime acceptance remains blocked**.

This document maps the intended Sonali Enterprises business cycle to the
currently observed frontend routes, backend handlers, repositories, and Prisma
models. It distinguishes code evidence from verified runtime behavior:

- **[S] Source evidence** means the relationship is visible in the repository.
- **[T] Test evidence** means an automated test exercises the relationship.
- **[V] Runtime verified** means the relationship was exercised against a live
  application and database. The current PostgreSQL service is unavailable, so
  this category is intentionally empty for database workflows.

## End-to-end business cycle

```mermaid
flowchart LR
    Lead[Lead / client prospect] --> Client[Client and site master]
    Client --> Contract[Contract rates and commercial terms]
    Contract --> Requirement[Manpower requirement]
    Requirement --> Quote[Quotation]
    Quote --> PO[Purchase order]
    PO --> Candidate[Candidate and worker onboarding]
    Candidate --> KYC[KYC, documents, pre-checks]
    KYC -->|eligible| Deploy[Site deployment / assignment]
    KYC -->|incomplete| Hold[Verification pending]
    Deploy --> Attendance[Daily attendance and certification]
    Attendance --> Payroll[Payroll preview and month-end]
    Attendance --> Invoice[Invoice annexure and invoice]
    Payroll --> Compliance[Compliance and bank file]
    Invoice --> Collections[Receipts, advances, collections]
    Collections --> Close[Financial reconciliation and period close]
    Deploy --> Offboard[Release / offboarding]
    Offboard --> Bench[Available bench or inactive worker]
```

The intended dependency order is clear in the product surface, but the
implementation does not currently have one storage-backed path for every
transition. In particular, workforce pages can use Prisma-backed `/workers`
routes while the Workforce hub uses the JSON-backed workforce repository.

## Workflow stages and gates

| Stage | Business outcome | Primary UI | Backend evidence | Expected gate | Current confidence |
|---|---|---|---|---|---|
| Prospecting | Lead becomes an actionable client opportunity | Leads Pipeline | `phase_c_routes.ts` lead handlers and `Lead` model | Owner approval and client data completeness | S |
| Client setup | Client, site, rate, and contract context exist | Settings / Operations / Finance | Prisma `Client`, `ClientSite`, `ContractRate` models | Required commercial fields | S |
| Demand | Factory/site request is captured | Requirements | `workforce_routes.ts` requirement routes; `Requirement` model | Site, headcount, dates, shift/rate details | S/T |
| Commercial approval | Quote becomes an approved order | Quotations, Purchase Orders | `Quotation`, `PurchaseOrder`; finance routes | Owner/defined approval matrix | S/T |
| Candidate intake | Worker record is created without premature deployment | Workers, Onboarding | Both `/workers` and `/workforce/workers` create paths | Identity and recruitment attribution | S |
| Compliance | Worker reaches an eligible state | Onboarding, KYC, pre-checks | KYC service, checklist engine, document models | Required KYC/document checklist | S/T |
| Assignment | Eligible worker is assigned to a client site | Deployments | Prisma deployment handlers and JSON workforce service | No date conflict; KYC eligibility | S/T |
| Attendance | Work performed is captured and certified | Attendance hub | `Attendance`, `CertifiedAttendance`, correction routes | Supervisor/client certification and lock rules | S/T |
| Payroll | Payable wages and deductions are calculated | Payroll, Month-End Wizard | Payroll routes and Prisma payroll models | Attendance, leave, advances, approval/lock | S/T |
| Billing | Invoice is generated from approved commercial evidence | Invoices, Billing | Finance invoice transaction and invoice models | PO/client context and billable attendance/deployment | S/T |
| Collection | Receipts and advances are applied | Collections, Arrears | Payment receipt and advance routes | Invoice/receipt ownership and reversal controls | S |
| Close | Period is locked and compliance pack is produced | Month-End Wizard, Reports | Phase C month-end status route | Evidence-backed completion of every step | S |
| Exit | Worker is released, offboarded, or returned to bench | Offboarding | Workforce release/offboarding handlers | Final attendance/payroll/document closure | S/T |

## Role and approval path

```mermaid
sequenceDiagram
    participant HR as HR / Owner
    participant Sup as Supervisor
    participant Ops as Operations UI
    participant API as Express API
    participant KYC as KYC / checklist services
    participant DB as Prisma database
    participant JSON as Workforce JSON repository

    HR->>Ops: Create candidate or worker
    Ops->>API: POST worker route
    API->>DB: Prisma worker path
    API->>JSON: Workforce service path (competing path)
    HR->>KYC: Submit documents / consent
    KYC->>DB: Persist verification evidence
    Sup->>Ops: Request or confirm assignment
    Ops->>API: POST deployment
    API->>KYC: Evaluate eligibility
    API->>DB: Persist assignment or JSON repository
    Sup->>Ops: Capture attendance
    Ops->>API: Attendance and certification
    API->>DB: Persist attendance / locks
    HR->>Ops: Run payroll and billing
    API->>DB: Payroll, invoice, receipt, audit event
```

The sequence above shows the intended control points. The JSON branch is an
implementation conflict, not a desired business branch. It must be removed or
made a deliberate read-only/import boundary before the ERP can guarantee one
worker, one status, and one assignment history.

## Canonical ownership recommendation

| Domain | Recommended system of record | Existing competing source | Decision needed |
|---|---|---|---|
| Identity and access | Prisma `User`, `Session`, `AuditLog` | Frontend cached identity and demo fallback (now disabled by default) | Keep Prisma authoritative; retain explicit demo mode only for isolated builds |
| Worker master | Prisma `Worker` and `WorkerDocument` | `workforce_records.json` and in-memory workforce cache | Migrate JSON records, then retire write path |
| KYC | Prisma KYC models plus KYC service | Uploaded files without complete object metadata | Add document ownership/company scope |
| Assignments | Prisma `Deployment` | JSON assignments in workforce repository | Select one write owner and reconcile existing records |
| Availability | Derived service over authoritative assignments/KYC | Raw Prisma status plus `availabilityEngine` | Publish one shared availability query |
| Attendance | Prisma `Attendance`/`CertifiedAttendance` | Phase 8 in-memory operational arrays in adjacent features | Route all attendance-dependent calculations through Prisma |
| Payroll and billing | Prisma payroll/invoice models | Sample/fallback UI data and legacy route behavior | Remove sample fallback from production paths |
| Approval | Prisma `Approval` and audit/domain events | Quick-approve and direct status mutation handlers | Centralize approval transitions and audit events |
| Month-end | Evidence-backed step state | Several unconditional `COMPLETED` values | Derive status from persisted evidence |

## Acceptance conditions

The business workflow should not be accepted until all of the following are
demonstrated in an isolated database and browser session:

1. Creating a worker through any visible entry point produces one durable worker
   record and one stable identifier.
2. A worker cannot be deployed before the configured KYC gate passes.
3. Assignment, attendance, payroll, invoice, receipt, and offboarding records
   resolve to the same worker, site, client, and period identifiers.
4. Approval transitions are role-checked, idempotent, and audit logged.
5. Month-end completion reflects persisted evidence rather than optimistic UI
   state.

