# Feature Catalogue

Audit status: **catalogued from source; not a runtime acceptance report**.

The catalogue covers the surfaced ERP modules and records each module's
principal UI, API, data owner, role boundary, and integration confidence.

## Domain catalogue

| ID | Domain / feature | Primary UI | Primary backend | Data owner observed | Roles observed | Status |
|---|---|---|---|---|---|---|
| F-001 | Authentication and sessions | `Login`, `AuthContext` | `index.ts` auth routes, `authMiddleware.ts` | Prisma `User`/`Session` | All authenticated users | Source + security probe |
| F-002 | Workforce command center | `WorkforceCommandCenter` | `workforce_routes.ts`, workforce service | JSON workforce repository plus KYC reads | Owner, HR | Source |
| F-003 | Worker master | `Workers` | `index.ts` `/workers` routes | Prisma `Worker` | Owner, HR, Supervisor, Viewer | Source |
| F-004 | Onboarding and activation | `Onboarding` | workforce activation plus `/workers` fallback | Mixed JSON/Prisma | Owner, HR | Source |
| F-005 | KYC and documents | onboarding panels, KYC UI | `kyc_routes.ts`, KYC service | Prisma KYC records plus uploads | Owner, HR, delegated operators | Source + tests |
| F-006 | Requirements | `Requirements` | workforce routes | Prisma `Requirement` | Owner, HR | Source |
| F-007 | Deployments and bench | `Deployments` | workforce routes and index routes | Mixed Prisma/JSON | Owner, HR, Supervisor | Source |
| F-008 | Offboarding | `Offboarding` | workforce routes and offboarding models | Mixed | Owner, HR | Source + tests |
| F-009 | Attendance | `Attendance`, supervisor attendance | phase C, index routes | Prisma attendance models | Role-specific by action | Source + tests |
| F-010 | Leave and overtime | leave/overtime pages | Phase 8 and phase C routes | Mixed Prisma/in-memory | HR, Supervisor, Owner | Source |
| F-011 | Quotations and purchase orders | `Quotations`, `PurchaseOrders` | finance and index routes | Prisma quotation/PO models | Owner, Accountant | Source + tests |
| F-012 | Invoice generation | `Invoices`, billing | `finance_payroll_routes.ts` | Prisma invoice/line items | Owner, Accountant | Source + tests |
| F-013 | Collections and advances | `CollectionsCockpit`, arrears | finance routes | Prisma receipts/advances | Owner, Accountant | Source |
| F-014 | Payroll | `Payroll`, `MonthEndWizard` | finance/payroll and phase C | Prisma payroll models | Owner, HR, Accountant | Source + tests |
| F-015 | Tax, penalties, compliance | tax, penalties, submissions | finance and phase C | Mixed Prisma/in-memory | Owner, Accountant, HR | Source |
| F-016 | Inventory and welfare | inventory, welfare | Phase 8 routes | Phase 8 arrays plus Prisma references | Owner, HR, Supervisor | Source |
| F-017 | Approvals | `Approvals`, owner dashboard | index approvals and quick approve | Prisma `Approval` plus direct status mutation | Owner, Accountant, HR | Source |
| F-018 | Leads and client pipeline | `LeadsPipeline` | phase C routes | Prisma `Lead` | Owner | Source |
| F-019 | Reports and exports | reports, import/export | multiple report handlers | Mixed | Broad read roles | Source |
| F-020 | Settings and controls | settings hub | pilot/phase routes | Prisma settings plus memory rules | Mostly Owner | Source |
| F-021 | Self-service verification | external verification surface | signed-token endpoint | Masked derived data | External token holder | Source; intentional public workflow |

## Machine-readable feature catalogue

```json
[
  {"id":"F-001","domain":"identity","ui":["src/pages/Login.jsx","src/context/AuthContext.jsx"],"api":["server/src/index.ts","server/src/modules/authMiddleware.ts"],"storage":["prisma.User","prisma.Session"],"primary_owner":"platform","verification":"source + anonymous guard probe"},
  {"id":"F-002","domain":"workforce-command","ui":["src/pages/WorkforceCommandCenter.jsx"],"api":["server/src/modules/workforce_routes.ts","server/src/modules/workforce/workforceService.ts"],"storage":["server/data/workforce_records.json","prisma.WorkerKycVerification"],"primary_owner":"workforce","verification":"source only","risk":"split storage"},
  {"id":"F-003","domain":"worker-master","ui":["src/pages/Workers.jsx"],"api":["server/src/index.ts:/workers"],"storage":["prisma.Worker","prisma.WorkerDocument"],"primary_owner":"platform/workforce","verification":"source only","risk":"competes with F-002"},
  {"id":"F-004","domain":"onboarding","ui":["src/pages/Onboarding.jsx"],"api":["/workforce/onboarding/candidates/:id/activate","/workers"],"storage":["mixed"],"primary_owner":"workforce","verification":"source only","risk":"alternate create path"},
  {"id":"F-005","domain":"kyc","ui":["src/pages/Onboarding.jsx","src/components"],"api":["server/src/modules/kyc_routes.ts"],"storage":["prisma KYC models","server/uploads"],"primary_owner":"compliance","verification":"source + tests","risk":"object scope incomplete"},
  {"id":"F-007","domain":"deployment","ui":["src/pages/Deployments.jsx"],"api":["server/src/modules/workforce_routes.ts","server/src/index.ts"],"storage":["mixed"],"primary_owner":"workforce/operations","verification":"source only","risk":"two availability calculations"},
  {"id":"F-009","domain":"attendance","ui":["src/pages/Attendance.jsx","src/pages/SupervisorAttendance.jsx"],"api":["server/src/modules/phase_c_routes.ts","server/src/index.ts"],"storage":["prisma.Attendance","prisma.CertifiedAttendance","phase8 memory"],"primary_owner":"operations","verification":"source + tests","risk":"mixed operational records"},
  {"id":"F-012","domain":"invoicing","ui":["src/pages/Invoices.jsx","src/pages/BillingModels.jsx"],"api":["server/src/modules/finance_payroll_routes.ts"],"storage":["prisma.Invoice","prisma.InvoiceLineItem"],"primary_owner":"finance","verification":"source + tests","risk":"count-based numbering"},
  {"id":"F-014","domain":"payroll-month-end","ui":["src/pages/Payroll.jsx","src/pages/MonthEndWizard.jsx"],"api":["server/src/modules/finance_payroll_routes.ts","server/src/modules/phase_c_routes.ts"],"storage":["prisma payroll models","phase8 memory"],"primary_owner":"payroll","verification":"source + tests","risk":"optimistic completion steps"},
  {"id":"F-017","domain":"approvals","ui":["src/pages/Approvals.jsx","src/pages/OwnerDashboard.jsx"],"api":["server/src/index.ts","server/src/modules/phase_c_routes.ts"],"storage":["prisma.Approval","prisma.AuditLog"],"primary_owner":"platform/governance","verification":"source + tests","risk":"multiple transition owners"}
]
```

## Catalogue interpretation

- “Source only” does not mean broken; it means the relationship was not
  exercised against a live database in this audit.
- “Mixed” means at least two stores or implementations participate in the same
  business concept.
- Role labels are observed UI restrictions, not proof of complete backend
  authorization. The backend remains the security authority.
- Static/demo/sample data was found in legacy and Phase 8 surfaces. It must be
  explicitly separated from production data before release acceptance.

